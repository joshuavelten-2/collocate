"""Loading a corpus build into Postgres and making it live."""

import psycopg
from psycopg import sql

from pipeline.schemas import CorpusTables


class CorpusLoader:
    """Loads a corpus build so that readers never see a half-loaded one (ADR-0001).

    The schema belongs to the collocation service's Flyway migrations; this class only
    fills it. Rows are copied into ``*_next`` tables shaped like the live ones, then,
    in the same transaction, each ``*_next`` table is renamed over its live table and
    the build is recorded as the live one in ``corpus_build``. Readers block only for
    the renames at the end.

    :param conninfo: A libpq connection string, e.g.
        ``postgresql://collocate:collocate@localhost:5432/collocate``.
    """

    COLUMNS = {
        "lemma": ("id", "text", "role", "freq"),
        "pair": (
            "id",
            "noun_id",
            "particle",
            "verb_id",
            "freq",
            "freq_written",
            "freq_conv",
            "logdice",
        ),
        "example": (
            "id",
            "pair_id",
            "sentence",
            "source",
            "register",
            "start_offset",
            "end_offset",
        ),
    }

    def __init__(self, conninfo: str) -> None:
        self._conninfo = conninfo

    def load(self, tables: CorpusTables, sources: str) -> int:
        """Load a corpus build and make it the live one.

        :param tables: The rows to load.
        :param sources: Description of the corpora the build came from, recorded in
            ``corpus_build``.
        :return: The new build's ``corpus_build`` id.
        :raises psycopg.Error: If loading fails. Nothing is changed in that case.
        """
        rows = {"lemma": tables.lemmas, "pair": tables.pairs, "example": tables.examples}
        with psycopg.connect(self._conninfo) as conn, conn.transaction():
            for table, columns in self.COLUMNS.items():
                self._create_next(conn, table)
                self._copy(conn, table, columns, rows[table])
            for table in self.COLUMNS:
                self._swap(conn, table)
            conn.execute("UPDATE corpus_build SET is_live = false WHERE is_live")
            build_id = conn.execute(
                "INSERT INTO corpus_build (sources, is_live) VALUES (%s, true) RETURNING id",
                (sources,),
            ).fetchone()[0]
        return build_id

    @staticmethod
    def _create_next(conn: psycopg.Connection, table: str) -> None:
        """Create an empty ``<table>_next`` with the live table's columns and indexes.

        :param conn: Connection, inside the load transaction.
        :param table: Name of the live table.
        """
        conn.execute(
            sql.SQL(
                "DROP TABLE IF EXISTS {next}; CREATE TABLE {next} (LIKE {live} INCLUDING ALL)"
            ).format(next=sql.Identifier(f"{table}_next"), live=sql.Identifier(table))
        )

    @staticmethod
    def _copy(conn: psycopg.Connection, table: str, columns: tuple[str, ...], rows: list) -> None:
        """Copy rows into ``<table>_next`` with ``COPY``.

        :param conn: Connection, inside the load transaction.
        :param table: Name of the live table.
        :param columns: Columns to fill, named like the row dataclass's fields.
        :param rows: Dataclass rows whose fields include ``columns``.
        """
        statement = sql.SQL("COPY {next} ({columns}) FROM STDIN").format(
            next=sql.Identifier(f"{table}_next"),
            columns=sql.SQL(", ").join(map(sql.Identifier, columns)),
        )
        with conn.cursor().copy(statement) as copy:
            for row in rows:
                copy.write_row(tuple(getattr(row, column) for column in columns))

    @classmethod
    def _swap(cls, conn: psycopg.Connection, table: str) -> None:
        """Replace the live table with ``<table>_next``, keeping its index names.

        Postgres names the indexes ``LIKE`` copies after the new table, so after the
        swap each one is renamed to the name of the live index it replaces.

        :param conn: Connection, inside the load transaction.
        :param table: Name of the live table.
        """
        live_names = cls._index_names(conn, table)
        next_names = cls._index_names(conn, f"{table}_next")
        conn.execute(
            sql.SQL("DROP TABLE {live}; ALTER TABLE {next} RENAME TO {live}").format(
                live=sql.Identifier(table), next=sql.Identifier(f"{table}_next")
            )
        )
        for shape, name in next_names.items():
            if shape in live_names and live_names[shape] != name:
                conn.execute(
                    sql.SQL("ALTER INDEX {old} RENAME TO {new}").format(
                        old=sql.Identifier(name), new=sql.Identifier(live_names[shape])
                    )
                )

    @staticmethod
    def _index_names(conn: psycopg.Connection, table: str) -> dict[str, str]:
        """Map each index on a table, by what it indexes, to its name.

        :param conn: Connection, inside the load transaction.
        :param table: Name of the table, in the current schema.
        :return: Index names keyed by the index's uniqueness and ``USING ...`` clause,
            which is the same for matching indexes on the live and ``_next`` tables.
        """
        rows = conn.execute(
            "SELECT indexname, indexdef FROM pg_indexes"
            " WHERE schemaname = current_schema() AND tablename = %s",
            (table,),
        ).fetchall()
        return {
            f"{definition.startswith('CREATE UNIQUE')} {definition.split(' USING ', 1)[1]}": name
            for name, definition in rows
        }
