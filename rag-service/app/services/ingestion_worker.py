
import asyncio
import logging
import secrets
import sys
from typing import Any

if sys.platform == "win32":
    asyncio.set_event_loop_policy(
        asyncio.WindowsSelectorEventLoopPolicy()
    )

from psycopg.types.json import Jsonb

from app.core.config import settings
from app.db.platform import get_enabled_rag_tenants
from app.db.tenant import (
    get_tenant_connection,
    close_tenant_pools,
)
from app.services.document_extractor import extract_document
from app.services.text_chunker import split_text
from app.services.embedding import generate_embeddings
from app.services.storage import (
    read_storage_file,
    save_extracted_text,
    delete_document,
)


# ---------------------------------------------------------
# LOGGING
# ---------------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

logger = logging.getLogger("nexora.rag.worker")


# ---------------------------------------------------------
# ID GENERATOR
# ---------------------------------------------------------

def generate_id() -> str:
    return "c" + "".join(
        secrets.choice(
            "abcdefghijklmnopqrstuvwxyz0123456789"
        )
        for _ in range(24)
    )



async def ensure_job_active(
    database_name: str,
    job_id: str,
    version_id: str,
    document_id: str
) -> None:
    """Check that the document and ingestion job are still active."""

    async with get_tenant_connection(database_name) as connection:
        async with connection.cursor() as cursor:
            await cursor.execute(
                """
                SELECT 1
                FROM "RAGIngestionJob" AS j
                INNER JOIN "RAGDocumentVersion" AS v
                    ON v."id" = j."versionId"
                INNER JOIN "RAGDocument" AS d
                    ON d."id" = v."documentId"
                WHERE
                    j."id" = %s
                    AND j."versionId" = %s
                    AND d."id" = %s
                    AND j."status" = 'RUNNING'
                    AND d."status" <> 'ARCHIVED'
                """,
                (job_id, version_id, document_id)
            )

            if not await cursor.fetchone():
                raise RuntimeError(
                    "Ingestion cancelled: document or active job no longer exists"
                )



# ---------------------------------------------------------
# VECTOR CONVERSION
# ---------------------------------------------------------

def vector_to_sql(vector: list[float]) -> str:
    """
    Convert embedding values into pgvector format.
    The returned string is passed as a SQL parameter.
    """

    return "[" + ",".join(
        format(value, ".10g")
        for value in vector
    ) + "]"


# ---------------------------------------------------------
# RECOVER EXHAUSTED JOBS
# ---------------------------------------------------------

async def recover_exhausted_jobs(
    database_name: str
) -> None:
    """
    Mark stale RUNNING jobs as FAILED when their retry
    limit has already been exhausted.
    """

    async with get_tenant_connection(database_name) as connection:

        async with connection.transaction():

            async with connection.cursor() as cursor:

                await cursor.execute(
                    """
                    UPDATE "RAGIngestionJob"
                    SET
                        "status" = 'FAILED',
                        "completedAt" = NOW(),
                        "errorMessage" = COALESCE(
                            "errorMessage",
                            'Worker stopped and retry limit was exhausted'
                        ),
                        "updatedAt" = NOW()
                    WHERE
                        "status" = 'RUNNING'
                        AND "startedAt" < (
                            NOW() - (%s * INTERVAL '1 minute')
                        )
                        AND "attempt" >= "maxAttempts"
                    RETURNING "versionId"
                    """,
                    (settings.WORKER_STALE_JOB_MINUTES,)
                )

                rows = await cursor.fetchall()

                version_ids = [row[0] for row in rows]

                if not version_ids:
                    return

                await cursor.execute(
                    """
                    UPDATE "RAGDocumentVersion"
                    SET
                        "status" = 'FAILED',
                        "errorMessage" =
                            'Ingestion worker stopped after retry limit',
                        "updatedAt" = NOW()
                    WHERE "id" = ANY(%s)
                    """,
                    (version_ids,)
                )

                await cursor.execute(
                    """
                    UPDATE "RAGDocument"
                    SET
                        "status" = 'FAILED',
                        "updatedAt" = NOW()
                    WHERE
                        "id" IN (
                            SELECT "documentId"
                            FROM "RAGDocumentVersion"
                            WHERE "id" = ANY(%s)
                        )
                        AND "status" <> 'ARCHIVED'
                    """,
                    (version_ids,)
                )

                logger.warning(
                    "Marked %s exhausted stale jobs as FAILED",
                    len(version_ids)
                )


