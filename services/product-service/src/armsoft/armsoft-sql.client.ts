import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import * as sql from 'mssql';
import { ArmsoftConfig, isArmsoftConfigured, loadArmsoftConfig } from './armsoft.config';

const SAFE_SQL_IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

const FORBIDDEN_SQL_KEYWORDS_RE =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|MERGE|EXEC|EXECUTE|CREATE|GRANT|REVOKE|DENY|BULK|OPENROWSET|OPENDATASOURCE|INTO)\b/i;

const FORBIDDEN_STORED_PROC_RE = /\b(xp_|sp_)/i;

const PREFERRED_SNAPSHOT_TABLES = ['PARTREMLIST', 'MTREMS', 'ACCREST'];
const PREFERRED_LEDGER_TABLES = ['MTRETAILHI', 'MTHI'];
const QTY_COLUMN_CANDIDATES = [
  'fQTY',
  'fREM',
  'fQTYREM',
  'fREST',
  'fRESTQTY',
  'fQNT',
  'fCOUNT',
  'fBALANCE',
  'fSUMQTY',
  'fQUANT',
];
const STORAGE_COLUMN_CANDIDATES = ['fSTORAGE', 'fSTOR', 'fWAREHOUSE', 'fSKLAD', 'fDEP'];
const DBCR_COLUMN_CANDIDATES = ['fDBCR', 'fTYPE', 'fSIGN', 'fOPTYPE'];

export interface DiscoveredColumn {
  name: string;
  dataType: string;
}

export interface StockQueryPlan {
  strategy: 'snapshot_sum' | 'signed_ledger_sum' | 'unavailable';
  tableName: string | null;
  mtIdColumn: string | null;
  qtyColumn: string | null;
  storageColumn: string | null;
  dbcrColumn: string | null;
  note: string;
}

export interface ArmsoftSchemaDiscovery {
  database: string;
  discoveredAt: string;
  tables: Record<string, DiscoveredColumn[]>;
  priceTypes: Array<Record<string, any>>;
  storages: Array<Record<string, any>>;
  resolvedPriceType: string | null;
  hasRetailPriceHistory: boolean;
  stockPlan: StockQueryPlan;
}

export interface ArmsoftProductSnapshot {
  mtId: number;
  code: string;
  caption: string | null;
  captionEn: string | null;
  captionRu: string | null;
  unit: string | null;
  isShown: boolean;
  price: number | null;
  currency: string | null;
  priceType: string | null;
  quantity: number | null;
}

export interface ArmsoftLookupItem extends ArmsoftProductSnapshot {
  barcodes: string[];
}

/**
 * Strictly enforces that every SQL query issued to ArmSoft MS SQL Server is READ-ONLY.
 * Direct writes to ArmSoft tables can corrupt accounting ledgers and POS balances.
 */
export function assertReadOnlySql(rawQuery: string): string {
  const withoutComments = rawQuery
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\r\n]*/g, ' ')
    .trim();

  if (!withoutComments) {
    throw new Error('ArmSoft SQL guard rejected an empty query.');
  }

  if (!/^(SELECT|WITH)\b/i.test(withoutComments)) {
    throw new Error('ArmSoft SQL guard blocked non-SELECT statement.');
  }

  // Reject multi-statement batches (semicolon followed by non-whitespace)
  const trimmedTrailingSemi = withoutComments.replace(/;\s*$/, '');
  if (trimmedTrailingSemi.includes(';')) {
    throw new Error('ArmSoft SQL guard blocked multi-statement SQL batch.');
  }

  if (FORBIDDEN_SQL_KEYWORDS_RE.test(trimmedTrailingSemi)) {
    throw new Error('ArmSoft SQL guard blocked forbidden write/DDL keyword.');
  }

  if (FORBIDDEN_STORED_PROC_RE.test(trimmedTrailingSemi)) {
    throw new Error('ArmSoft SQL guard blocked system stored procedure reference.');
  }

  return rawQuery;
}

export function assertSafeSqlIdentifier(identifier: string): string {
  if (!SAFE_SQL_IDENT_RE.test(identifier)) {
    throw new Error(`Unsafe SQL identifier rejected: "${identifier}"`);
  }
  return identifier;
}

