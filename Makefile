.PHONY: up down psql pipeline smoke lint test test-nlp test-collocation

# Host port for Postgres; override if 5432 is taken, e.g. `make up POSTGRES_PORT=5433`.
POSTGRES_PORT ?= 5432
COLLOCATION_PORT ?= 8080
DATABASE_URL ?= postgresql://collocate:collocate@localhost:$(POSTGRES_PORT)/collocate
export POSTGRES_PORT COLLOCATION_PORT DATABASE_URL

TATOEBA := data/jpn_sentences.tsv.bz2
TATOEBA_URL := https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences.tsv.bz2

up: ## Build and start the local stack and wait until it is healthy; the collocation service applies migrations
	docker compose up -d --wait --build

down: ## Stop the local stack (data is kept)
	docker compose down

psql: ## Open a psql shell on the local database
	docker compose exec postgres psql -U collocate -d collocate

pipeline: $(TATOEBA) ## Build corpus data from Tatoeba and load it into the local database
	cd nlp && uv run python -m pipeline --tatoeba ../$(TATOEBA)

$(TATOEBA):
	mkdir -p $(dir $@)
	curl -fL --retry 3 -o $@ $(TATOEBA_URL)

smoke: ## Check a sentence through the running stack (needs `make up`)
	curl -fsS http://localhost:$(COLLOCATION_PORT)/v1/check -H 'Content-Type: application/json' \
		-d '{"text":"泳ぎを学ぶのは難しい"}'
	@echo

lint: ## Lint every project
	cd nlp && uv run ruff check . && uv run ruff format --check .

test: test-nlp test-collocation ## Run every test suite

test-nlp: ## Needs `make up` for the loader tests; they skip without Postgres
	cd nlp && uv run pytest

test-collocation:
	cd collocation && ./mvnw -B verify
