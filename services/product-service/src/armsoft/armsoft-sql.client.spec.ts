import {
  assertReadOnlySql,
  assertSafeSqlIdentifier,
  resolveRetailPriceType,
  resolveStockQueryPlan,
} from './armsoft-sql.client';

describe('ArmSoft SQL read-only guardrails & schema resolvers', () => {
  describe('assertReadOnlySql', () => {
    it('allows pure SELECT and CTE WITH queries', () => {
      expect(() =>
        assertReadOnlySql('SELECT TOP 10 fMTID, fMTCODE FROM [dbo].[MATERIALS] WITH (NOLOCK)'),
      ).not.toThrow();

      expect(() =>
        assertReadOnlySql(`
          -- Read latest retail prices
          WITH LatestPrices AS (
            SELECT fMTID, fPRICE FROM [dbo].[PRICES] WITH (NOLOCK)
          )
          SELECT * FROM LatestPrices;
        `),
      ).not.toThrow();
    });

    it.each([
      ['UPDATE', 'UPDATE [dbo].[MATERIALS] SET fSHOW = 0'],
      ['INSERT', 'INSERT INTO [dbo].[MATERIALS] (fMTCODE) VALUES (1)'],
      ['DELETE', 'DELETE FROM [dbo].[MATERIALS]'],
      ['ALTER', 'ALTER TABLE [dbo].[MATERIALS] ADD last_updated DATETIME'],
      ['DROP', 'DROP TABLE [dbo].[MATERIALS]'],
      ['TRUNCATE', 'TRUNCATE TABLE [dbo].[MATERIALS]'],
      ['SELECT INTO', 'SELECT * INTO #tmp FROM [dbo].[MATERIALS]'],
      ['multi-statement injection', 'SELECT 1; DROP TABLE [dbo].[MATERIALS]'],
      ['stored proc EXEC', 'EXEC xp_cmdshell "dir"'],
      ['empty query', '   -- only comment  '],
    ])('blocks %s statement', (_label, query) => {
      expect(() => assertReadOnlySql(query)).toThrow();
    });
  });

  describe('assertSafeSqlIdentifier', () => {
    it('accepts valid SQL identifiers', () => {
      expect(assertSafeSqlIdentifier('PARTREMLIST')).toBe('PARTREMLIST');
      expect(assertSafeSqlIdentifier('fQTY_1')).toBe('fQTY_1');
    });

    it('rejects unsafe SQL identifiers', () => {
      expect(() => assertSafeSqlIdentifier('PARTREMLIST; DROP TABLE x')).toThrow();
      expect(() => assertSafeSqlIdentifier('dbo.PARTREMLIST')).toThrow();
      expect(() => assertSafeSqlIdentifier('123bad')).toThrow();
    });
  });

  describe('resolveStockQueryPlan', () => {
    it('prefers PARTREMLIST snapshot_sum over MTHI ledger', () => {
      const plan = resolveStockQueryPlan(
        {
          PARTREMLIST: [
            { name: 'fMTID', dataType: 'int' },
            { name: 'fSTORAGE', dataType: 'nvarchar' },
            { name: 'fQTY', dataType: 'float' },
          ],
          MTHI: [
            { name: 'fMTID', dataType: 'int' },
            { name: 'fDBCR', dataType: 'bit' },
            { name: 'fQTY', dataType: 'float' },
          ],
        },
        {
          stockTableOverride: null,
          stockQtyColumnOverride: null,
          stockStorageColumnOverride: null,
        },
      );

      expect(plan.strategy).toBe('snapshot_sum');
      expect(plan.tableName).toBe('PARTREMLIST');
      expect(plan.qtyColumn).toBe('fQTY');
      expect(plan.storageColumn).toBe('fSTORAGE');
    });

    it('prefers MTRETAILHI over MTHI when both signed ledgers exist', () => {
      const plan = resolveStockQueryPlan(
        {
          MTRETAILHI: [
            { name: 'fMTID', dataType: 'int' },
            { name: 'fSTORAGE', dataType: 'nvarchar' },
            { name: 'fDBCR', dataType: 'bit' },
            { name: 'fQTY', dataType: 'money' },
            { name: 'fPRICE', dataType: 'money' },
          ],
          MTHI: [
            { name: 'fMTID', dataType: 'int' },
            { name: 'fSTORAGE', dataType: 'nvarchar' },
            { name: 'fDBCR', dataType: 'bit' },
            { name: 'fQTY', dataType: 'money' },
          ],
        },
        {
          stockTableOverride: null,
          stockQtyColumnOverride: null,
          stockStorageColumnOverride: null,
        },
      );

      expect(plan.strategy).toBe('signed_ledger_sum');
      expect(plan.tableName).toBe('MTRETAILHI');
    });

    it('falls back to MTHI signed_ledger_sum when snapshot tables are absent', () => {
      const plan = resolveStockQueryPlan(
        {
          MTHI: [
            { name: 'fMTID', dataType: 'int' },
            { name: 'fSTORAGE', dataType: 'nvarchar' },
            { name: 'fDBCR', dataType: 'bit' },
            { name: 'fQTY', dataType: 'money' },
          ],
        },
        {
          stockTableOverride: null,
          stockQtyColumnOverride: null,
          stockStorageColumnOverride: null,
        },
      );

      expect(plan.strategy).toBe('signed_ledger_sum');
      expect(plan.tableName).toBe('MTHI');
      expect(plan.dbcrColumn).toBe('fDBCR');
    });

    it('honors explicit ARMSOFT_STOCK_TABLE override', () => {
      const plan = resolveStockQueryPlan(
        {
          PARTREMLIST: [
            { name: 'fMTID', dataType: 'int' },
            { name: 'fQTY', dataType: 'float' },
          ],
          CUSTOM_REMS: [
            { name: 'fMTID', dataType: 'int' },
            { name: 'fRESTQTY', dataType: 'decimal' },
          ],
        },
        {
          stockTableOverride: 'CUSTOM_REMS',
          stockQtyColumnOverride: 'fRESTQTY',
          stockStorageColumnOverride: null,
        },
      );

      expect(plan.strategy).toBe('snapshot_sum');
      expect(plan.tableName).toBe('CUSTOM_REMS');
      expect(plan.qtyColumn).toBe('fRESTQTY');
    });

    it('returns unavailable when no stock table matches', () => {
      const plan = resolveStockQueryPlan(
        {
          MATERIALS: [{ name: 'fMTID', dataType: 'int' }],
        },
        {
          stockTableOverride: null,
          stockQtyColumnOverride: null,
          stockStorageColumnOverride: null,
        },
      );
      expect(plan.strategy).toBe('unavailable');
    });
  });

  describe('resolveRetailPriceType', () => {
    it('detects Armenian Մանրածախ retail tier automatically', () => {
      const resolved = resolveRetailPriceType(
        [
          { fPRICETYPE: '02', fCAPTION: 'Մեծածախ' },
          { fPRICETYPE: '01', fCAPTION: 'Մանրածախ գին' },
        ],
        null,
      );
      expect(resolved).toBe('01');
    });

    it('prefers explicit configured priceType override', () => {
      const resolved = resolveRetailPriceType(
        [{ fPRICETYPE: '01', fCAPTION: 'Retail' }],
        '03',
      );
      expect(resolved).toBe('03');
    });
  });
});