function findMatchingColumn(
  columns: DiscoveredColumn[],
  candidates: string[],
): string | null {
  const byLower = new Map(columns.map((c) => [c.name.toLowerCase(), c.name]));
  for (const candidate of candidates) {
    const exact = byLower.get(candidate.toLowerCase());
    if (exact) return exact;
  }
  return null;
}

export function resolveStockQueryPlan(
  tables: Record<string, DiscoveredColumn[]>,
  config: Pick<
    ArmsoftConfig,
    'stockTableOverride' | 'stockQtyColumnOverride' | 'stockStorageColumnOverride'
  >,
): StockQueryPlan {
  const tableByUpper = new Map<string, { name: string; cols: DiscoveredColumn[] }>();
  for (const [name, cols] of Object.entries(tables)) {
    tableByUpper.set(name.toUpperCase(), { name, cols });
  }

  const buildPlanForTable = (
    entry: { name: string; cols: DiscoveredColumn[] },
    forcedQty?: string | null,
    forcedStorage?: string | null,
  ): StockQueryPlan | null => {
    const mtIdCol = findMatchingColumn(entry.cols, ['fMTID', 'MTID']);
    if (!mtIdCol) return null;

    const qtyCol = forcedQty
      ? findMatchingColumn(entry.cols, [forcedQty])
      : findMatchingColumn(entry.cols, QTY_COLUMN_CANDIDATES);
    if (!qtyCol) return null;

    const storageCol = forcedStorage
      ? findMatchingColumn(entry.cols, [forcedStorage])
      : findMatchingColumn(entry.cols, STORAGE_COLUMN_CANDIDATES);

    const dbcrCol = findMatchingColumn(entry.cols, DBCR_COLUMN_CANDIDATES);

    const upperTable = entry.name.toUpperCase();
    if (upperTable === 'MTRETAILHI' || upperTable === 'MTHI') {
      return {
        strategy: 'signed_ledger_sum',
        tableName: entry.name,
        mtIdColumn: mtIdCol,
        qtyColumn: qtyCol,
        storageColumn: storageCol,
        dbcrColumn: dbcrCol,
        note: `Using signed movement ledger [dbo].[${entry.name}] (SUM(${qtyCol})).`,
      };
    }

    return {
      strategy: 'snapshot_sum',
      tableName: entry.name,
      mtIdColumn: mtIdCol,
      qtyColumn: qtyCol,
      storageColumn: storageCol,
      dbcrColumn: null,
      note: `Using remainder table [dbo].[${entry.name}] (SUM(${qtyCol})).`,
    };
  };

  // 1. Honor explicit user override if configured and present in schema
  if (config.stockTableOverride) {
    const entry = tableByUpper.get(config.stockTableOverride.toUpperCase());
    if (entry) {
      const plan = buildPlanForTable(
        entry,
        config.stockQtyColumnOverride,
        config.stockStorageColumnOverride,
      );
      if (plan) return plan;
    }
    return {
      strategy: 'unavailable',
      tableName: config.stockTableOverride,
      mtIdColumn: null,
      qtyColumn: config.stockQtyColumnOverride,
      storageColumn: config.stockStorageColumnOverride,
      dbcrColumn: null,
      note: `Configured ARMSOFT_STOCK_TABLE="${config.stockTableOverride}" was not found or is missing fMTID/quantity columns.`,
    };
  }

  // 2. Auto-detect preferred snapshot remainder tables first
  for (const preferred of PREFERRED_SNAPSHOT_TABLES) {
    const entry = tableByUpper.get(preferred);
    if (!entry) continue;
    const plan = buildPlanForTable(
      entry,
      config.stockQtyColumnOverride,
      config.stockStorageColumnOverride,
    );
    if (plan) return plan;
  }

  // 3. Fallback to signed movement ledgers (prefer MTRETAILHI, then MTHI)
  for (const ledger of PREFERRED_LEDGER_TABLES) {
    const entry = tableByUpper.get(ledger);
    if (!entry) continue;
    const plan = buildPlanForTable(
      entry,
      config.stockQtyColumnOverride,
      config.stockStorageColumnOverride,
    );
    if (plan) return plan;
  }

  // 4. Last-resort scan for any discovered REM/REST table containing fMTID + qty column
  for (const [upperName, entry] of tableByUpper.entries()) {
    if (!/(REM|REST|STOCK)/i.test(upperName)) continue;
    const plan = buildPlanForTable(
      entry,
      config.stockQtyColumnOverride,
      config.stockStorageColumnOverride,
    );
    if (plan) return plan;
  }

  return {
    strategy: 'unavailable',
    tableName: null,
    mtIdColumn: null,
    qtyColumn: null,
    storageColumn: null,
    dbcrColumn: null,
    note: 'No compatible stock remainder table was auto-detected. Run /api/admin/armsoft/discover and configure ARMSOFT_STOCK_TABLE.',
  };
}

