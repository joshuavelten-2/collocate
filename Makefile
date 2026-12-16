.PHONY: up down psql pipeline smoke explain-smoke explain-eval api-spec api-spec-json theme web storybook lint test test-nlp test-collocation test-ui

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

explain-smoke: ## Explain one suggestion through the running stack (needs `make up` and ANTHROPIC_API_KEY in .env)
	curl -fsS http://localhost:$(COLLOCATION_PORT)/v1/explain -H 'Content-Type: application/json' \
		-d '{"noun":"泳ぎ","particle":"を","verb":"学ぶ","suggestion":{"particle":"を","verb":"覚える"}}'
	@echo

explain-eval: ## Explain the plan's flagged test sentences through the running stack and count grounded answers (real Claude calls)
	python3 -I scripts/explain_eval.py http://localhost:$(COLLOCATION_PORT)

API_SPEC := ui/shared/openapi.json

api-spec: api-spec-json ## Save the running collocation service's OpenAPI spec and regenerate the web app's API types (needs `make up`)
	cd ui && pnpm --filter @collocate/shared gen:api

api-spec-json: ## Save only the spec; CI compares it with the committed one
	curl -fsS http://localhost:$(COLLOCATION_PORT)/v3/api-docs \
		| python3 -c 'import json, sys; spec = json.load(sys.stdin); spec.pop("servers", None); print(json.dumps(spec, indent=2, ensure_ascii=False))' \
		> $(API_SPEC)

theme: ## Regenerate the UI's theme CSS from the decisions in design/
	cd ui && pnpm --filter @collocate/shared gen:theme

web: ## Run the web app at http://localhost:5173 against the running stack (needs `make up`)
	cd ui && pnpm dev

storybook: ## Browse the UI components in every state and theme at http://localhost:6006
	cd ui && pnpm storybook

lint: ## Lint every project
	cd nlp && uv run ruff check . && uv run ruff format --check .
	cd ui && pnpm lint

test: test-nlp test-collocation test-ui ## Run every test suite

test-nlp: ## Needs `make up` for the loader tests; they skip without Postgres
	cd nlp && uv run pytest

test-collocation:
	cd collocation && ./mvnw -B verify

test-ui:
	cd ui && pnpm test
