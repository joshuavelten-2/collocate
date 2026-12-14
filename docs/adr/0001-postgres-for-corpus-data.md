# Postgres for corpus data

The offline pipeline's collocation statistics (lemmas, pairs, examples) are loaded into Postgres, which only the collocation service reads. We chose this over the original plan of a read-only SQLite file baked into the API image. Postgres teaches the real-world Spring stack (Spring's JDBC support, Flyway), and it is ready for a future user service that needs writes. Hibernate's support for SQLite is also weak.

## Consequences

- The pipeline needs a load step (e.g. `COPY` into staging tables, then swap) instead of just emitting a file.
- Corpus data is no longer versioned with the image, so each corpus build needs a version recorded in the database to show which data is live.