export function resolveRetailPriceType(
  priceTypes: Array<Record<string, any>>,
  configuredPriceType: string | null,
): string | null {
  if (configuredPriceType) {
    return configuredPriceType;
  }
  if (!priceTypes.length) {
    return null;
  }

  const pickCode = (row: Record<string, any>): string | null => {
    for (const key of Object.keys(row)) {
      if (/^(fPRICETYPE|fCODE|CODE)$/i.test(key) && row[key] !== null && row[key] !== undefined) {
        const val = String(row[key]).trim();
        if (val) return val;
      }
    }
    return null;
  };

  // Look for Retail / Մանրածախ / Розничная
  for (const row of priceTypes) {
    const joinedText = Object.values(row)
      .filter((v) => typeof v === 'string')
      .join(' ')
      .toLowerCase();
    if (
      joinedText.includes('մանրածախ') ||
      joinedText.includes('retail') ||
      joinedText.includes('рознич')
    ) {
      const code = pickCode(row);
      if (code) return code;
    }
  }

  return pickCode(priceTypes[0]);
}

@Injectable()
export class ArmsoftSqlClient implements OnModuleDestroy {
  private readonly logger = new Logger(ArmsoftSqlClient.name);
  private pool: sql.ConnectionPool | null = null;
  private poolPromise: Promise<sql.ConnectionPool> | null = null;
  private cachedDiscovery: ArmsoftSchemaDiscovery | null = null;

  getConfig(): ArmsoftConfig {
    return loadArmsoftConfig();
  }

  isConfigured(): boolean {
    return isArmsoftConfigured(this.getConfig());
  }

  async onModuleDestroy() {
    await this.closePool();
  }

  async closePool(): Promise<void> {
    this.poolPromise = null;
    if (this.pool) {
      try {
        await this.pool.close();
      } catch (err: any) {
        this.logger.warn(`Error closing ArmSoft SQL pool: ${err?.message || err}`);
      } finally {
        this.pool = null;
      }
    }
  }

  private async getPool(): Promise<sql.ConnectionPool> {
    const cfg = this.getConfig();
    if (!isArmsoftConfigured(cfg)) {
      throw new Error(
        'ArmSoft SQL Server is not configured. Set ARMSOFT_DB_HOST, ARMSOFT_DB_USER, and ARMSOFT_DB_PASSWORD in .env.',
      );
    }

    if (this.pool?.connected) {
      return this.pool;
    }

    if (!this.poolPromise) {
      const poolConfig: sql.config = {
        user: cfg.user,
        password: cfg.password,
        server: cfg.host,
        port: cfg.port,
        database: cfg.database,
        connectionTimeout: cfg.timeoutMs,
        requestTimeout: cfg.timeoutMs,
        pool: {
          max: 3, // Small pool to protect the live POS SQL Server
          min: 0,
          idleTimeoutMillis: 30000,
        },
        options: {
          encrypt: cfg.encrypt,
          trustServerCertificate: cfg.trustServerCertificate,
          enableArithAbort: true,
        },
      };

      const nextPool = new sql.ConnectionPool(poolConfig);
      nextPool.on('error', (err) => {
        this.logger.error(`ArmSoft SQL pool error: ${err?.message || err}`);
        this.pool = null;
        this.poolPromise = null;
      });

      this.poolPromise = nextPool
        .connect()
        .then((connected) => {
          this.pool = connected;
          return connected;
        })
        .catch((err) => {
          this.pool = null;
          this.poolPromise = null;
          throw err;
        });
    }

    return this.poolPromise;
  }

