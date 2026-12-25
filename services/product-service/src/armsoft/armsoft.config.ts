export interface ArmsoftConfig {
  enabled: boolean;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  encrypt: boolean;
  trustServerCertificate: boolean;
  timeoutMs: number;
  syncIntervalMs: number;
  alignToClock: boolean;
  syncPrices: boolean;
  priceType: string | null;
  storageCode: string | null;
  stockTableOverride: string | null;
  stockQtyColumnOverride: string | null;
  stockStorageColumnOverride: string | null;
  batchSize: number;
}

function parseBooleanEnv(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  const normalized = value.trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

function parseIntEnv(
  value: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  const parsed = parseInt((value ?? '').trim(), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function cleanOptionalEnv(value: string | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed : null;
}

export function loadArmsoftConfig(env: NodeJS.ProcessEnv = process.env): ArmsoftConfig {
  return {
    enabled: parseBooleanEnv(env.ARMSOFT_SYNC_ENABLED, false),
    host: (env.ARMSOFT_DB_HOST ?? '').trim(),
    port: parseIntEnv(env.ARMSOFT_DB_PORT, 1433, 1, 65535),
    database: (env.ARMSOFT_DB_NAME ?? 'TDefault_65').trim() || 'TDefault_65',
    user: (env.ARMSOFT_DB_USER ?? '').trim(),
    password: env.ARMSOFT_DB_PASSWORD ?? '',
    encrypt: parseBooleanEnv(env.ARMSOFT_DB_ENCRYPT, true),
    trustServerCertificate: parseBooleanEnv(env.ARMSOFT_DB_TRUST_CERT, true),
    timeoutMs: parseIntEnv(env.ARMSOFT_DB_TIMEOUT_MS, 10000, 2000, 60000),
    // Default to every 1 hour (3600000ms), clamped >= 30s to protect live POS SQL Server
    syncIntervalMs: parseIntEnv(env.ARMSOFT_SYNC_INTERVAL_MS, 3600000, 30000, 86400000),
    alignToClock: parseBooleanEnv(env.ARMSOFT_SYNC_ALIGN_CLOCK, true),
    syncPrices: parseBooleanEnv(env.ARMSOFT_SYNC_PRICES, true),
    priceType: cleanOptionalEnv(env.ARMSOFT_PRICE_TYPE),
    storageCode: cleanOptionalEnv(env.ARMSOFT_STORAGE_CODE),
    stockTableOverride: cleanOptionalEnv(env.ARMSOFT_STOCK_TABLE),
    stockQtyColumnOverride: cleanOptionalEnv(env.ARMSOFT_STOCK_QTY_COLUMN),
    stockStorageColumnOverride: cleanOptionalEnv(env.ARMSOFT_STOCK_STORAGE_COLUMN),
    batchSize: parseIntEnv(env.ARMSOFT_SYNC_BATCH_SIZE, 400, 1, 500),
  };
}

export function isArmsoftConfigured(config: ArmsoftConfig): boolean {
  return Boolean(config.host && config.user && config.password && config.database);
}