# ---------------------------------------------------------
# CLAIM NEXT JOB
# ---------------------------------------------------------


async def claim_next_job(
    tenant_id: str,
    database_name: str
) -> dict[str, Any] | None:

    async with get_tenant_connection(database_name) as connection:

        async with connection.transaction():

            async with connection.cursor() as cursor:

                await cursor.execute(
                    """
                    SELECT
                        j."id",
                        j."versionId",
                        j."maxAttempts",
                        v."storageKey",
                        v."originalFileName",
                        v."mimeType",
                        d."id"
                    FROM "RAGIngestionJob" AS j
                    INNER JOIN "RAGDocumentVersion" AS v
                        ON v."id" = j."versionId"
                    INNER JOIN "RAGDocument" AS d
                        ON d."id" = v."documentId"
                    WHERE
                        (
                            j."status" = 'QUEUED'
                            OR (
                                j."status" = 'RUNNING'
                                AND j."startedAt" < (
                                    NOW() - (%s * INTERVAL '1 minute')
                                )
                            )
                        )
                        AND j."attempt" < j."maxAttempts"
                        AND d."status" <> 'ARCHIVED'
                    ORDER BY j."createdAt" ASC
                    LIMIT 1
                    FOR UPDATE OF j SKIP LOCKED
                    """,
                    (settings.WORKER_STALE_JOB_MINUTES,)
                )

                row = await cursor.fetchone()

                if not row:
                    return None

                (
                    job_id,
                    version_id,
                    max_attempts,
                    storage_key,
                    filename,
                    mime_type,
                    document_id
                ) = row

                await cursor.execute(
                    """
                    UPDATE "RAGIngestionJob"
                    SET
                        "status" = 'RUNNING',
                        "attempt" = "attempt" + 1,
                        "startedAt" = NOW(),
                        "completedAt" = NULL,
                        "errorMessage" = NULL,
                        "updatedAt" = NOW()
                    WHERE "id" = %s
                    RETURNING "attempt"
                    """,
                    (job_id,)
                )

                attempt_row = await cursor.fetchone()
                attempt = attempt_row[0]

                await cursor.execute(
                    """
                    UPDATE "RAGDocumentVersion"
                    SET
                        "status" = 'EXTRACTING',
                        "errorMessage" = NULL,
                        "updatedAt" = NOW()
                    WHERE "id" = %s
                    """,
                    (version_id,)
                )

                await cursor.execute(
                    """
                    UPDATE "RAGDocument"
                    SET
                        "status" = 'PROCESSING',
                        "updatedAt" = NOW()
                    WHERE
                        "id" = %s
                        AND "status" <> 'ARCHIVED'
                    """,
                    (document_id,)
                )

                logger.info(
                    "Claimed job %s, attempt %s/%s",
                    job_id,
                    attempt,
                    max_attempts
                )

                return {
                    "tenantId": tenant_id,
                    "databaseName": database_name,
                    "jobId": job_id,
                    "versionId": version_id,
                    "documentId": document_id,
                    "attempt": attempt,
                    "maxAttempts": max_attempts,
                    "storageKey": storage_key,
                    "filename": filename,
                    "mimeType": mime_type
                }


# ---------------------------------------------------------
# UPDATE VERSION PROCESSING STAGE
# ---------------------------------------------------------

