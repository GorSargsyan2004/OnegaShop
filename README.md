# OnegaShop — Cosmetics & Fragrance E-Commerce Platform

OnegaShop (*Onega Beauty Atelier*) is a luxury cosmetics and fragrance e-commerce platform built with a **NestJS microservices backend** and a **Next.js 14 frosted-glass frontend**. It combines an interactive storefront with full **English, Russian, and Armenian** localization, secure **Google OAuth 2.0 & Email OTP** authentication, and a full-featured **Admin Atelier** supporting live inventory sync from retail Excel/CSV exports.

---

## Highlights

- **Interactive Storefront & Adaptive Glassmorphism**
  - **Physics Hero (`/`):** Interactive Matter.js falling cosmetics showcase where shoppers can grab, drag, and toss items, paired with 7 rotating editorial hero backdrops and synchronized color themes.
  - **Catalog (`/products`):** Animated logo video backdrop (`intro.mp4` → `logo_loop.mp4`), multi-level category/subcategory filtering, brand/stock/sale/price filters, and smooth perceptual RGB color theme rotation (locks on manual color pick).
  - **Product Showcase:** Theme-adaptive glass modal with automatic **Fragrance Notes Pyramid** parsing (`Top · Heart · Base`), exact stock badges, stock-aware quantity stepper, and wishlist likes.
  - **Floating Cart & Wishlist Drawers:** Persistent cart, real-time discount savings, phone-confirmed checkout, and live order status tracking.
  - **Trilingual UX:** Full **EN / RU / ARM** localization across navigation, categories, product metadata, modals, drawers, blog posts, and admin tools.

- **Admin Atelier (`/admin`)**
  - **Live KPI Strip:** Catalog count (with low/out-of-stock indicators), pending orders alert, confirmed revenue in AMD, and collections/blog counts.
  - **Inventory & Products:** Search & filter by SKU/name/brand/category/stock/status, inline `- / qty / +` stock stepper, one-click Active/Inactive toggle, inline row delete confirmation, and drag-and-drop image upload (`/api/admin/upload`).
  - **Retail Excel/CSV Bulk Sync:** Native import for `.xlsx` / `.csv` retail stock exports (`Code, Name, Quantity, Category, Subcat1, Subcat2, Brand, New, Price, Description, Link to picture`) with automatic ARM/RU/EN category normalization, repeatable **Upsert/Sync by Code**, optional **SSRF-safe local image caching** to `/uploads/`, and optional **full-snapshot out-of-stock sync**.
  - **Orders, Collections & Blog:** Newest-first order management with customer info, sanitized `tel:` phone links, expandable line items, atomic stock-deducting **Confirm** and **Cancel** workflows, curated homepage collections, and multi-image editorial blog management.

- **Security Hardened**
  - `HttpOnly`, `SameSite=Lax` cookie sessions (`onega_token`) with **Redis-backed JWT revocation** (`jti` denylist on logout & per-user invalidation on password reset) and zero raw JWT exposure in JSON responses.
  - **Google OAuth 2.0** with PKCE (`S256`), single-use Redis `state`, verified email checks, and 60s single-use exchange tickets.
  - **CSRF Origin verification** on state-changing routes and **tiered Redis rate limiting** at the API gateway.
  - **Least-privilege Docker secret scoping**, timing-safe `x-internal-secret` gateway-to-service trust, strict `ValidationPipe` (`whitelist` + `forbidNonWhitelisted`), magic-byte image validation (JPEG/PNG/WebP/GIF only), and server-side order pricing.

---

## Architecture & Monorepo Structure

```text
OnegaShop/
├── frontend/                   # Next.js 14 (App Router) storefront & /admin UI (port 3005)
├── services/
│   ├── api-gateway/            # Edge NestJS proxy, JWT/Redis auth, CSRF guard, rate limiting (port 3000)
│   ├── auth-service/           # Email/OTP auth, Google OAuth 2.0, session revocation (internal :3001)
│   └── product-service/        # Products, likes, restock, orders, admin CRUD, Excel import, uploads (internal :3002)
├── libs/
│   └── shared/                 # Shared DownstreamAuthGuard, RolesGuard, Roles decorator, AllExceptionsFilter
├── prisma/
│   ├── schema.prisma           # Canonical PostgreSQL schema
│   ├── migrations/             # Prisma migration history
│   └── seed.ts                 # Env-driven admin user seeder
├── docker-compose.yml          # Full 6-container stack (Postgres, Redis, 3 backend services, Frontend)
└── .env.example                # Environment variable template
```

