# OnegaShop

## Project Overview
OnegaShop is a high-end, aesthetic e-commerce platform for curated cosmetics. Built on a resilient NestJS micro-services backend and a Next.js glassmorphic frontend, it provides a seamless, secure, and multi-lingual shopping experience for customers alongside robust inventory management for administrators.

---

## Customer Guide

### Browsing & Language Support
Customers are greeted with a minimalist, Framer-Motion powered catalog. All product titles and descriptions dynamically switch between English, Russian, and Armenian based on the user's selected preference in the navigation header.

### Authentication
To ensure the security of orders and history, OnegaShop requires users to create an account.
- **Registration:** Click "Login", switch to "Register", and provide an email. You will receive an OTP (One-Time Password) to verify your identity.
- **Recovery:** Forgotten passwords can be securely reset via the OTP verification flow.

### Checkout Flow & Order History
- **Cart Drawer:** Add products to your cart and manage quantities effortlessly. If a product is discounted, you will clearly see the original price crossed out.
- **Checkout:** When checking out, a valid phone number is **mandatory**. Upon successful submission, a smooth success animation will confirm your order, and we will call you shortly to process it.
- **My Orders:** Click the "My Orders" tab within the Cart Drawer to track your historical and pending orders in real-time.

---

## Admin Guide

### Accessing the Dashboard
The Administration panel is heavily secured by our API Gateway RBAC (Role-Based Access Control). 
To access it:
1. Log in via the main website modal using an account assigned the `ADMIN` role.
2. Navigate directly to `http://localhost:3005/admin`.
*Note: Unauthorized users or guests will be met with a 403 Forbidden screen.*

### Management & Operations
The Admin Dashboard provides two primary tabs for store operations:
- **Product Management:** Add new inventory using the multi-language form. You must provide translations for Title and Description in AM, RU, and EN to ensure the customer-facing frontend remains consistent.
- **Order Management:** View all customer orders chronologically. 
  - **Stock Safety:** Orders begin in a `PENDING` state. When you click **Apply**, the backend initiates an atomic database transaction. It verifies the current stock; if sufficient, it deducts the inventory and moves the order to `APPLIED`. If stock is insufficient, the system will block the application to prevent phantom inventory tracking.

### Configuration & Security
Sensitive credentials such as the database URL, JWT secret, internal gateway secret, and Redis credentials are injected securely via the `.env` file at the root of the project (copy `.env.example` to `.env` and fill in strong random secrets). **Never expose the `.env` file or commit it to version control.**
- **Database Migrations:** The canonical Prisma schema and migrations live in `prisma/schema.prisma`. After updating it, run `npm run prisma:generate` (or `npx prisma generate --schema=prisma/schema.prisma`) to synchronize the TypeScript client.

---

## 🐳 Docker Setup
To run the full stack (Frontend, API Gateway, Auth Service, Product Service, PostgreSQL, and Redis):
```bash
docker-compose up -d --build
```
