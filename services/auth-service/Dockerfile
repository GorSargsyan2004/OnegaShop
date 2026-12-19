FROM node:20-slim

# Install openssl for Prisma
RUN apt-get update && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*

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

# Install only what's needed for auth-service and shared
RUN npm install -w services/auth-service -w libs/shared --include-workspace-root
RUN npm run build -w libs/shared

# Copy centralized Prisma schema and service source
COPY prisma ./prisma
COPY services/auth-service ./services/auth-service

WORKDIR /app/services/auth-service
RUN npm run prisma:generate

EXPOSE 3001

CMD ["npm", "run", "start:dev"]