async def update_version_status(
    database_name: str,
    version_id: str,
    status: str
) -> None:
    """
    Update the current ingestion stage.
    """

    allowed_statuses = {
        "EXTRACTING",
        "CHUNKING",
        "EMBEDDING"
    }

    if status not in allowed_statuses:
        raise ValueError("Invalid ingestion stage")

    async with get_tenant_connection(database_name) as connection:

        async with connection.transaction():

            async with connection.cursor() as cursor:

                await cursor.execute(
                    """
                    UPDATE "RAGDocumentVersion"
                    SET
                        "status" = %s,
                        "updatedAt" = NOW()
                    WHERE "id" = %s
                    """,
                    (status, version_id)
                )


# ---------------------------------------------------------
# HANDLE FAILED JOB
# ---------------------------------------------------------

async def mark_job_failed(
    job: dict,
    error: Exception
) -> None:
    """
    Retry the job if attempts remain.

    When attempts are exhausted, mark the job,
    version and document as FAILED.
    """

    database_name = job["databaseName"]
    version_id = job["versionId"]
    job_id = job["jobId"]

    error_message = (
        f"{type(error).__name__}: {str(error)}"
    )[:5000]

    terminal_failure = (
        job["attempt"] >= job["maxAttempts"]
    )

    next_job_status = (
        "FAILED" if terminal_failure else "QUEUED"
    )

    next_version_status = (
        "FAILED" if terminal_failure else "PENDING"
    )

    next_document_status = (
        "FAILED" if terminal_failure else "UPLOADED"
    )

    async with get_tenant_connection(database_name) as connection:

        async with connection.transaction():

            async with connection.cursor() as cursor:

                # Update ingestion job.
                await cursor.execute(
                    """
                    UPDATE "RAGIngestionJob"
                    SET
                        "status" = %s,
                        "completedAt" = CASE
                            WHEN %s THEN NOW()
                            ELSE NULL
                        END,
                        "errorMessage" = %s,
                        "updatedAt" = NOW()
                    WHERE "id" = %s
                    """,
                    (
                        next_job_status,
                        terminal_failure,
                        error_message,
                        job_id
                    )
                )

                # Update document version.
                await cursor.execute(
                    """
                    UPDATE "RAGDocumentVersion"
                    SET
                        "status" = %s,
                        "errorMessage" = %s,
                        "updatedAt" = NOW()
                    WHERE "id" = %s
                    """,
                    (
                        next_version_status,
                        error_message,
                        version_id
                    )
                )

                # Update document without changing ARCHIVED.
                await cursor.execute(
                    """
                    UPDATE "RAGDocument"
                    SET
                        "status" = %s,
                        "updatedAt" = NOW()
                    WHERE
                        "id" = (
                            SELECT "documentId"
                            FROM "RAGDocumentVersion"
                            WHERE "id" = %s
                        )
                        AND "status" <> 'ARCHIVED'
                    """,
                    (
                        next_document_status,
                        version_id
                    )
                )

    if terminal_failure:

        logger.error(
            "Job %s permanently failed after %s attempts: %s",
            job_id,
            job["attempt"],
            error_message
        )

    else:

        logger.warning(
            "Job %s will be retried. Attempt %s/%s. Error: %s",
            job_id,
            job["attempt"],
            job["maxAttempts"],
            error_message
        )


# ---------------------------------------------------------
# SAVE CHUNKS AND EMBEDDINGS
# ---------------------------------------------------------


