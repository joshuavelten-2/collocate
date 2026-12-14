import os
import uuid
from pathlib import Path

import psycopg
import pytest
from psycopg import sql
from psycopg.conninfo import make_conninfo

MIGRATIONS = Path(__file__).parents[3] / "collocation/src/main/resources/db/migration"
DATABASE_URL = os.environ.get(
    "DATABASE_URL", "postgresql://collocate:collocate@localhost:5432/collocate"
)


@pytest.fixture
def database() -> str:
    """A connection string to a fresh schema holding the collocation service's tables.

    Built from the Flyway migrations in a throwaway schema, so tests never touch the
    live corpus. Skips the test if Postgres is not reachable.
    """
    schema = f"test_{uuid.uuid4().hex[:12]}"
    try:
        admin = psycopg.connect(DATABASE_URL, autocommit=True)
    except psycopg.OperationalError as error:
        pytest.skip(f"Postgres not reachable at DATABASE_URL: {error}")
    conninfo = make_conninfo(DATABASE_URL, options=f"-c search_path={schema}")
    with admin:
        admin.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(schema)))
        try:
            with psycopg.connect(conninfo, autocommit=True) as conn:
                for migration in sorted(MIGRATIONS.glob("V*__*.sql")):
                    conn.execute(migration.read_text())
            yield conninfo
        finally:
            admin.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(schema)))