  /**
   * Executes a strictly read-only T-SQL query against ArmSoft MS SQL Server.
   */
  async executeReadOnlyQuery<T = Record<string, any>>(
    query: string,
    bindParams?: (request: sql.Request) => void,
  ): Promise<sql.IResult<T>> {
    assertReadOnlySql(query);
    const pool = await this.getPool();
    const request = pool.request();
    if (bindParams) {
      bindParams(request);
    }
    try {
      return await request.query<T>(query);
    } catch (err: any) {
      // Reset broken connection on transport/login failures so next attempt reconnects cleanly
      if (
        err?.code === 'ESOCKET' ||
        err?.code === 'ECONNCLOSED' ||
        err?.code === 'ETIMEOUT' ||
        err?.code === 'ELOGIN'
      ) {
        await this.closePool();
      }
      throw err;
    }
  }

  async testConnection(): Promise<{
    ok: boolean;
    latencyMs: number;
    database: string;
    serverVersion?: string;
    activeMaterialsCount?: number;
    error?: string;
  }> {
    const cfg = this.getConfig();
    if (!isArmsoftConfigured(cfg)) {
      return {
        ok: false,
        latencyMs: 0,
        database: cfg.database,
        error: 'ArmSoft database credentials are not configured in .env.',
      };
    }

    const started = Date.now();
    try {
      const res = await this.executeReadOnlyQuery<{
        dbName: string;
        version: string;
        activeCount: number;
      }>(`
        SELECT
          DB_NAME() AS [dbName],
          LEFT(@@VERSION, 120) AS [version],
          (SELECT COUNT(*) FROM [dbo].[MATERIALS] WITH (NOLOCK) WHERE fSHOW = 1) AS [activeCount]
      `);

      const row = res.recordset?.[0];
      return {
        ok: true,
        latencyMs: Date.now() - started,
        database: row?.dbName || cfg.database,
        serverVersion: row?.version || undefined,
        activeMaterialsCount:
          row?.activeCount !== undefined ? Number(row.activeCount) : undefined,
      };
    } catch (err: any) {
      return {
        ok: false,
        latencyMs: Date.now() - started,
        database: cfg.database,
        error: err?.message || 'Failed to connect to ArmSoft SQL Server',
      };
    }
  }

  async discoverSchema(forceRefresh = false): Promise<ArmsoftSchemaDiscovery> {
    if (this.cachedDiscovery && !forceRefresh) {
      return this.cachedDiscovery;
    }

    const cfg = this.getConfig();
    const columnsRes = await this.executeReadOnlyQuery<{
      TableName: string;
      ColumnName: string;
      DataType: string;
    }>(`
      SELECT
        o.name AS [TableName],
        c.name AS [ColumnName],
        t.name AS [DataType]
      FROM sys.tables o
      INNER JOIN sys.schemas s ON o.schema_id = s.schema_id
      INNER JOIN sys.columns c ON o.object_id = c.object_id
      INNER JOIN sys.types t ON c.user_type_id = t.user_type_id
      WHERE s.name = 'dbo'
        AND (
          UPPER(o.name) IN (
            'MATERIALS', 'MTBARCODES', 'PRICES', 'PRICETYPES',
            'STORAGE', 'QNTUNIT', 'MTGROUP', 'PARTREMLIST',
            'MTREMS', 'ACCREST', 'MTRETAILHI', 'MTHI'
          )
          OR UPPER(o.name) LIKE '%REM%'
          OR UPPER(o.name) LIKE '%REST%'
          OR UPPER(o.name) LIKE '%PRICE%'
          OR UPPER(o.name) LIKE '%STOR%'
        )
      ORDER BY o.name, c.column_id
    `);

    const tables: Record<string, DiscoveredColumn[]> = {};
    for (const row of columnsRes.recordset || []) {
      if (!tables[row.TableName]) {
        tables[row.TableName] = [];
      }
      tables[row.TableName].push({
        name: row.ColumnName,
        dataType: row.DataType,
      });
    }

    let priceTypes: Array<Record<string, any>> = [];
    const priceTypesKey = Object.keys(tables).find((k) => k.toUpperCase() === 'PRICETYPES');
    if (priceTypesKey) {
      try {
        const safeTbl = assertSafeSqlIdentifier(priceTypesKey);
        const ptRes = await this.executeReadOnlyQuery(
          `SELECT TOP 30 * FROM [dbo].[${safeTbl}] WITH (NOLOCK)`,
        );
        priceTypes = ptRes.recordset || [];
      } catch (err: any) {
        this.logger.warn(`Failed to inspect dbo.PRICETYPES: ${err?.message}`);
      }
    }

    let storages: Array<Record<string, any>> = [];
    const storageKey = Object.keys(tables).find((k) => k.toUpperCase() === 'STORAGE');
    if (storageKey) {
      try {
        const safeTbl = assertSafeSqlIdentifier(storageKey);
        const stRes = await this.executeReadOnlyQuery(
          `SELECT TOP 30 * FROM [dbo].[${safeTbl}] WITH (NOLOCK)`,
        );
        storages = stRes.recordset || [];
      } catch (err: any) {
        this.logger.warn(`Failed to inspect dbo.STORAGE: ${err?.message}`);
      }
    }

    const stockPlan = resolveStockQueryPlan(tables, cfg);
    const resolvedPriceType = resolveRetailPriceType(priceTypes, cfg.priceType);
    const retailHiKey = Object.keys(tables).find((k) => k.toUpperCase() === 'MTRETAILHI');
    const retailHiCols = retailHiKey ? tables[retailHiKey] : [];
    const hasRetailPriceHistory = Boolean(
      retailHiKey &&
        findMatchingColumn(retailHiCols, ['fMTID']) &&
        findMatchingColumn(retailHiCols, ['fPRICE']) &&
        findMatchingColumn(retailHiCols, ['fQTY']) &&
        findMatchingColumn(retailHiCols, ['fDATE']),
    );

    const discovery: ArmsoftSchemaDiscovery = {
      database: cfg.database,
      discoveredAt: new Date().toISOString(),
      tables,
      priceTypes,
      storages,
      resolvedPriceType,
      hasRetailPriceHistory,
      stockPlan,
    };

    this.cachedDiscovery = discovery;
    return discovery;
  }