async def save_chunks_and_complete(
    job: dict,
    chunks: list[dict],
    embeddings: list[list[float]],
    extracted_text_key: str,
    extraction_metadata: dict
) -> None:

    database_name = job["databaseName"]
    version_id = job["versionId"]
    job_id = job["jobId"]
    document_id = job["documentId"]

    if not chunks:
        raise RuntimeError("No chunks were generated")

    if len(chunks) != len(embeddings):
        raise RuntimeError(
            "Chunk and embedding counts do not match"
        )

    dimensions = len(embeddings[0])

    if dimensions <= 0:
        raise RuntimeError("Invalid embedding dimensions")

    if any(len(vector) != dimensions for vector in embeddings):
        raise RuntimeError("Embedding dimensions are inconsistent")

    async with get_tenant_connection(database_name) as connection:

        async with connection.transaction():

            async with connection.cursor() as cursor:

                # Verify and lock the active job and document
                # before writing any chunks or embeddings.
                await cursor.execute(
                    """
                    SELECT j."id"
                    FROM "RAGIngestionJob" AS j
                    INNER JOIN "RAGDocumentVersion" AS v
                        ON v."id" = j."versionId"
                    INNER JOIN "RAGDocument" AS d
                        ON d."id" = v."documentId"
                    WHERE
                        j."id" = %s
                        AND j."versionId" = %s
                        AND d."id" = %s
                        AND j."status" = 'RUNNING'
                        AND d."status" <> 'ARCHIVED'
                    FOR UPDATE OF j, d
                    """,
                    (job_id, version_id, document_id)
                )

                if not await cursor.fetchone():
                    raise RuntimeError(
                        "Cannot save ingestion results: "
                        "document or active job no longer exists"
                    )

                # Save chunks and embeddings.
                for index, (chunk, embedding) in enumerate(
                    zip(chunks, embeddings)
                ):

                    chunk_id = generate_id()

                    await cursor.execute(
                        """
                        INSERT INTO "RAGDocumentChunk" (
                            "id",
                            "versionId",
                            "chunkIndex",
                            "content",
                            "tokenCount",
                            "pageNumber",
                            "sectionTitle",
                            "characterStart",
                            "characterEnd",
                            "chunkingProfile",
                            "metadata"
                        )
                        VALUES (
                            %s, %s, %s, %s, %s,
                            %s, %s, %s, %s, %s, %s
                        )
                        """,
                        (
                            chunk_id,
                            version_id,
                            index,
                            chunk["content"],
                            chunk["tokenCount"],
                            None,
                            None,
                            chunk["characterStart"],
                            chunk["characterEnd"],
                            "character-window-v1",
                            Jsonb({
                                "sourceFile": job["filename"]
                            })
                        )
                    )

                    embedding_id = generate_id()

                    await cursor.execute(
                        """
                        INSERT INTO "RAGEmbedding" (
                            "id",
                            "chunkId",
                            "provider",
                            "model",
                            "modelVersion",
                            "dimensions",
                            "embedding"
                        )
                        VALUES (
                            %s, %s, %s, %s, %s, %s, %s::vector
                        )
                        """,
                        (
                            embedding_id,
                            chunk_id,
                            "ollama",
                            settings.OLLAMA_EMBEDDING_MODEL,
                            settings.OLLAMA_EMBEDDING_MODEL_VERSION,
                            dimensions,
                            vector_to_sql(embedding)
                        )
                    )

                # Mark version READY.
                await cursor.execute(
                    """
                    UPDATE "RAGDocumentVersion"
                    SET
                        "status" = 'READY',
                        "extractedTextStorageKey" = %s,
                        "pageCount" = %s,
                        "extractionMetadata" = %s,
                        "errorMessage" = NULL,
                        "updatedAt" = NOW()
                    WHERE "id" = %s
                    """,
                    (
                        extracted_text_key,
                        extraction_metadata["pageCount"],
                        Jsonb(extraction_metadata),
                        version_id
                    )
                )

                # Mark document READY.
                await cursor.execute(
                    """
                    UPDATE "RAGDocument"
                    SET
                        "status" = 'READY',
                        "updatedAt" = NOW()
                    WHERE
                        "id" = %s
                        AND "status" <> 'ARCHIVED'
                    """,
                    (document_id,)
                )

                # Mark job SUCCEEDED.
                await cursor.execute(
                    """
                    UPDATE "RAGIngestionJob"
                    SET
                        "status" = 'SUCCEEDED',
                        "completedAt" = NOW(),
                        "errorMessage" = NULL,
                        "updatedAt" = NOW()
                    WHERE "id" = %s
                    """,
                    (job_id,)
                )

    logger.info(
        "Saved %s chunks and embeddings for job %s",
        len(chunks),
        job_id
    )


