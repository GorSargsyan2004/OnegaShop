---
name: armsoft-trade-remote-db
description: Instructions and operational guardrails for remotely querying the local ArmSoft Trade (ՀԾ-Առևտուր 7.x) Microsoft SQL Server database and performing safe write operations via the ArmSoft REST API.
version: 1.0.0
---

# Skill: Remote Interaction with ArmSoft Trade (ՀԾ-Առևտուր 7) Database

## 1. Purpose & Activation
Use this skill whenever you need to build, debug, or execute code that connects remotely to the store's **ՀԾ-Առևտուր 7 (AS-Trade)** inventory system to:
* Read product catalogs, SKUs, Armenian/English/Russian titles, and units.
* Look up or synchronize product barcodes.
* Fetch current selling prices and price histories.
* Inspect stock/inventory tables and generate reports (e.g., *Ապրանքների մնացորդներ*).
* Import or modify products safely via the official HTTP REST API.

---

## 2. Strict Safety Guardrails (NON-NEGOTIABLE)

1. **Direct SQL is Strictly READ-ONLY:**
   * You **MAY** execute `SELECT` queries against the MS SQL Server database.
   * You **MUST NEVER** execute `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, or `TRUNCATE` statements directly on the SQL database.
   * *Why:* ArmSoft maintains inventory balances, financial ledgers, and document histories through complex internal triggers and relational tables (`MTINCOMELIST`, `MTEXPENSELIST`, `MTHI`, etc.). Direct SQL writes bypass business logic and will corrupt the store's accounting and inventory data.
2. **All Write Operations Must Use the ArmSoft REST API:**
   * To create products, update prices, or modify stock, send authenticated JSON requests to the ArmSoft Public API Gateway (`https://api.armsoft.am/trade/v1/...`).
3. **Protect Store Performance:**
   * This database actively serves the live point-of-sale (POS) and store operations.
   * Always use `TOP`, `OFFSET ... FETCH`, or specific `WHERE` clauses.
   * Avoid heavy unindexed wildcard scans during peak business hours.
   * Use `WITH (NOLOCK)` on large analytical reads if blocking is a concern.

---

## 3. Remote Network & Connection Architecture

The database runs on a dedicated store computer inside the local network (LAN). Remote servers connect to it over TCP/IP.

### Connection Parameters
* **Database Engine:** Microsoft SQL Server (MS SQL)
* **Named Instance:** `ASACC`
* **Static TCP Port:** `1433` (Dynamic ports disabled; locked to `1433`)
* **Target Production Database:** `TDefault_65`
* **System/Config Databases:** `master` (system catalog), `TMaster60` (ArmSoft config)
* **Default Schema:** `dbo`

### Connection String Formats
Replace `<DB_SERVER_IP>` with the static LAN IP address of the store computer hosting `ASACC` (e.g., `192.168.1.50`).

* **SQL Authentication (Recommended for Remote Linux/Node/Python Servers):**
  ```text
  Server=<DB_SERVER_IP>,1433;Database=TDefault_65;User Id=<SQL_USER>;Password=<SQL_PASSWORD>;Encrypt=True;TrustServerCertificate=True;
  ```
  *(Note: Because port `1433` is statically assigned to `ASACC`, connecting via `<DB_SERVER_IP>,1433` or `<DB_SERVER_IP>\ASACC,1433` both route directly to the instance.)*

* **Windows Integrated Authentication (Only for Same-Domain Windows Machines):**
  ```text
  Server=<DB_SERVER_IP>\ASACC,1433;Database=TDefault_65;Integrated Security=True;TrustServerCertificate=True;
  ```

### Remote Connectivity Prerequisites (For Troubleshooting)
If a remote server cannot connect, verify the following on the database host computer:
1. **SQL Server (ASACC)** and **SQL Server Browser** services are running.
2. **TCP/IP** is enabled for `ASACC` in SQL Server Configuration Manager, with `TCP Dynamic Ports` cleared and `TCP Port` set to `1433` under `IPAll`.
3. **Windows Defender Firewall** has an Inbound Rule allowing **TCP Port 1433** from the remote server's IP.
4. Test connectivity from the remote server:
   * PowerShell: `Test-NetConnection -ComputerName <DB_SERVER_IP> -Port 1433`
   * Linux/macOS: `nc -zv <DB_SERVER_IP> 1433`

---

## 4. Verified Database Schema (`TDefault_65`)

