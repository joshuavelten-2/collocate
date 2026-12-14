# Plain SQL via JdbcClient, not JPA, in the collocation service

The collocation service reads Postgres with Spring's `JdbcClient` and hand-written SQL, not Spring Data JPA. The data is read-only and the queries are ranking-shaped ("top candidates for this noun sharing the particle or verb, ordered by logDice"), which is clear in SQL and awkward in JPA; JPA's strengths (change tracking, object graphs, writes) don't apply. JPA remains the expected choice for a future user service, which does create and update entities.
