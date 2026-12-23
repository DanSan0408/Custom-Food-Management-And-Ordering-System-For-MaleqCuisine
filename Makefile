.PHONY: help install db dev backend frontend seed test lint build

help:
	@printf '%s\n' 'make dev       Start MySQL container, backend, and frontend together' 'make db        Start local Docker MySQL container (maleq-test-mysql)' 'make backend   Start the backend with automatic reload' 'make frontend  Start the frontend development server' 'make install   Install backend and frontend dependencies' 'make seed      Seed the configured local test database' 'make test      Run backend unit tests' 'make lint      Check frontend lint' 'make build     Build the frontend'

install:
	npm ci --prefix backend
	npm ci --prefix maleq-admin

db:
	@if command -v docker >/dev/null 2>&1; then \
		if ! docker info >/dev/null 2>&1; then \
			echo "Docker daemon not running — launching Docker Desktop..."; \
			open -a Docker 2>/dev/null || true; \
			for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do \
				docker info >/dev/null 2>&1 && break; \
				sleep 2; \
			done; \
		fi; \
		if docker ps -a --format '{{.Names}}' 2>/dev/null | grep -qx 'maleq-test-mysql'; then \
			docker start maleq-test-mysql >/dev/null && echo "MySQL container (maleq-test-mysql) is running."; \
		fi; \
	fi

dev: db
	$(MAKE) -j2 backend-server frontend

backend: db
	$(MAKE) backend-server

backend-server:
	npm run dev --prefix backend

frontend:
	npm run dev --prefix maleq-admin

seed: db
	npm run seed:demo --prefix backend

test:
	npm test --prefix backend

lint:
	npm run lint --prefix maleq-admin

build:
	npm run build --prefix maleq-admin
