FROM node:20-slim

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

# Install only what's needed for api-gateway and shared
RUN npm install -w services/api-gateway -w libs/shared --include-workspace-root
RUN npm run build -w libs/shared

# Copy service source
COPY services/api-gateway ./services/api-gateway

WORKDIR /app/services/api-gateway

EXPOSE 3000

CMD ["npm", "run", "start:dev"]
