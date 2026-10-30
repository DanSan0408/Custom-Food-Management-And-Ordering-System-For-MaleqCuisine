.PHONY: help install dev backend frontend seed test lint build

help:
	@printf '%s\n' 'make dev       Start backend and frontend together' 'make backend   Start the backend with automatic reload' 'make frontend  Start the frontend development server' 'make install   Install backend and frontend dependencies' 'make seed      Seed the configured local test database' 'make test      Run backend unit tests' 'make lint      Check frontend lint' 'make build     Build the frontend'

install:
	npm ci --prefix backend
	npm ci --prefix maleq-admin

dev:
	$(MAKE) -j2 backend frontend

backend:
	npm run dev --prefix backend

frontend:
	npm run dev --prefix maleq-admin

seed:
	npm run seed:demo --prefix backend

test:
	npm test --prefix backend

lint:
	npm run lint --prefix maleq-admin

build:
	npm run build --prefix maleq-admin