  private buildStockCteSql(
    plan: StockQueryPlan,
    storageCode: string | null,
    targetCteName: string,
  ): string {
    if (
      plan.strategy === 'unavailable' ||
      !plan.tableName ||
      !plan.mtIdColumn ||
      !plan.qtyColumn
    ) {
      return `
        StockTotals AS (
          SELECT CAST(NULL AS INT) AS [fMTID], CAST(NULL AS FLOAT) AS [StockQty]
          WHERE 1 = 0
        )
      `;
    }

    const safeTable = assertSafeSqlIdentifier(plan.tableName);
    const safeMtId = assertSafeSqlIdentifier(plan.mtIdColumn);
    const safeQty = assertSafeSqlIdentifier(plan.qtyColumn);
    const safeTarget = assertSafeSqlIdentifier(targetCteName);
    const safeStorage = plan.storageColumn
      ? assertSafeSqlIdentifier(plan.storageColumn)
      : null;

    const storageFilter =
      storageCode && safeStorage
        ? `WHERE LTRIM(RTRIM(CAST(st.[${safeStorage}] AS NVARCHAR(64)))) = @storageCode`
        : '';

    return `
      StockTotals AS (
        SELECT
          st.[${safeMtId}] AS [fMTID],
          SUM(CAST(st.[${safeQty}] AS FLOAT)) AS [StockQty]
        FROM [dbo].[${safeTable}] st WITH (NOLOCK)
        INNER JOIN [${safeTarget}] tm ON st.[${safeMtId}] = tm.[fMTID]
        ${storageFilter}
        GROUP BY st.[${safeMtId}]
      )
    `;
  }

