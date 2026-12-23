<div align="center">

# OnegaShop — Onega Beauty Atelier

**Luxury Cosmetics & Fragrance E-Commerce Platform (NestJS Microservices + Next.js 14 Glassmorphic Storefront)**

[![Next.js 14](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![NestJS 11](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL 15](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma 6](https://img.shields.io/badge/Prisma-6.x-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Redis 7](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![License: All Rights Reserved](https://img.shields.io/badge/License-All%20Rights%20Reserved-B91C1C)](./LICENSE)

A full-stack, trilingual (**EN / RU / ARM**) cosmetics & fragrance commerce platform pairing an interactive **Matter.js physics & adaptive glassmorphic storefront** with a hardened **NestJS microservices backend** and an all-in-one **Admin Atelier** featuring live retail Excel/CSV stock sync.

[Storefront Platform](#storefront-web-platform) • [Admin Atelier](#admin-atelier-admin) • [Architecture](#architecture--system-design) • [Security & Anti-Abuse](#security--anti-abuse) • [Deployment](#deployment--setup)

</div>

---

## Overview

OnegaShop runs a 6-container microservice stack backed by **PostgreSQL 15**, **Redis 7**, **Prisma**, **Google OAuth 2.0**, and **SMTP email verification**:

| Surface | Entry Point | Core Purpose |
| :--- | :--- | :--- |
| **Storefront Web App** | `http://localhost:3005` (`frontend/`) | Interactive physics hero, 7 dynamic color themes with perceptual RGB transitions, filterable catalog, fragrance scent-notes modal, floating glass cart & wishlist drawers, and editorial blog. |
| **Admin Atelier** | `http://localhost:3005/admin` (`frontend/src/app/admin/`) | RBAC-protected operations dashboard: live KPIs, inventory table with inline stock/status/delete controls, retail `.xlsx`/`.csv` bulk sync + SSRF-safe image mirroring, order fulfillment, collections, and blog CMS. |
| **API Gateway** | `http://localhost:3000` (`services/api-gateway/`) | Single public edge proxy handling JWT verification, Redis token revocation, CSRF Origin validation, tiered Redis rate limiting, RBAC enforcement, and `/uploads` static proxying. |
| **Auth & Product Services** | Internal Docker Network (`:3001`, `:3002`) | Isolated NestJS microservices for Email/OTP & Google OAuth 2.0 authentication (`auth-service`) and catalog, likes, restock dedup, orders, admin CRUD, and Excel import (`product-service`). |

---

## Storefront Web Platform

Engineered with **Next.js 14 (App Router)**, **Framer Motion**, and **Matter.js**, featuring dynamic theme-tinted glassmorphism and seamless **English / Russian / Armenian** localization:

### Core Modules
- **✦ Interactive Physics Hero (`/`)**
  Real-time **Matter.js** falling cosmetics showcase (`CosmeticsPhysicsHero.tsx`) where shoppers can grab, drag, and toss items across the stage, paired with **7 rotating hero backdrops** and synchronized color themes (`Soft Salmon`, `Azure Lagoon`, `Botanical Sage`, `Warm Caramel`, `Velvet Rose Magenta`, `Pearl Slate`, `Velvet Obsidian`) that dissolve smoothly every 30 seconds via gamma-corrected perceptual RGB interpolation.
- **🛍️ Filterable Catalog (`/products`)**
  Backed by a subtle animated logo video (`intro.mp4` → `logo_loop.mp4`) and color-only 30-second theme rotation (which locks when a shopper picks a swatch). Includes multi-level category/subcategory filtering (`CategorySidebar`), brand multi-select, price range, In-Stock / On-Sale / New Arrivals toggles, search, and price sorting synced to URL parameters.
- **🌸 Luxury Product Showcase (`ProductDetailsModal`)**
  Theme-adaptive frosted glass popup that automatically parses perfume note descriptions (`Family. Top · Heart · Base`) into a dedicated **Fragrance Notes Pyramid** card, shows exact stock counts, provides stock-aware `- / qty / +` feedback, and supports persistent wishlist likes.
- **🛒 Floating Glass Cart, Checkout & Order Tracking (`CartDrawer` & `FavoritesDrawer`)**
  Crystal-clear Header-matched floating glass drawers with adaptive light/dark ink, `localStorage` cart persistence, discount savings summary, phone-confirmed checkout, and a live **My Orders** history tab.
- **🔐 Seamless Authentication (`LoginModal` & `/auth/callback`)**
  Supports **Google OAuth 2.0** (Authorization Code + PKCE `S256`) and **Email + 6-digit OTP** registration and password recovery.
- **📖 Editorial Blog & Featured Collections**
  Curated homepage collections and multi-image trilingual editorial stories (`/blog/[id]`).

---

## Admin Atelier (`/admin`)

Protected by gateway + downstream **ADMIN RBAC** (`DownstreamAuthGuard` + `RolesGuard`), featuring a unified blush-ivory glass UI fully localized in **EN / RU / ARM**:

### Operations & Capabilities
- **📊 Live 4-Card KPI Strip:** Tracks total catalog products (with low-stock and out-of-stock counters), pending orders (highlighted when `> 0`), confirmed revenue in AMD, and collections/blog counts.
- **📦 List-First Inventory Management:** Search by SKU, trilingual name, or brand; filter by category, stock tier, or active status; adjust inventory inline (`- / qty / +`); toggle Active/Inactive in one click; and delete items with **in-row inline confirmation** (no modal mouse travel).
- **📑 Retail Excel / CSV Bulk Sync (`POST /api/admin/import-products`):**
  - Accepts `.xlsx` and `.csv` retail stock exports up to **1,000 rows / 5 MB** (`Code, Name, Quantity, Category, Subcat1, Subcat2, Brand, New, Price, Description, Link to picture`, plus optional `Discount Price` and multilingual `Name/Description EN|RU|ARM`).
  - Automatically normalizes Armenian, Russian, and English category names (`Օծանելիք` → `fragrance`, `Տղամարդու` → `mens_perfume`, `Կանացի` → `womens_perfume`, `Ունիվերսալ` → `unisex_perfume`, etc.).
  - **Upsert / Sync Mode:** Repeatable stock updates by `Code` inside a single Prisma transaction.
  - **SSRF-Safe Local Image Mirroring:** Downloads external `Link to picture` URLs in parallel, validates magic bytes, deduplicates via SHA-256 into `/uploads/`, and blocks all private/loopback/metadata IPs.
  - **Optional Full-Snapshot Sync:** Atomically sets `quantity = 0` for catalog items omitted from a full POS export.
- **🧾 Order Fulfillment (`AdminOrdersTable`):** Newest-first order list with customer name/email, sanitized `tel:` links, status filter pills (`All`, `Pending`, `Confirmed`, `Canceled`), expandable ordered line items, and atomic **Confirm** (verifies & deducts stock in one transaction) and **Cancel** actions.
- **🎨 Collections & Editorial Blog CMS:** Create/edit curated product collections (with duplicate slug protection) and multi-image blog posts with cover selection and local drag-and-drop uploads.
- **🔄 ArmSoft Trade (ՀԾ-Առևտուր) Live Sync:** Strictly **read-only** pull of stock and retail prices from the store's MS SQL Server (over Tailscale), matched by product `Code`. Includes connection test, dry-run diff preview, SKU/barcode lookup, schema discovery, sync history, a Redis-locked optional background scheduler (`ARMSOFT_SYNC_ENABLED`), and a SQL guard that rejects anything but `SELECT`/`WITH`. Online orders reserve stock at checkout (restored on cancel) so the next sync never oversells.

---

## Architecture & System Design

```mermaid
flowchart LR
    USER["Shoppers & Admins\n(Browser)"] <-->|"HTTP :3005"| FE["Next.js 14 Frontend\n(onegashop-frontend)"]
    USER <-->|"REST API & /uploads :3000"| GW["NestJS API Gateway\n(onegashop-api-gateway)\nJWT · Redis Revocation · CSRF · Rate Limit"]

    GW <-->|"x-internal-secret\n/auth/*"| AUTH["Auth Service :3001\n(onegashop-auth-service)\nOTP · Google OAuth 2.0"]
    GW <-->|"x-internal-secret\n/products/* · /orders/* · /admin/* · /uploads/*"| PROD["Product Service :3002\n(onegashop-product-service)\nCatalog · Orders · Import · Uploads"]

    AUTH <-->|"Prisma ORM"| PG[("PostgreSQL 15\n(onegashop-db)")]
    PROD <-->|"Prisma ORM"| PG
    GW <-->|"Revocation & Rate Limits"| REDIS[("Redis 7\n(onegashop-redis)")]
    AUTH <-->|"OTP & OAuth State/Tickets"| REDIS
    PROD <-->|"Restock Dedup"| REDIS

    AUTH -->|"PKCE S256"| GOOGLE["Google OAuth 2.0"]
    AUTH -->|"Verification OTPs"| SMTP["SMTP Mail Server"]
    PROD <-->|"Named Volume"| UPLOADS[("uploads_data\nCached Images")]
```

### API Surface

<details>
<summary><strong>Click to view key Gateway REST endpoints</strong></summary>

#### Public & Authenticated Storefront Endpoints
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Public | List active (`isAvailable: true`) products with `likesCount` |
| `GET` | `/api/products/:id` | Public | Fetch single active product |
| `GET` | `/api/products/collections` | Public | Fetch featured collections with active products |
| `GET` | `/api/products/blogs` | Public | Fetch editorial blog posts |
| `GET` | `/uploads/:filename` | Public | Serve validated uploaded/mirrored product & blog images |
| `POST` | `/api/auth/login` | Public | Sign in and set `HttpOnly` `onega_token` cookie |
| `POST` | `/api/auth/register-request` | Public | Request 6-digit registration OTP (anti-enumeration) |
| `POST` | `/api/auth/verify-otp` | Public | Verify registration OTP and sign in |
| `POST` | `/api/auth/forgot-password` | Public | Send 6-digit password reset OTP |
| `POST` | `/api/auth/reset-password` | Public | Reset password & revoke all prior sessions in Redis |
| `GET` | `/api/auth/google` | Public | Initiate Google OAuth 2.0 PKCE flow |
| `POST` | `/api/auth/oauth/exchange` | Public | Exchange 60s single-use OAuth ticket for session cookie |
| `POST` | `/api/auth/logout` | Public | Revoke JWT `jti` in Redis and clear cookie |
| `GET` | `/api/auth/me` | User | Fetch current profile, role, and `likedProductIds` |
| `POST` | `/api/products/:id/like` | User | Toggle wishlist favorite |
| `POST` | `/api/products/:id/request` | User | Submit restock request (Redis-deduplicated 24h/user) |
| `POST` | `/api/orders` | User | Create `PENDING` order with server-side price calculation |
| `GET` | `/api/orders/me` | User | Fetch current user's order history |

#### Admin Atelier Endpoints (`ADMIN` Role Required)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/products` | List all products (including hidden `isAvailable: false` items) |
| `POST` / `PATCH` / `DELETE` | `/api/admin/products(/:id)` | Create, update, or delete products (safe `409` if linked to orders) |
| `POST` | `/api/admin/import-products` | Bulk import `.xlsx`/`.csv` (`?mode=upsert&mirrorImages=true&zeroMissing=false`) |
| `POST` | `/api/admin/upload` | Upload single image (5 MB max, magic-byte verified) |
| `GET` | `/api/admin/orders` | List all orders newest-first with customer & item relations |
| `PATCH` | `/api/admin/orders/:id/apply` | Atomically confirm order (`PENDING -> APPLIED`) and deduct stock |
| `PATCH` | `/api/admin/orders/:id/cancel` | Atomically cancel order (`PENDING -> CANCELED`) |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/admin/collections(/:id)` | Manage featured collections |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/admin/blogs(/:id)` | Manage editorial blog posts |

</details>

### Repository Layout

<details>
<summary><strong>Click to expand directory tree</strong></summary>

```text
OnegaShop/
├── frontend/
│   ├── next.config.mjs                       # Security headers (CSP, Permissions-Policy, X-Frame-Options, HSTS)
│   ├── public/                               # Logos, hero_background/ (7 themes), intro.mp4, logo_loop.mp4
│   └── src/
│       ├── app/
│       │   ├── page.tsx                      # Main storefront landing page
│       │   ├── products/                     # Catalog page with filters, video backdrop & theme cycling
│       │   ├── blog/[id]/                    # Editorial blog article page
│       │   ├── auth/callback/                # Google OAuth single-use ticket exchange route
│       │   └── admin/                        # Admin Atelier (KPIs, Products, Import, Orders, Collections, Blog)
│       ├── components/                       # Header, MegaMenu, CosmeticsPhysicsHero, CategorySidebar, ProductCard,
│       │                                     # ProductDetailsModal, CartDrawer, FavoritesDrawer, LoginModal, Footer
│       ├── config/heroThemes.ts              # 7 rotating themes + perceptual gamma-2.2 RAF color interpolator
│       ├── constants/categories.json         # 3-level EN/RU/ARM category hierarchy
│       ├── context/                          # AuthContext, CartContext, LanguageContext
│       └── utils/                            # categoryTranslations.ts, mediaUrl.ts
├── services/
│   ├── api-gateway/src/                      # Edge proxy, AuthMiddleware, GatewayRedisService, CSRF & rate limiting
│   ├── auth-service/src/                     # AuthController/Service, MailService, RedisService, create-admin.js
│   └── product-service/src/                  # ProductModule, OrderModule, AdminModule, category-normalizer, image-mirror
├── libs/shared/src/                          # DownstreamAuthGuard, RolesGuard, @Roles, AllExceptionsFilter
├── prisma/
│   ├── schema.prisma                         # Canonical PostgreSQL schema
│   ├── migrations/                           # Prisma SQL migrations
│   └── seed.ts                               # Environment-driven admin seeder
├── docker-compose.yml                        # 6-service Docker stack with least-privilege env scoping
├── Makefile                                  # Deployment, migration, backup, restore & server management commands
├── .env.example                              # Configuration template (no secrets committed)
└── package.json                              # npm workspaces monorepo scripts
```

</details>

---

## Security & Anti-Abuse

- **Session Hardening & Token Revocation:**
  - Browser auth uses `HttpOnly`, `SameSite=Lax` cookies (`onega_token`) with raw `accessToken` stripped from JSON payloads.
  - Every JWT carries a unique `jti` and millisecond `issuedAtMs`. Logout revokes the `jti` in Redis; password reset sets `auth:valid_after:<userId>` to immediately invalidate all prior sessions across devices.
  - Registration and login equalize `bcrypt` (cost `12`) timing and return anti-enumeration responses.
- **Edge CSRF & Rate Limiting:**
  - `api-gateway` enforces `Origin` / `Referer` verification against `CORS_ORIGIN` on all state-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) and rejects cookie-authenticated mutations missing `Origin`.
  - Tiered Redis rate limits guard `/api/orders`, restock requests, admin uploads/imports, mutations, and reads alongside per-endpoint throttling on `auth-service`.
- **Internal Trust & Least-Privilege Containers:**
  - `auth-service`, `product-service`, and `redis` run strictly on the internal Docker network; `postgres` binds to `127.0.0.1:5432`.
  - `api-gateway` strips client-supplied `x-user-id`, `x-user-role`, and `x-internal-secret` headers and attaches a validated `x-internal-secret` verified with `crypto.timingSafeEqual` downstream.
  - `docker-compose.yml` scopes environment variables per service (e.g., `api-gateway` receives no DB/OAuth/SMTP secrets; `product-service` receives no JWT/OAuth/SMTP secrets).
- **Upload, Import & Order Integrity:**
  - Uploads verify MIME + magic bytes (JPEG/PNG/WebP/GIF only, 5 MB cap) and serve with `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'`.
  - External image mirroring performs DNS and per-redirect SSRF validation blocking loopback, private IPv4/IPv6, Docker internal hosts, and cloud metadata endpoints.
  - Order totals are calculated exclusively server-side and stock deductions execute atomically inside PostgreSQL transactions.

---

## Deployment & Setup

### Prerequisites
- Docker & Docker Compose
- GNU Make *(optional, for one-command `make` helpers)*
- Node.js 20+ *(optional, for local host builds)*

### Quick Start

```bash
# 1. Initialize .env from template and fill in strong secrets
make init

# 2. Build and launch all 6 services (postgres, redis, api-gateway, auth-service, product-service, frontend)
make start

# 3. Apply database migrations and create your initial ADMIN account
make migrate
make seed-admin

# 4. Check container health and stream logs
make status
make logs
```

> **Tip (offline / cached local images):** If Docker images are already built locally, use `make start-nobuild` to bring up the stack without pulling from Docker Hub.

### Key Configuration Variables (`.env.example`)

| Group | Variables |
| :--- | :--- |
| **PostgreSQL** | `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `DATABASE_URL` |
| **Redis** | `REDIS_PASSWORD`, `REDIS_URL` |
| **Security Secrets** | `JWT_SECRET`, `INTERNAL_API_SECRET` *(generate 32+ byte random hex secrets)* |
| **Origins & URLs** | `CORS_ORIGIN`, `FRONTEND_URL`, `TRUST_PROXY` |
| **Google OAuth 2.0** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` |
| **SMTP Email (OTPs)** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE` |
| **Admin Bootstrap** | `ADMIN_EMAIL`, `ADMIN_PASSWORD` *(min 10 chars, used by `make seed-admin`)* |

### Backups, Maintenance & Operations

```bash
# Trigger an instant compressed PostgreSQL snapshot (saves timestamped + backups/latest.sql.gz)
make backup

# Restore PostgreSQL from backups/latest.sql.gz
make restore

# Open interactive PostgreSQL or Redis shells
make db-shell
make redis-cli

# Compile all workspaces locally (shared, gateway, auth, product, frontend)
make build

# Pull latest git changes, rebuild containers, and deploy migrations
make update

# Configure Linux systemd to auto-start OnegaShop on server boot
make autostart
```

---

## License & Copyright

**Copyright © 2026 Gor Sargsyan (OnegaShop / Onega Beauty Atelier). All Rights Reserved.**

This project is **proprietary and confidential**. All source code, UI/UX designs, visual assets, branding, animations, and documentation are strictly protected under [LICENSE](./LICENSE). No part of this website or repository may be copied, reproduced, modified, distributed, hosted, or used for any commercial or non-commercial purpose without prior express written permission from the copyright holder.
