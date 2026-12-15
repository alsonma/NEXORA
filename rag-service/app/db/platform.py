
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from psycopg import AsyncConnection

from app.core.config import settings


def normalize_database_url(database_url: str) -> str:
    """
    Remove Prisma's schema query parameter because it is not
    a PostgreSQL libpq connection parameter.
    """

    parsed = urlsplit(database_url)

    if parsed.scheme not in ("postgresql", "postgres"):
        return database_url

    query_items = [
        (key, value)
        for key, value in parse_qsl(
            parsed.query,
            keep_blank_values=True
        )
        if key.lower() != "schema"
    ]

    return urlunsplit((
        parsed.scheme,
        parsed.netloc,
        parsed.path,
        urlencode(query_items),
        parsed.fragment
    ))


async def get_enabled_rag_tenants() -> list[dict]:
    """
    Discover active tenants with the RAG module enabled.
    Tenant database names come only from the trusted platform DB.
    """

    database_url = normalize_database_url(
        settings.PLATFORM_DATABASE_URL
    )

    async with await AsyncConnection.connect(
        conninfo=database_url,
        connect_timeout=10
    ) as connection:

        async with connection.cursor() as cursor:

            await cursor.execute(
                """
                SELECT
                    t."id",
                    t."databaseName"
                FROM "Tenant" AS t
                INNER JOIN "TenantModule" AS tm
                    ON tm."tenantId" = t."id"
                INNER JOIN "Module" AS m
                    ON m."id" = tm."moduleId"
                WHERE
                    t."status" = 'active'
                    AND tm."isEnabled" = TRUE
                    AND m."code" = 'RAG'
                    AND m."status" = 'ACTIVE'
                ORDER BY t."createdAt" ASC
                """
            )

            rows = await cursor.fetchall()

    return [
        {
            "tenantId": row[0],
            "databaseName": row[1]
        }
        for row in rows
    ]