  private buildRetailPriceCtesSql(
    discovery: ArmsoftSchemaDiscovery,
    storageCode: string | null,
    targetCteName: string,
  ): string {
    const safeTarget = assertSafeSqlIdentifier(targetCteName);
    if (!discovery.hasRetailPriceHistory) {
      return `
        ActiveRetailLotPrice AS (
          SELECT CAST(NULL AS INT) AS [fMTID], CAST(NULL AS FLOAT) AS [fPRICE]
          WHERE 1 = 0
        ),
        LatestRetailHiPrice AS (
          SELECT CAST(NULL AS INT) AS [fMTID], CAST(NULL AS FLOAT) AS [fPRICE]
          WHERE 1 = 0
        )
      `;
    }

    const storagePredicate = storageCode
      ? `AND LTRIM(RTRIM(CAST(r.fSTORAGE AS NVARCHAR(64)))) = @storageCode`
      : '';

    return `
      ActiveRetailLotPrice AS (
        SELECT
          r.fMTID,
          r.fPRICE,
          ROW_NUMBER() OVER (
            PARTITION BY r.fMTID
            ORDER BY MAX(r.fDATE) DESC, MAX(r.fTRANS) DESC
          ) AS rn
        FROM [dbo].[MTRETAILHI] r WITH (NOLOCK)
        INNER JOIN [${safeTarget}] tm ON r.fMTID = tm.fMTID
        WHERE r.fPRICE > 0 ${storagePredicate}
        GROUP BY r.fMTID, r.fPRICE
        HAVING SUM(CAST(r.fQTY AS FLOAT)) > 0
      ),
      LatestRetailHiPrice AS (
        SELECT
          r.fMTID,
          r.fPRICE,
          ROW_NUMBER() OVER (
            PARTITION BY r.fMTID
            ORDER BY r.fDATE DESC, r.fTRANS DESC, r.fROWID DESC
          ) AS rn
        FROM [dbo].[MTRETAILHI] r WITH (NOLOCK)
        INNER JOIN [${safeTarget}] tm ON r.fMTID = tm.fMTID
        WHERE r.fPRICE > 0 ${storagePredicate}
      )
    `;
  }

  /**
   * Fetches latest retail price and stock balance for a curated list of OnegaShop SKUs (fMTCODE).
   * Runs strictly parameterized read-only SELECTs in bounded chunks with NOLOCK.
   */
  async fetchStockAndPricesByCodes(codes: string[]): Promise<{
    snapshots: Map<string, ArmsoftProductSnapshot>;
    stockPlan: StockQueryPlan;
    resolvedPriceType: string | null;
  }> {
    const cfg = this.getConfig();
    const discovery = await this.discoverSchema();
    const snapshots = new Map<string, ArmsoftProductSnapshot>();

    const normalizedCodes = Array.from(
      new Set(codes.map((c) => c.trim()).filter(Boolean)),
    );

    if (normalizedCodes.length === 0) {
      return {
        snapshots,
        stockPlan: discovery.stockPlan,
        resolvedPriceType: discovery.resolvedPriceType,
      };
    }

    const stockCte = this.buildStockCteSql(discovery.stockPlan, cfg.storageCode, 'TargetMaterials');
    const retailPriceCtes = this.buildRetailPriceCtesSql(
      discovery,
      cfg.storageCode,
      'TargetMaterials',
    );
    const priceTypeFilter = discovery.resolvedPriceType
      ? `WHERE LTRIM(RTRIM(CAST(p.fPRICETYPE AS NVARCHAR(64)))) = @priceType`
      : '';

    for (let offset = 0; offset < normalizedCodes.length; offset += cfg.batchSize) {
      const chunk = normalizedCodes.slice(offset, offset + cfg.batchSize);
      const paramNames = chunk.map((_, idx) => `@c${idx}`).join(', ');

      const query = `
        WITH TargetMaterials AS (
          SELECT
            m.fMTID,
            LTRIM(RTRIM(m.fMTCODE)) AS [code],
            m.fCAPTION,
            m.fCAPTIONEN,
            m.fCAPTIONRU,
            m.fUNIT,
            m.fSHOW
          FROM [dbo].[MATERIALS] m WITH (NOLOCK)
          WHERE LTRIM(RTRIM(m.fMTCODE)) IN (${paramNames})
        ),
        LatestPrices AS (
          SELECT
            p.fMTID,
            p.fPRICE,
            p.fPRICETYPE,
            p.fCUR,
            ROW_NUMBER() OVER (PARTITION BY p.fMTID ORDER BY p.fDATE DESC) AS rn
          FROM [dbo].[PRICES] p WITH (NOLOCK)
          INNER JOIN TargetMaterials tm ON p.fMTID = tm.fMTID
          ${priceTypeFilter}
        ),
        ${retailPriceCtes},
        ${stockCte}
        SELECT
          m.fMTID AS [mtId],
          m.[code] AS [code],
          m.fCAPTION AS [caption],
          m.fCAPTIONEN AS [captionEn],
          m.fCAPTIONRU AS [captionRu],
          m.fUNIT AS [unit],
          m.fSHOW AS [isShown],
          COALESCE(alp.fPRICE, lrp.fPRICE, p.fPRICE) AS [price],
          COALESCE(p.fCUR, N'AMD') AS [currency],
          COALESCE(p.fPRICETYPE, N'MTRETAILHI') AS [priceType],
          CASE
            WHEN ${discovery.stockPlan.strategy === 'unavailable' ? '1 = 1' : '1 = 0'}
              THEN NULL
            ELSE ISNULL(s.StockQty, 0)
          END AS [quantity]
        FROM TargetMaterials m
        LEFT JOIN LatestPrices p ON m.fMTID = p.fMTID AND p.rn = 1
        LEFT JOIN ActiveRetailLotPrice alp ON m.fMTID = alp.fMTID AND alp.rn = 1
        LEFT JOIN LatestRetailHiPrice lrp ON m.fMTID = lrp.fMTID AND lrp.rn = 1
        LEFT JOIN StockTotals s ON m.fMTID = s.fMTID
      `;

      const result = await this.executeReadOnlyQuery<any>(query, (req) => {
        if (discovery.resolvedPriceType) {
          req.input('priceType', sql.NVarChar(64), discovery.resolvedPriceType);
        }
        if (cfg.storageCode && (discovery.stockPlan.storageColumn || discovery.hasRetailPriceHistory)) {
          req.input('storageCode', sql.NVarChar(64), cfg.storageCode);
        }
        chunk.forEach((code, idx) => {
          req.input(`c${idx}`, sql.NVarChar(64), code);
        });
      });

      for (const row of result.recordset || []) {
        const code = String(row.code ?? '').trim();
        if (!code) continue;
        snapshots.set(code, {
          mtId: Number(row.mtId),
          code,
          caption: row.caption ? String(row.caption).trim() : null,
          captionEn: row.captionEn ? String(row.captionEn).trim() : null,
          captionRu: row.captionRu ? String(row.captionRu).trim() : null,
          unit: row.unit ? String(row.unit).trim() : null,
          isShown: Boolean(row.isShown),
          price:
            row.price !== null && row.price !== undefined && Number.isFinite(Number(row.price))
              ? Number(row.price)
              : null,
          currency: row.currency ? String(row.currency).trim() : null,
          priceType: row.priceType ? String(row.priceType).trim() : null,
          quantity:
            row.quantity !== null &&
            row.quantity !== undefined &&
            Number.isFinite(Number(row.quantity))
              ? Number(row.quantity)
              : null,
        });
      }
    }

    return {
      snapshots,
      stockPlan: discovery.stockPlan,
      resolvedPriceType: discovery.resolvedPriceType,
    };
  }

