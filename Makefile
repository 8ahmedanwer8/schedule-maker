.PHONY: help status deploy \
	prod-up prod-down prod-reload-env prod-logs prod-health prod-backup-db \
	dev-up dev-down dev-reload-env dev-logs \
	local-up local-down local-logs \
	caddy-reload

PROD_COMPOSE := docker compose -f docker-compose.prod.yml
DEV_COMPOSE  := docker compose -f docker-compose.dev.yml
LOCAL_COMPOSE := docker compose

help: ## Show available commands
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

# --- Production (classnap.com) ---

deploy: ## Pull latest main, rebuild prod, and check health
	git pull --ff-only
	$(PROD_COMPOSE) up -d --build
	@$(MAKE) prod-health

prod-up: ## Build and start prod containers
	$(PROD_COMPOSE) up -d --build

prod-reload-env: ## Apply backend/.env.prod changes without rebuilding
	$(PROD_COMPOSE) up -d --force-recreate backend

prod-down: ## Stop prod containers
	$(PROD_COMPOSE) down

prod-logs: ## Tail prod container logs
	$(PROD_COMPOSE) logs -f --tail=100

prod-health: ## Check live prod health endpoint (retries briefly during startup)
	@curl -fsS --retry 10 --retry-delay 1 --retry-all-errors https://classnap.com/api/health && echo

prod-backup-db: ## Create a safe online backup of prod SQLite DB (WAL-safe)
	@mkdir -p backend/data/backups
	@python3 -c 'import sqlite3, datetime; ts = datetime.datetime.utcnow().strftime("%Y%m%d-%H%M%S"); src = sqlite3.connect("backend/data/prod/usage.db"); dst = sqlite3.connect(f"backend/data/backups/prod-{ts}.db"); src.backup(dst); dst.close(); src.close(); print(f"Backed up to backend/data/backups/prod-{ts}.db")'

# --- Staging / Dev (dev.classnap.com) ---

dev-up: ## Build and start dev containers
	$(DEV_COMPOSE) up -d --build

dev-reload-env: ## Apply backend/.env.dev changes without rebuilding
	$(DEV_COMPOSE) up -d --force-recreate backend

dev-down: ## Stop dev containers
	$(DEV_COMPOSE) down

dev-logs: ## Tail dev container logs
	$(DEV_COMPOSE) logs -f --tail=100

# --- Local (personal machine) ---

local-up: ## Build and start local stack (http://localhost:3000)
	@test -f backend/.env || (echo "Missing backend/.env - create it before running local-up" && exit 1)
	$(LOCAL_COMPOSE) up -d --build

local-down: ## Stop local containers
	$(LOCAL_COMPOSE) down

local-logs: ## Tail local container logs
	$(LOCAL_COMPOSE) logs -f --tail=100

# --- Server Ops ---

status: ## Show containers, Caddy state, and disk usage
	@docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
	@echo ""
	@printf "Caddy: " && systemctl is-active caddy
	@df -h /

caddy-reload: ## Validate and reload /etc/caddy/Caddyfile
	caddy validate --config /etc/caddy/Caddyfile
	systemctl reload caddy