# ---------------------------------------------------------
# PROCESS ONE DOCUMENT
# ---------------------------------------------------------


async def _process_job_locked(job: dict) -> None:

    extracted_text_key = None

    logger.info(
        "Starting job %s for tenant %s",
        job["jobId"],
        job["tenantId"]
    )

    try:

        # 1. Read original document.
        original_content = await read_storage_file(
            job["storageKey"]
        )

        if not original_content:
            raise RuntimeError("Original document is empty")

        await ensure_job_active(
            job["databaseName"],
            job["jobId"],
            job["versionId"],
            job["documentId"]
        )

        # 2. Extract document text.
        extraction = await asyncio.to_thread(
            extract_document,
            job["filename"],
            original_content
        )

        extracted_text = extraction["text"]

        if not extracted_text.strip():
            raise RuntimeError(
                "Document contains no readable text"
            )

        logger.info(
            "Extracted %s characters from %s",
            len(extracted_text),
            job["filename"]
        )

        await ensure_job_active(
            job["databaseName"],
            job["jobId"],
            job["versionId"],
            job["documentId"]
        )

        # 3. Save extracted text.
        extracted_text_key = await save_extracted_text(
            job["tenantId"],
            job["documentId"],
            extracted_text
        )

        # 4. Split text into chunks.
        await update_version_status(
            job["databaseName"],
            job["versionId"],
            "CHUNKING"
        )

        chunks = split_text(extracted_text)

        if not chunks:
            raise RuntimeError(
                "Document did not produce any text chunks"
            )

        logger.info(
            "Generated %s chunks for job %s",
            len(chunks),
            job["jobId"]
        )

        await ensure_job_active(
            job["databaseName"],
            job["jobId"],
            job["versionId"],
            job["documentId"]
        )

        # 5. Generate embeddings.
        await update_version_status(
            job["databaseName"],
            job["versionId"],
            "EMBEDDING"
        )

        embeddings = await generate_embeddings(
            [chunk["content"] for chunk in chunks]
        )

        if not embeddings:
            raise RuntimeError(
                "Ollama did not generate embeddings"
            )

        logger.info(
            "Generated %s embeddings with %s dimensions",
            len(embeddings),
            len(embeddings[0])
        )

        await ensure_job_active(
            job["databaseName"],
            job["jobId"],
            job["versionId"],
            job["documentId"]
        )

        # 6. Build extraction metadata.
        metadata = {
            "extractor": extraction["extractor"],
            "characterCount": extraction["characterCount"],
            "chunkCount": len(chunks),
            "embeddingProvider": "ollama",
            "embeddingModel": settings.OLLAMA_EMBEDDING_MODEL,
            "embeddingDimensions": len(embeddings[0]),
            "pageCount": extraction["pageCount"]
        }

        # 7. Save chunks and embeddings.
        await save_chunks_and_complete(
            job=job,
            chunks=chunks,
            embeddings=embeddings,
            extracted_text_key=extracted_text_key,
            extraction_metadata=metadata
        )

        # Database now owns the extracted text reference.
        extracted_text_key = None

        logger.info(
            "Job %s completed successfully",
            job["jobId"]
        )

    except Exception as error:

        logger.exception(
            "Error while processing job %s",
            job["jobId"]
        )

        # Remove extracted text if ingestion did not complete.
        if extracted_text_key:

            try:
                await delete_document(extracted_text_key)

            except Exception:
                logger.exception(
                    "Could not delete extracted text for job %s",
                    job["jobId"]
                )

        try:
            await mark_job_failed(job, error)

        except Exception:
            logger.exception(
                "Could not update failure status for job %s",
                job["jobId"]
            )



