
import logging
import time
from math import isfinite

from app.core.config import settings
from app.db.tenant import get_tenant_connection
from app.services.embedding import generate_embeddings


logger = logging.getLogger(__name__)


EMBEDDING_DIMENSIONS = 768
DEFAULT_TOP_K = 5
MAX_TOP_K = 20

EMBEDDING_PROVIDER = "ollama"


def _vector_to_sql(vector: list[float]) -> str:
    """
    Convert a Python embedding into pgvector text format.
    """

    if len(vector) != EMBEDDING_DIMENSIONS:
        raise ValueError(
            f"Expected {EMBEDDING_DIMENSIONS} dimensions, "
            f"received {len(vector)}"
        )

    if not all(isfinite(value) for value in vector):
        raise ValueError(
            "Embedding contains invalid numeric values"
        )

    return "[" + ",".join(
        format(value, ".9g") for value in vector
    ) + "]"


async def retrieve_chunks(
    query: str,
    context: dict,
    top_k: int = DEFAULT_TOP_K
) -> list[dict]:
    """
    Retrieve relevant document chunks for an authenticated
    tenant user.

    TENANT documents:
        Accessible to all users in that tenant.

    RESTRICTED documents:
        Require an explicit USER/READ access policy.

    ROLE and DEPARTMENT policies are not implemented yet.
    """

    total_start = time.perf_counter()

    # Validate query.
    if not isinstance(query, str) or not query.strip():
        raise ValueError(
            "Search query cannot be empty"
        )

    query = query.strip()

    if len(query) > 2000:
        raise ValueError(
            "Search query cannot exceed 2000 characters"
        )

    # Validate authenticated context.
    if not isinstance(context, dict):
        raise ValueError(
            "Invalid tenant context"
        )

    user_id = context.get("userId")
    database_name = context.get("databaseName")

    if not user_id or not database_name:
        raise ValueError(
            "Missing authenticated tenant context"
        )

    # Validate result limit.
    if not isinstance(top_k, int) or isinstance(top_k, bool):
        raise ValueError(
            "top_k must be an integer"
        )

    if top_k < 1 or top_k > MAX_TOP_K:
        raise ValueError(
            f"top_k must be between 1 and {MAX_TOP_K}"
        )

    # Generate query embedding.
    embedding_start = time.perf_counter()

    embeddings = await generate_embeddings([query])

    embedding_time = time.perf_counter() - embedding_start

    if len(embeddings) != 1:
        raise RuntimeError(
            "Failed to generate query embedding"
        )

    query_vector = embeddings[0]

    if len(query_vector) != EMBEDDING_DIMENSIONS:
        raise RuntimeError(
            "Query embedding dimension mismatch"
        )

    vector_string = _vector_to_sql(query_vector)

    sql = """
        SELECT
            d."id" AS "documentId",
            d."title" AS "documentTitle",
            d."originalFileName" AS "originalFileName",

            v."id" AS "versionId",
            v."versionNumber" AS "versionNumber",

            c."id" AS "chunkId",
            c."chunkIndex" AS "chunkIndex",
            c."content" AS "content",
            c."pageNumber" AS "pageNumber",
            c."sectionTitle" AS "sectionTitle",

            (
                1 - (
                    e."embedding"::vector(768)
                    <=> (%s)::vector(768)
                )
            ) AS "similarity"

        FROM "RAGEmbedding" e

        INNER JOIN "RAGDocumentChunk" c
            ON c."id" = e."chunkId"

        INNER JOIN "RAGDocumentVersion" v
            ON v."id" = c."versionId"

        INNER JOIN "RAGDocument" d
            ON d."id" = v."documentId"

        WHERE
            d."status" = 'READY'
            AND v."status" = 'READY'
            AND d."archivedAt" IS NULL

            AND e."provider" = %s
            AND e."model" = %s
            AND e."modelVersion" = %s
            AND e."dimensions" = %s
            AND e."embedding" IS NOT NULL

            AND (
                d."visibility" = 'TENANT'

                OR (
                    d."visibility" = 'RESTRICTED'

                    AND EXISTS (
                        SELECT 1
                        FROM "RAGAccessPolicy" p

                        WHERE
                            p."documentId" = d."id"
                            AND p."principalType" = 'USER'
                            AND p."principalId" = %s
                            AND p."permission" = 'READ'
                    )
                )
            )

        ORDER BY
            e."embedding"::vector(768)
            <=> (%s)::vector(768)

        LIMIT %s
    """

    parameters = (
        vector_string,
        EMBEDDING_PROVIDER,
        settings.OLLAMA_EMBEDDING_MODEL,
        settings.OLLAMA_EMBEDDING_MODEL_VERSION,
        EMBEDDING_DIMENSIONS,
        user_id,
        vector_string,
        top_k
    )

    # Execute tenant database query.
    database_start = time.perf_counter()

    async with get_tenant_connection(
        database_name
    ) as connection:

        async with connection.cursor() as cursor:

            await cursor.execute(
                sql,
                parameters
            )

            rows = await cursor.fetchall()

    database_time = time.perf_counter() - database_start

    # Format retrieval results.
    results = []

    for row in rows:

        similarity = float(row[10])

        results.append({
            "documentId": row[0],
            "documentTitle": row[1],
            "originalFileName": row[2],
            "versionId": row[3],
            "versionNumber": row[4],
            "chunkId": row[5],
            "chunkIndex": row[6],
            "content": row[7],
            "pageNumber": row[8],
            "sectionTitle": row[9],
            "similarity": similarity
        })

    total_time = time.perf_counter() - total_start

    # Retrieval performance log.
    logger.info(
        "========== NEXORA RETRIEVAL PERFORMANCE ==========\n"
        "Embedding time: %.2f seconds\n"
        "Database time: %.2f seconds\n"
        "Total retrieval time: %.2f seconds\n"
        "Retrieved chunks: %s\n"
        "Requested top_k: %s",
        embedding_time,
        database_time,
        total_time,
        len(results),
        top_k
    )

    # Retrieved chunk details.
    for result in results:

        logger.info(
            "Retrieved document: %s | "
            "Section: %s | "
            "Page: %s | "
            "Similarity: %.4f | "
            "Content length: %s",
            result["documentTitle"],
            result["sectionTitle"],
            result["pageNumber"],
            result["similarity"],
            len(result["content"] or "")
        )

    return results