  /**
   * Look up materials in ArmSoft by exact SKU, barcode, or partial Armenian/EN/RU caption.
   * Always caps result rows (TOP @limit) and uses WITH (NOLOCK) to protect POS performance.
   */
  async lookupMaterials(rawSearch: string, rawLimit = 20): Promise<ArmsoftLookupItem[]> {
    const search = rawSearch.trim();
    if (!search) return [];

    const limit = Math.min(50, Math.max(1, Math.floor(rawLimit)));
    const cfg = this.getConfig();
    const discovery = await this.discoverSchema();
    const stockCte = this.buildStockCteSql(discovery.stockPlan, cfg.storageCode, 'Matched');
    const retailPriceCtes = this.buildRetailPriceCtesSql(discovery, cfg.storageCode, 'Matched');
    const priceTypeFilter = discovery.resolvedPriceType
      ? `WHERE LTRIM(RTRIM(CAST(p.fPRICETYPE AS NVARCHAR(64)))) = @priceType`
      : '';

    const query = `
      WITH Matched AS (
        SELECT DISTINCT TOP (@limit)
          m.fMTID
        FROM [dbo].[MATERIALS] m WITH (NOLOCK)
        LEFT JOIN [dbo].[MTBARCODES] b WITH (NOLOCK) ON m.fMTID = b.fMTID
        WHERE LTRIM(RTRIM(m.fMTCODE)) = @exact
           OR LTRIM(RTRIM(b.fBARCODE)) = @exact
           OR m.fCAPTION LIKE @like
           OR m.fCAPTIONEN LIKE @like
           OR m.fCAPTIONRU LIKE @like
      ),
      LatestPrices AS (
        SELECT
          p.fMTID,
          p.fPRICE,
          p.fPRICETYPE,
          p.fCUR,
          ROW_NUMBER() OVER (PARTITION BY p.fMTID ORDER BY p.fDATE DESC) AS rn
        FROM [dbo].[PRICES] p WITH (NOLOCK)
        INNER JOIN Matched mt ON p.fMTID = mt.fMTID
        ${priceTypeFilter}
      ),
      ${retailPriceCtes},
      BarcodesAgg AS (
        SELECT
          b.fMTID,
          STRING_AGG(LTRIM(RTRIM(b.fBARCODE)), ',') AS [Barcodes]
        FROM [dbo].[MTBARCODES] b WITH (NOLOCK)
        INNER JOIN Matched mt ON b.fMTID = mt.fMTID
        GROUP BY b.fMTID
      ),
      ${stockCte}
      SELECT
        m.fMTID AS [mtId],
        LTRIM(RTRIM(m.fMTCODE)) AS [code],
        m.fCAPTION AS [caption],
        m.fCAPTIONEN AS [captionEn],
        m.fCAPTIONRU AS [captionRu],
        m.fUNIT AS [unit],
        m.fSHOW AS [isShown],
        COALESCE(alp.fPRICE, lrp.fPRICE, p.fPRICE) AS [price],
        COALESCE(p.fCUR, N'AMD') AS [currency],
        COALESCE(p.fPRICETYPE, N'MTRETAILHI') AS [priceType],
        ba.Barcodes AS [barcodes],
        CASE
          WHEN ${discovery.stockPlan.strategy === 'unavailable' ? '1 = 1' : '1 = 0'}
            THEN NULL
          ELSE ISNULL(s.StockQty, 0)
        END AS [quantity]
      FROM Matched mt
      INNER JOIN [dbo].[MATERIALS] m WITH (NOLOCK) ON m.fMTID = mt.fMTID
      LEFT JOIN LatestPrices p ON m.fMTID = p.fMTID AND p.rn = 1
      LEFT JOIN ActiveRetailLotPrice alp ON m.fMTID = alp.fMTID AND alp.rn = 1
      LEFT JOIN LatestRetailHiPrice lrp ON m.fMTID = lrp.fMTID AND lrp.rn = 1
      LEFT JOIN BarcodesAgg ba ON m.fMTID = ba.fMTID
      LEFT JOIN StockTotals s ON m.fMTID = s.fMTID
      ORDER BY CASE WHEN LTRIM(RTRIM(m.fMTCODE)) = @exact THEN 0 ELSE 1 END, m.fMTCODE
    `;

    const res = await this.executeReadOnlyQuery<any>(query, (req) => {
      req.input('limit', sql.Int, limit);
      req.input('exact', sql.NVarChar(128), search);
      req.input('like', sql.NVarChar(132), `%${search}%`);
      if (discovery.resolvedPriceType) {
        req.input('priceType', sql.NVarChar(64), discovery.resolvedPriceType);
      }
      if (cfg.storageCode && (discovery.stockPlan.storageColumn || discovery.hasRetailPriceHistory)) {
        req.input('storageCode', sql.NVarChar(64), cfg.storageCode);
      }
    });

    return (res.recordset || []).map((row: any) => ({
      mtId: Number(row.mtId),
      code: String(row.code ?? '').trim(),
      caption: row.caption ? String(row.caption).trim() : null,
      captionEn: row.captionEn ? String(row.captionEn).trim() : null,
      captionRu: row.captionRu ? String(row.captionRu).trim() : null,
      unit: row.unit ? String(row.unit).trim() : null,
      isShown: Boolean(row.isShown),
      price:
        row.price !== null && row.price !== undefined && Number.isFinite(Number(row.price))
          ? Number(row.price)
          : null,
      currency: row.currency ? String(row.currency).trim() : null,
      priceType: row.priceType ? String(row.priceType).trim() : null,
      quantity:
        row.quantity !== null &&
        row.quantity !== undefined &&
        Number.isFinite(Number(row.quantity))
          ? Number(row.quantity)
          : null,
      barcodes: row.barcodes
        ? String(row.barcodes)
            .split(',')
            .map((b) => b.trim())
            .filter(Boolean)
        : [],
    }));
  }
}