| Service | Host Port | Internal Port | Role |
|---|---|---|---|
| `frontend` | `3005` | `3000` | Next.js 14 Storefront & Admin UI |
| `api-gateway` | `3000` | `3000` | Single public API & `/uploads` entry point |
| `auth-service` | *(internal)* | `3001` | Authentication, OTP, OAuth 2.0, `/auth/me` |
| `product-service` | *(internal)* | `3002` | Catalog, Orders, Admin CRUD, Bulk Import, Uploads |
| `postgres` | `127.0.0.1:5432` | `5432` | PostgreSQL 15 primary database |
| `redis` | *(internal)* | `6379` | OTP/OAuth state, JWT revocation, rate limiting, restock dedup |

---

## Quick Start

### 1. Configure Environment Variables
Copy `.env.example` to `.env` and populate strong random secrets (`JWT_SECRET`, `INTERNAL_API_SECRET`, `DATABASE_PASSWORD`, `REDIS_PASSWORD`, plus optional `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` and SMTP credentials):

```bash
cp .env.example .env
```

> **Security note:** `.env` is gitignored. Never commit real credentials or secrets to version control.

### 2. Start the Stack with Docker
```bash
docker compose up -d
```

- Storefront: `http://localhost:3005`
- Catalog: `http://localhost:3005/products`
- Admin Atelier: `http://localhost:3005/admin`
- API Gateway: `http://localhost:3000`

### 3. Run Database Migrations & Create an Admin Account
```bash
npm run prisma:generate
npm run prisma:migrate
```

Create an administrator account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`:
```bash
node services/auth-service/create-admin.js
```

---

## Retail Excel / CSV Bulk Import

In `/admin` → **Products** → **Import Excel / CSV**, administrators can upload `.xlsx` or `.csv` files (up to 1,000 rows, max 5 MB) in the retail format:

| Column | Required | Notes |
|---|---|---|
| `Code` | Optional | Numeric SKU/ID (auto-generated 5-digit ID if blank) |
| `Name` | Yes | Product name (or optional `Name EN`, `Name RU`, `Name ARM` columns) |
| `Quantity` | Optional | Stock count (defaults to `0`) |
| `Category` | Yes | Accepts canonical IDs or ARM/RU/EN labels (e.g. `Օծանելիք` → `fragrance`) |
| `Subcat1` | Yes | Accepts canonical IDs or ARM/RU/EN labels (e.g. `Տղամարդու` → `mens_perfume`, `Կանացի` → `womens_perfume`, `Ունիվերսալ` → `unisex_perfume`) |
| `Subcat2` | Optional | Level-2 subcategory |
| `Brand` | Optional | Brand name |
| `New` | Optional | `true`/`false`/`1`/`0`/`Այո`/`Да` |
| `Price` | Yes | Regular price in AMD (optional `Discount Price` also supported) |
| `Description` | Optional | Plain description or `Family. Top · Heart · Base` fragrance notes |
| `Link to picture` | Optional | External `https://` URL, `/uploads/...` path, or emoji icon |

Import toggles:
- **Update existing products matching Code (Sync / Upsert):** Creates new SKUs and updates existing ones in a single atomic transaction.
- **Download & cache external images locally (`/uploads/`):** SSRF-safe parallel downloader with magic-byte verification and SHA-256 deduplication.
- **Set Quantity = 0 for omitted products:** Optional full-snapshot POS sync mode.

---

## Useful Workspace Scripts

```bash
npm run build:shared      # Compile @onegashop/shared
npm run build:backend     # Build shared, api-gateway, auth-service, and product-service
npm run build:frontend    # Production Next.js build & typecheck
npm run prisma:generate   # Regenerate Prisma client from prisma/schema.prisma
npm run prisma:migrate    # Deploy pending Prisma migrations
```