> **Collation Warning:** This SQL Server instance may enforce **case-sensitivity** on system object names. Always use `sys.tables` and `sys.columns` (or uppercase `INFORMATION_SCHEMA.COLUMNS`) for schema discovery.

### A. `dbo.MATERIALS` (Core Product Catalog)
Primary table storing all product definitions.

| Column Name | Data Type | Description |
| :--- | :--- | :--- |
| `fMTID` | `int` | **Primary Key.** Internal unique product ID used for all foreign key joins. |
| `fMTCODE` | `nvarchar` | User-visible SKU / Product Code (e.g., `'61281'`). |
| `fCAPTION` | `nvarchar` | Primary product name (Armenian Unicode). |
| `fFULLCAPTION` | `nvarchar` | Extended/full product name. |
| `fCAPTIONEN` | `nvarchar` | English product name. |
| `fCAPTIONRU` | `nvarchar` | Russian product name. |
| `fUNIT` | `nvarchar` | Base measurement unit code (e.g., `'001'` for pieces/հատ). |
| `fGROUP` | `nvarchar` | Product category/group code. |
| `fSHOW` | `bit` | Active status flag (`1` = Active/Visible, `0` = Hidden/Archived). |
| `fISWEIGHT` | `bit` | Indicates if the item is sold by weight. |
| `fVAT` | `bit` | VAT applicability flag. |
| `fDESCR` | `nvarchar` | General description. |
| `fMTISN` | `uniqueidentifier` | Global unique identifier (GUID). |

### B. `dbo.MTBARCODES` (Product Barcodes)
Maps physical barcodes to products. **Relationship: One-to-Many** (one `fMTID` can have multiple `fBARCODE` rows).

| Column Name | Data Type | Description |
| :--- | :--- | :--- |
| `fBARCODE` | `nvarchar` | Scanned barcode string (e.g., `'4050000361269'`). |
| `fMTID` | `int` | **Foreign Key** -> `dbo.MATERIALS.fMTID`. |
| `fQNTUNIT` | `nvarchar` | Unit associated with this barcode. |

### C. `dbo.PRICES` (Selling Prices)
Stores historical and current prices per product and price tier. **Relationship: One-to-Many** (filter by latest `fDATE` and specific `fPRICETYPE` to avoid duplicate rows).

| Column Name | Data Type | Description |
| :--- | :--- | :--- |
| `fMTID` | `int` | **Foreign Key** -> `dbo.MATERIALS.fMTID`. |
| `fPRICETYPE` | `nvarchar` | Price tier identifier (e.g., retail vs. wholesale; inspect `dbo.PRICETYPES` for mappings). |
| `fUNIT` | `nvarchar` | Unit of measurement for this price. |
| `fDATE` | `smalldatetime` | Effective date of the price. |
| `fCUR` | `nvarchar` | Currency code (e.g., AMD). |
| `fPRICE` | `money` | Selling price amount. |
| `fCOMMENT` | `nvarchar` | Optional price note. |

### D. Other Relevant Tables for Discovery
If the user requests additional data (stock balances, categories, units, warehouses), inspect their columns dynamically before querying:
* `dbo.PRICETYPES` — Maps `fPRICETYPE` codes to readable names (e.g., Retail/Մանրածախ).
* `dbo.QNTUNIT` — Maps `fUNIT` codes (like `'001'`) to readable names (like `'հատ'`).
* `dbo.MTGROUP` — Product categories/hierarchy.
* `dbo.STORAGE` — Warehouses / store locations.
* `dbo.PARTREMLIST` / `dbo.ACCREST` / `dbo.MTHI` — Inventory balances and movement history.

---

## 5. T-SQL Query Blueprints

### 1. Dynamic Schema Discovery (Always Run First for Unknown Tables)
```sql
SELECT c.name AS [ColumnName], t.name AS [DataType]
FROM sys.columns c
JOIN sys.objects o ON c.object_id = o.object_id
JOIN sys.types t ON c.user_type_id = t.user_type_id
WHERE o.name = 'TABLE_NAME_HERE';
```

### 2. Export Active Catalog with Aggregated Barcodes (Prevents Duplicate Rows)
```sql
SELECT 
    m.fMTID AS [InternalID],
    m.fMTCODE AS [SKU],
    m.fCAPTION AS [Name],
    m.fUNIT AS [UnitCode],
    STRING_AGG(b.fBARCODE, ',') AS [Barcodes]
FROM [dbo].[MATERIALS] m WITH (NOLOCK)
LEFT JOIN [dbo].[MTBARCODES] b WITH (NOLOCK) ON m.fMTID = b.fMTID
WHERE m.fSHOW = 1
GROUP BY m.fMTID, m.fMTCODE, m.fCAPTION, m.fUNIT
ORDER BY m.fMTCODE;
```

