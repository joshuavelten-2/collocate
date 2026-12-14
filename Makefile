.PHONY: up down psql lint test test-nlp test-collocation

up: ## Start the local stack and wait until it is healthy
	docker compose up -d --wait

down: ## Stop the local stack (data is kept)
	docker compose down

psql: ## Open a psql shell on the local database
	docker compose exec postgres psql -U collocate -d collocate

lint: ## Lint every project
	cd nlp && uv run ruff check . && uv run ruff format --check .

test: test-nlp test-collocation ## Run every test suite

test-nlp:
	cd nlp && uv run pytest

test-collocation:
	cd collocation && ./mvnw -B verify
