
import asyncio
import re
from contextlib import asynccontextmanager
from typing import AsyncIterator

from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool

from app.core.config import settings


DATABASE_NAME_PATTERN = re.compile(
    r"^[a-zA-Z_][a-zA-Z0-9_]*$"
)

tenant_pools: dict[str, AsyncConnectionPool] = {}

# Prevent multiple concurrent pool creations for one tenant.
tenant_pool_lock = asyncio.Lock()


def build_tenant_database_url(database_name: str) -> str:
    if not isinstance(database_name, str):
        raise ValueError("Invalid tenant database name")

    if not DATABASE_NAME_PATTERN.fullmatch(database_name):
        raise ValueError("Invalid tenant database name")

    template = settings.TENANT_DATABASE_URL_TEMPLATE

    if "{databaseName}" not in template:
        raise RuntimeError(
            "TENANT_DATABASE_URL_TEMPLATE must contain {databaseName}"
        )

    return template.replace("{databaseName}", database_name)


async def get_tenant_pool(
    database_name: str
) -> AsyncConnectionPool:

    async with tenant_pool_lock:

        existing_pool = tenant_pools.get(database_name)

        if existing_pool is not None:
            return existing_pool

        database_url = build_tenant_database_url(database_name)

        pool = AsyncConnectionPool(
            conninfo=database_url,
            min_size=settings.DB_POOL_MIN_SIZE,
            max_size=settings.DB_POOL_MAX_SIZE,
            open=False,
            kwargs={
                "autocommit": False,
                "connect_timeout": 10
            }
        )

        try:
            await pool.open()
            await pool.wait(timeout=15)

            async with pool.connection() as connection:
                async with connection.cursor() as cursor:

                    await cursor.execute(
                        "SELECT current_database()"
                    )

                    result = await cursor.fetchone()

                    connected_database = (
                        result[0] if result else None
                    )

                    if connected_database != database_name:
                        raise RuntimeError(
                            "Connected to an unexpected tenant database"
                        )

            tenant_pools[database_name] = pool

            print(
                f"[RAG DB] Connected to tenant: {database_name}"
            )

            return pool

        except Exception:
            await pool.close()
            raise


@asynccontextmanager
async def get_tenant_connection(
    database_name: str
) -> AsyncIterator[AsyncConnection]:

    pool = await get_tenant_pool(database_name)

    async with pool.connection() as connection:
        yield connection


async def close_tenant_pools() -> None:

    async with tenant_pool_lock:

        pools = list(tenant_pools.values())
        tenant_pools.clear()

        for pool in pools:
            await pool.close()

    print("[RAG DB] All tenant pools closed.")