async def process_job(job: dict) -> None:

    database_name = job["databaseName"]
    document_id = job["documentId"]

    async with get_tenant_connection(database_name) as connection:

        lock_acquired = False

        try:

            async with connection.cursor() as cursor:

                # Acquire a session-level lock for this document.
                await cursor.execute(
                    """
                    SELECT pg_advisory_lock(
                        hashtextextended(%s, 0)
                    )
                    """,
                    (document_id,)
                )

                lock_acquired = True

            # Finish the implicit transaction while retaining
            # the session-level advisory lock.
            await connection.commit()

            # Verify the job after acquiring the lock.
            async with connection.cursor() as cursor:

                await cursor.execute(
                    """
                    SELECT 1
                    FROM "RAGIngestionJob" AS j
                    INNER JOIN "RAGDocumentVersion" AS v
                        ON v."id" = j."versionId"
                    INNER JOIN "RAGDocument" AS d
                        ON d."id" = v."documentId"
                    WHERE
                        j."id" = %s
                        AND j."versionId" = %s
                        AND d."id" = %s
                        AND j."status" = 'RUNNING'
                        AND d."status" <> 'ARCHIVED'
                    """,
                    (
                        job["jobId"],
                        job["versionId"],
                        document_id
                    )
                )

                row = await cursor.fetchone()

            await connection.commit()

            if not row:

                logger.info(
                    "Skipping job %s: document or active job "
                    "no longer exists",
                    job["jobId"]
                )
                return

            logger.info(
                "Acquired processing lock for document %s",
                document_id
            )

            await _process_job_locked(job)

        finally:

            if lock_acquired:

                try:

                    async with connection.cursor() as cursor:

                        await cursor.execute(
                            """
                            SELECT pg_advisory_unlock(
                                hashtextextended(%s, 0)
                            )
                            """,
                            (document_id,)
                        )

                    await connection.commit()

                    logger.info(
                        "Released processing lock for document %s",
                        document_id
                    )

                except Exception:

                    logger.exception(
                        "Could not release advisory lock "
                        "for document %s",
                        document_id
                    )


# ---------------------------------------------------------
# PROCESS ONE TENANT
# ---------------------------------------------------------

async def process_tenant(
    tenant_id: str,
    database_name: str
) -> int:
    """
    Process a limited batch of jobs for one tenant.
    """

    processed = 0

    try:

        # First recover stale jobs that exhausted retries.
        await recover_exhausted_jobs(database_name)

        # Process available jobs.
        for _ in range(settings.WORKER_BATCH_SIZE):

            job = await claim_next_job(
                tenant_id,
                database_name
            )

            if job is None:
                break

            await process_job(job)

            processed += 1

    except Exception:

        logger.exception(
            "Worker error for tenant database %s",
            database_name
        )

    return processed


# ---------------------------------------------------------
# MAIN WORKER LOOP
# ---------------------------------------------------------

async def run_worker() -> None:
    """
    Continuously discover enabled tenants and process jobs.
    """

    logger.info(
        "NEXORA RAG ingestion worker started"
    )

    try:

        while True:

            try:

                tenants = await get_enabled_rag_tenants()

                total_processed = 0

                for tenant in tenants:

                    tenant_id = tenant["tenantId"]
                    database_name = tenant["databaseName"]

                    logger.debug(
                        "Checking tenant database %s",
                        database_name
                    )

                    count = await process_tenant(
                        tenant_id,
                        database_name
                    )

                    total_processed += count

                if total_processed:

                    logger.info(
                        "Worker processed %s jobs this cycle",
                        total_processed
                    )

            except Exception:

                logger.exception(
                    "Worker polling cycle failed"
                )

            await asyncio.sleep(
                settings.WORKER_POLL_INTERVAL_SECONDS
            )

    finally:

        await close_tenant_pools()

        logger.info(
            "NEXORA RAG ingestion worker stopped"
        )


# ---------------------------------------------------------
# APPLICATION ENTRY POINT
# ---------------------------------------------------------

if __name__ == "__main__":

    try:

        asyncio.run(run_worker())

    except KeyboardInterrupt:

        logger.info(
            "NEXORA RAG worker interrupted by user"
        )
