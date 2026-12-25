# ==============================================================================
# OnegaShop - Server & Deployment Automation Makefile
# ==============================================================================

SHELL := /bin/bash
PROJECT_DIR := $(shell pwd)
SERVICE_NAME := onegashop
COMPOSE := docker compose

# Load .env variables if present (used for DB/Redis helper targets)
ifneq (,$(wildcard .env))
include .env
export
endif

DB_USER := $(or $(strip $(subst ",,$(DATABASE_USER))),postgres)
DB_NAME := $(or $(strip $(subst ",,$(DATABASE_NAME))),onegashop)
REDIS_PASS := $(strip $(subst ",,$(REDIS_PASSWORD)))
ADMIN_MAIL := $(strip $(subst ",,$(ADMIN_EMAIL)))
ADMIN_PASS := $(strip $(subst ",,$(ADMIN_PASSWORD)))

.PHONY: help all init start start-nobuild up run stop down restart \
	logs logs-gateway logs-auth logs-product logs-frontend logs-db logs-tunnel \
	ps status build migrate seed-admin autostart enable-boot update \
	db-shell redis-cli backup restore clean

# Default target: display help
all: help

help:
	@echo "================================================================================"
	@echo "✨ OnegaShop — Deployment & Server Management Commands ✨"
	@echo "================================================================================"
	@echo "  make init              Create .env from .env.example if missing"
	@echo "  make start (or run)    Build and start all 6 containers in the background"
	@echo "  make start-nobuild     Start containers using existing local images (no pull)"
	@echo "  make autostart         Configure Linux systemd to start OnegaShop on boot"
	@echo "  make stop (or down)    Stop and remove active containers"
	@echo "  make restart           Restart all running containers"
	@echo "  make status (or ps)    Display container health and status"
	@echo "  make logs              Stream logs for all services"
	@echo "  make logs-gateway      Stream logs for api-gateway only"
	@echo "  make logs-auth         Stream logs for auth-service only"
	@echo "  make logs-product      Stream logs for product-service only"
	@echo "  make logs-frontend     Stream logs for frontend only"
	@echo "  make logs-db           Stream logs for PostgreSQL only"
	@echo "  make logs-tunnel       Stream logs for Cloudflare Tunnel only"
	@echo "  make build             Compile shared lib, all backend services, and frontend"
	@echo "  make migrate           Generate Prisma client and apply pending DB migrations"
	@echo "  make seed-admin        Create initial ADMIN account from .env credentials"
	@echo "  make update            Pull latest git changes, rebuild, and run migrations"
	@echo "  make db-shell          Open an interactive PostgreSQL psql shell"
	@echo "  make redis-cli         Open an authenticated Redis CLI shell"
	@echo "  make backup            Create a compressed PostgreSQL snapshot in backups/"
	@echo "  make restore           Restore PostgreSQL from backups/latest.sql.gz"
	@echo "  make clean             Prune unused Docker images and build caches"
	@echo "================================================================================"

# Initialize .env file if it does not exist
init:
	@if [ ! -f .env ]; then \
		echo "⚙️ Creating .env from .env.example..."; \
		cp .env.example .env; \
		echo "⚠️ Please edit .env with strong secrets (JWT_SECRET, INTERNAL_API_SECRET, DATABASE_PASSWORD, REDIS_PASSWORD) before starting!"; \
	else \
		echo "✓ .env file already exists."; \
	fi

# Build and start full stack in background
start: init
	@echo "🚀 Building and starting OnegaShop stack..."
	@which systemctl >/dev/null 2>&1 && sudo systemctl enable docker 2>/dev/null || true
	$(COMPOSE) up -d --build
	@echo ""
	@echo "✅ OnegaShop is running!"
	@echo "   Storefront:    http://localhost:3005"
	@echo "   Admin Atelier: http://localhost:3005/admin"
	@echo "   API Gateway:   http://localhost:3000"

run: start
up: start

# Start using existing local images without pulling from Docker Hub
start-nobuild: init
	@echo "🚀 Starting OnegaShop stack from local images..."
	$(COMPOSE) up -d --no-build
	@echo "✅ Containers are running! Use 'make status' or 'make logs' to inspect."

# Configure Linux systemd unit so containers launch automatically on server boot
autostart:
	@echo "🔧 Configuring systemd autostart on boot..."
	@if which systemctl >/dev/null 2>&1; then \
		sudo systemctl enable docker || true; \
		echo "Creating /etc/systemd/system/$(SERVICE_NAME).service..."; \
		printf '%s\n' \
			"[Unit]" \
			"Description=OnegaShop E-Commerce Platform" \
			"Requires=docker.service" \
			"After=docker.service network-online.target" \
			"Wants=network-online.target" \
			"" \
			"[Service]" \
			"Type=oneshot" \
			"RemainAfterExit=yes" \
			"WorkingDirectory=$(PROJECT_DIR)" \
			"ExecStart=/usr/bin/docker compose up -d" \
			"ExecStop=/usr/bin/docker compose down" \
			"TimeoutStartSec=0" \
			"" \
			"[Install]" \
			"WantedBy=multi-user.target" \
			| sudo tee /etc/systemd/system/$(SERVICE_NAME).service > /dev/null; \
		sudo systemctl daemon-reload; \
		sudo systemctl enable $(SERVICE_NAME).service; \
		echo "✅ Systemd service installed and enabled!"; \
	else \
		echo "ℹ️ systemd not detected in this environment."; \
	fi

enable-boot: autostart

# Stop services
stop:
	@echo "🛑 Stopping OnegaShop services..."
	$(COMPOSE) down

down: stop

# Restart services
restart:
	@echo "🔄 Restarting all OnegaShop containers..."
	$(COMPOSE) restart
	@echo "✓ Restart complete."

# Logs
logs:
	$(COMPOSE) logs -f

logs-gateway:
	$(COMPOSE) logs -f api-gateway

logs-auth:
	$(COMPOSE) logs -f auth-service

logs-product:
	$(COMPOSE) logs -f product-service

logs-frontend:
	$(COMPOSE) logs -f frontend

logs-db:
	$(COMPOSE) logs -f postgres

logs-tunnel:
	$(COMPOSE) logs -f cloudflare-tunnel

# Status
status:
	$(COMPOSE) ps

ps: status

# Compile all workspaces locally
build:
	@echo "🔨 Building @onegashop/shared, backend services, and frontend..."
	npm run build:backend
	npm run build:frontend
	@echo "✅ All workspaces built successfully."

# Apply Prisma migrations inside auth-service container
migrate:
	@echo "🗄️ Generating Prisma client and deploying migrations..."
	docker exec onegashop-auth-service npx prisma generate --schema=/app/prisma/schema.prisma
	docker exec onegashop-auth-service npx prisma migrate deploy --schema=/app/prisma/schema.prisma
	@echo "✅ Database migrations are up to date."

# Seed initial ADMIN account using ADMIN_EMAIL and ADMIN_PASSWORD from .env
seed-admin:
	@echo "👑 Seeding administrator account..."
	docker exec -e ADMIN_EMAIL="$(ADMIN_MAIL)" -e ADMIN_PASSWORD="$(ADMIN_PASS)" \
		onegashop-auth-service node /app/services/auth-service/create-admin.js

# Pull latest code, rebuild containers, and apply migrations
update:
	@echo "📥 Pulling latest git updates..."
	git pull
	@echo "🔄 Rebuilding and restarting containers..."
	$(COMPOSE) up -d --build
	@$(MAKE) migrate
	@echo "✅ Update complete and OnegaShop is running!"

# Interactive PostgreSQL shell
db-shell:
	@echo "🔑 Connecting to PostgreSQL ($(DB_NAME))..."
	docker exec -it onegashop-db psql -U "$(DB_USER)" -d "$(DB_NAME)"

# Interactive Redis CLI
redis-cli:
	@echo "🔑 Connecting to Redis..."
	docker exec -it onegashop-redis redis-cli -a "$(REDIS_PASS)"

# Create an atomic compressed PostgreSQL backup
backup:
	@mkdir -p backups
	@set -o pipefail; \
	TS=$$(date +%Y%m%d_%H%M%S); \
	FILE="backups/onegashop_$$TS.sql.gz"; \
	echo "💾 Creating PostgreSQL backup: $$FILE..."; \
	docker exec onegashop-db pg_dump -U "$(DB_USER)" -d "$(DB_NAME)" | gzip > "$$FILE.tmp"; \
	mv "$$FILE.tmp" "$$FILE"; \
	cp "$$FILE" backups/latest.sql.gz; \
	echo "✅ Backup saved to $$FILE and backups/latest.sql.gz"

# Restore PostgreSQL from backups/latest.sql.gz
restore:
	@if [ ! -f backups/latest.sql.gz ]; then \
		echo "❌ backups/latest.sql.gz does not exist!"; \
		exit 1; \
	fi
	@echo "⚠️ Restoring PostgreSQL ($(DB_NAME)) from backups/latest.sql.gz..."
	gunzip -c backups/latest.sql.gz | docker exec -i onegashop-db psql -U "$(DB_USER)" -d "$(DB_NAME)"
	@echo "✅ Database restored successfully!"

# Clean unused Docker images
clean:
	@echo "🧹 Pruning unused Docker images and build caches..."
	docker image prune -f
	@echo "✓ Clean complete."