### 3. Fetch Products with Their Latest Selling Price
Uses a CTE with `ROW_NUMBER()` to reliably get the most recent price per product without duplicating rows.
```sql
WITH LatestPrices AS (
    SELECT 
        fMTID,
        fPRICE,
        fPRICETYPE,
        fCUR,
        fDATE,
        ROW_NUMBER() OVER (PARTITION BY fMTID, fPRICETYPE ORDER BY fDATE DESC) AS rn
    FROM [dbo].[PRICES] WITH (NOLOCK)
)
SELECT TOP 100
    m.fMTCODE AS [Code],
    m.fCAPTION AS [Name],
    m.fUNIT AS [Unit],
    p.fPRICE AS [Price],
    p.fCUR AS [Currency],
    p.fPRICETYPE AS [PriceType]
FROM [dbo].[MATERIALS] m WITH (NOLOCK)
LEFT JOIN LatestPrices p ON m.fMTID = p.fMTID AND p.rn = 1
WHERE m.fSHOW = 1
ORDER BY m.fMTCODE;
```

### 4. Barcode Scanner Lookup
```sql
SELECT 
    m.fMTID,
    m.fMTCODE,
    m.fCAPTION,
    b.fBARCODE
FROM [dbo].[MATERIALS] m WITH (NOLOCK)
INNER JOIN [dbo].[MTBARCODES] b WITH (NOLOCK) ON m.fMTID = b.fMTID
WHERE b.fBARCODE = @Barcode AND m.fSHOW = 1;
```

### 5. Armenian Unicode Text Search
Always prefix string literals with `N` when filtering Armenian text.
```sql
SELECT TOP 50 fMTCODE, fCAPTION, fUNIT
FROM [dbo].[MATERIALS] WITH (NOLOCK)
WHERE fSHOW = 1 AND fCAPTION LIKE N'%Օճառ%';
```

---

## 6. Remote Client Implementation Examples

### Node.js (`mssql` package)
```javascript
import sql from 'mssql';

const config = {
  user: process.env.ARMSOFT_DB_USER,
  password: process.env.ARMSOFT_DB_PASSWORD,
  server: process.env.ARMSOFT_DB_HOST, // e.g., '192.168.1.50'
  port: 1433,
  database: 'TDefault_65',
  options: {
    encrypt: true,
    trustServerCertificate: true, // Required for self-signed local SQL certs
  },
};

export async function getActiveProducts(limit = 50) {
  const pool = await sql.connect(config);
  const result = await pool.request()
    .input('limit', sql.Int, limit)
    .query(`
      SELECT TOP (@limit) fMTID, fMTCODE, fCAPTION, fUNIT
      FROM [dbo].[MATERIALS] WITH (NOLOCK)
      WHERE fSHOW = 1
      ORDER BY fMTCODE
    `);
  return result.recordset;
}
```

### Python (`pyodbc`)
```python
import os
import pyodbc

def get_connection():
    conn_str = (
        "DRIVER={ODBC Driver 17 for SQL Server};"
        f"SERVER={os.environ['ARMSOFT_DB_HOST']},1433;"
        "DATABASE=TDefault_65;"
        f"UID={os.environ['ARMSOFT_DB_USER']};"
        f"PWD={os.environ['ARMSOFT_DB_PASSWORD']};"
        "TrustServerCertificate=yes;"
    )
    return pyodbc.connect(conn_str)
```

---

## 7. Write Operations via ArmSoft Public REST API

Whenever the website or application needs to **create, update, or delete** products or documents, use the ArmSoft REST API instead of SQL.

* **Base URL:** `https://api.armsoft.am/trade/v1/`
* **Authentication Header:** `apiKey: <GENERATED_ARMSOFT_API_KEY>`
* **Language Header:** `Accept-Language: hy-AM` (or `en-US`, `ru-RU`)
* **Example Endpoint (Get/Create Products):** `/directories/products`
* **API Rate Limits & Guardrails:**
  * Max **45 requests per 3 seconds** per user.
  * Max **3 concurrent (parallel) requests**.
  * Max payload size: **20 MB** or **1,000 items** per array.
  * **Auto-Ban:** 200 identical error-producing requests within 1 minute triggers an automatic **1-hour lockout**. Implement exponential backoff and stop retrying on `4xx` errors.