FROM node:20-slim

# Install openssl for Prisma and postgresql-client for managed DB backups/restores
RUN apt-get update && apt-get install -y openssl postgresql-client python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy all package.json files to maintain workspace structure
COPY package.json ./
COPY frontend/package.json ./frontend/
COPY libs/shared/package.json ./libs/shared/
COPY services/auth-service/package.json ./services/auth-service/
COPY services/product-service/package.json ./services/product-service/
COPY services/api-gateway/package.json ./services/api-gateway/

# Copy shared library source
COPY libs/shared ./libs/shared

# Install only what's needed for product-service and shared
RUN npm install -w services/product-service -w libs/shared --include-workspace-root
RUN npm run build -w libs/shared

# Copy centralized Prisma schema and service source
COPY prisma ./prisma
COPY services/product-service ./services/product-service

WORKDIR /app/services/product-service
RUN npm run prisma:generate

EXPOSE 3002

CMD ["npm", "run", "start:dev"]
