
import secrets
from pathlib import Path
from zipfile import BadZipFile, ZipFile
from io import BytesIO

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
)
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.security import get_tenant_context
from app.db.tenant import get_tenant_connection
from app.services.storage import (
    save_document,
    delete_document,
    delete_document_folder,
)


router = APIRouter()


# ---------------------------------------------------------
# REQUEST MODELS
# ---------------------------------------------------------

class BulkDeleteRequest(BaseModel):
    documentIds: list[str] = Field(
        ...,
        min_length=1,
        max_length=100
    )


# ---------------------------------------------------------
# FILE CONFIGURATION
# ---------------------------------------------------------

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}

ALLOWED_MIME_TYPES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain",
}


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


# ---------------------------------------------------------
# FILE VALIDATION
# ---------------------------------------------------------

def validate_file(filename: str, content: bytes) -> str:

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=415,
            detail="Only PDF, DOCX and TXT files are supported",
        )

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty",
        )

    if extension == ".pdf" and not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file",
        )

    if extension == ".docx":

        try:
            with ZipFile(BytesIO(content)) as archive:

                if "[Content_Types].xml" not in archive.namelist():
                    raise ValueError("Invalid DOCX")

                if "word/document.xml" not in archive.namelist():
                    raise ValueError("Invalid DOCX")

        except (BadZipFile, ValueError):

            raise HTTPException(
                status_code=400,
                detail="Invalid DOCX file",
            )

    if extension == ".txt":

        try:
            content.decode("utf-8")

        except UnicodeDecodeError:

            raise HTTPException(
                status_code=400,
                detail="TXT files must use UTF-8 encoding",
            )

    return ALLOWED_MIME_TYPES[extension]


# =========================================================
# UPLOAD DOCUMENT
# =========================================================

@router.post("/documents/upload", status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    description: str | None = Form(default=None),
    context: dict = Depends(get_tenant_context),
):

    # -----------------------------------------------------
    # 1. VALIDATE FILE NAME
    # -----------------------------------------------------

    original_filename = Path(file.filename or "").name

    if not original_filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required",
        )

    if len(original_filename) > 500:
        raise HTTPException(
            status_code=400,
            detail="Filename is too long",
        )

    # -----------------------------------------------------
    # 2. VALIDATE TITLE
    # -----------------------------------------------------

    if title is not None:

        title = title.strip()

        if not title or len(title) > 255:
            raise HTTPException(
                status_code=400,
                detail="Title must contain 1 to 255 characters",
            )

    else:

        title = (
            Path(original_filename).stem[:255]
            or "Untitled document"
        )

    # -----------------------------------------------------
    # 3. VALIDATE DESCRIPTION
    # -----------------------------------------------------

    if description is not None and len(description) > 10000:

        raise HTTPException(
            status_code=400,
            detail="Description is too long",
        )

    # -----------------------------------------------------
    # 4. READ AND VALIDATE FILE
    # -----------------------------------------------------

    max_size = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    try:
        content = await file.read(max_size + 1)

        if len(content) > max_size:
            raise HTTPException(
                status_code=413,
                detail=(
                    f"Maximum upload size is "
                    f"{settings.MAX_UPLOAD_SIZE_MB} MB"
                ),
            )

        mime_type = validate_file(
            original_filename,
            content,
        )

        # -------------------------------------------------
        # 5. GENERATE IDENTIFIERS
        # -------------------------------------------------

        document_id = generate_id()
        version_id = generate_id()
        job_id = generate_id()

        tenant_id = context["tenantId"]
        user_id = context["userId"]
        database_name = context["databaseName"]

        storage_key = None

        try:

            # ---------------------------------------------
            # 6. SAVE ORIGINAL FILE
            # ---------------------------------------------

            storage_key = await save_document(
                tenant_id=tenant_id,
                document_id=document_id,
                filename=original_filename,
                content=content,
            )

            # ---------------------------------------------
            # 7. SAVE DATABASE RECORDS
            # ---------------------------------------------

            async with get_tenant_connection(database_name) as connection:

                async with connection.transaction():

                    async with connection.cursor() as cursor:

                        # DOCUMENT

                        await cursor.execute(
                            """
                            INSERT INTO "RAGDocument" (
                                "id",
                                "title",
                                "description",
                                "sourceType",
                                "originalFileName",
                                "mimeType",
                                "fileSizeBytes",
                                "storageKey",
                                "visibility",
                                "status",
                                "uploadedByUserId",
                                "createdAt",
                                "updatedAt"
                            )
                            VALUES (
                                %s, %s, %s, 'FILE',
                                %s, %s, %s, %s,
                                'RESTRICTED', 'UPLOADED',
                                %s, NOW(), NOW()
                            )
                            """,
                            (
                                document_id,
                                title,
                                description,
                                original_filename,
                                mime_type,
                                len(content),
                                storage_key,
                                user_id,
                            ),
                        )

                        # DOCUMENT VERSION

                        await cursor.execute(
                            """
                            INSERT INTO "RAGDocumentVersion" (
                                "id",
                                "documentId",
                                "versionNumber",
                                "storageKey",
                                "originalFileName",
                                "mimeType",
                                "fileSizeBytes",
                                "status",
                                "createdByUserId",
                                "createdAt",
                                "updatedAt"
                            )
                            VALUES (
                                %s, %s, 1, %s,
                                %s, %s, %s,
                                'PENDING', %s,
                                NOW(), NOW()
                            )
                            """,
                            (
                                version_id,
                                document_id,
                                storage_key,
                                original_filename,
                                mime_type,
                                len(content),
                                user_id,
                            ),
                        )

                        # INGESTION JOB

                        await cursor.execute(
                            """
                            INSERT INTO "RAGIngestionJob" (
                                "id",
                                "versionId",
                                "status",
                                "attempt",
                                "maxAttempts",
                                "requestedByUserId",
                                "createdAt",
                                "updatedAt"
                            )
                            VALUES (
                                %s, %s, 'QUEUED',
                                0, 3, %s,
                                NOW(), NOW()
                            )
                            """,
                            (
                                job_id,
                                version_id,
                                user_id,
                            ),
                        )

                        # UPLOADER PERMISSIONS

                        for permission in ("READ", "MANAGE"):

                            await cursor.execute(
                                """
                                INSERT INTO "RAGAccessPolicy" (
                                    "id",
                                    "documentId",
                                    "principalType",
                                    "principalId",
                                    "permission",
                                    "grantedByUserId",
                                    "createdAt",
                                    "updatedAt"
                                )
                                VALUES (
                                    %s, %s, 'USER',
                                    %s, %s, %s,
                                    NOW(), NOW()
                                )
                                """,
                                (
                                    generate_id(),
                                    document_id,
                                    user_id,
                                    permission,
                                    user_id,
                                ),
                            )

            # ---------------------------------------------
            # 8. SUCCESS RESPONSE
            # ---------------------------------------------

            return {
                "success": True,
                "message": "Document uploaded successfully",
                "document": {
                    "id": document_id,
                    "versionId": version_id,
                    "jobId": job_id,
                    "title": title,
                    "originalFileName": original_filename,
                    "mimeType": mime_type,
                    "fileSizeBytes": len(content),
                    "status": "UPLOADED",
                    "ingestionStatus": "QUEUED",
                    "canManage": True,
                },
            }

        except HTTPException:

            if storage_key:
                try:
                    await delete_document(storage_key)
                except Exception as cleanup_error:
                    print(
                        "Upload cleanup failed:",
                        type(cleanup_error).__name__,
                        str(cleanup_error),
                    )

            raise

        except Exception as error:

            print(
                "Document upload failed:",
                type(error).__name__,
                str(error),
            )

            if storage_key:

                try:
                    await delete_document(storage_key)

                except Exception as cleanup_error:

                    print(
                        "Document cleanup failed:",
                        type(cleanup_error).__name__,
                    )

            raise HTTPException(
                status_code=500,
                detail="Document upload failed",
            )

    finally:
        await file.close()


# =========================================================
# LIST DOCUMENTS
# =========================================================

@router.get("/documents")
async def list_documents(
    context: dict = Depends(get_tenant_context),
):

    database_name = context["databaseName"]
    user_id = context["userId"]

    try:

        async with get_tenant_connection(database_name) as connection:

            async with connection.cursor() as cursor:

                await cursor.execute(
                    """
                    SELECT
                        d."id",
                        d."title",
                        d."originalFileName",
                        d."mimeType",
                        d."fileSizeBytes",
                        d."status",
                        v."id" AS "versionId",
                        v."status" AS "versionStatus",
                        j."id" AS "jobId",
                        j."status" AS "jobStatus",
                        d."createdAt",

                        EXISTS (
                            SELECT 1
                            FROM "RAGAccessPolicy" AS manage_policy
                            WHERE
                                manage_policy."documentId" = d."id"
                                AND manage_policy."principalType" = 'USER'
                                AND manage_policy."principalId" = %s
                                AND manage_policy."permission" = 'MANAGE'
                        ) AS "canManage"

                    FROM "RAGDocument" AS d

                    LEFT JOIN LATERAL (
                        SELECT
                            rv."id",
                            rv."status"
                        FROM "RAGDocumentVersion" AS rv
                        WHERE rv."documentId" = d."id"
                        ORDER BY rv."versionNumber" DESC
                        LIMIT 1
                    ) AS v ON TRUE

                    LEFT JOIN LATERAL (
                        SELECT
                            ij."id",
                            ij."status"
                        FROM "RAGIngestionJob" AS ij
                        WHERE ij."versionId" = v."id"
                        ORDER BY ij."createdAt" DESC
                        LIMIT 1
                    ) AS j ON TRUE

                    WHERE
                        d."status" <> 'ARCHIVED'
                        AND (
                            d."visibility" = 'TENANT'
                            OR (
                                d."visibility" = 'RESTRICTED'
                                AND EXISTS (
                                    SELECT 1
                                    FROM "RAGAccessPolicy" AS ap
                                    WHERE
                                        ap."documentId" = d."id"
                                        AND ap."principalType" = 'USER'
                                        AND ap."principalId" = %s
                                        AND ap."permission" = 'READ'
                                )
                            )
                        )

                    ORDER BY d."createdAt" DESC
                    """,
                    (user_id, user_id),
                )

                rows = await cursor.fetchall()

        documents = []

        for row in rows:

            (
                document_id,
                title,
                original_file_name,
                mime_type,
                file_size_bytes,
                document_status,
                version_id,
                version_status,
                job_id,
                job_status,
                created_at,
                can_manage,
            ) = row

            documents.append({
                "id": document_id,
                "versionId": version_id,
                "jobId": job_id,
                "title": title,
                "originalFileName": original_file_name,
                "mimeType": mime_type,
                "fileSizeBytes": (
                    int(file_size_bytes)
                    if file_size_bytes is not None
                    else 0
                ),
                "status": document_status,
                "ingestionStatus": (
                    job_status
                    if job_status
                    else version_status
                ),
                "createdAt": (
                    created_at.isoformat()
                    if created_at
                    else None
                ),
                "canManage": bool(can_manage),
            })

        return {
            "success": True,
            "count": len(documents),
            "documents": documents,
        }

    except Exception as error:

        print(
            "Document listing failed:",
            type(error).__name__,
            str(error),
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to load documents",
        )


# =========================================================
# PERMANENT BULK DOCUMENT DELETION
# =========================================================

@router.delete("/documents")
async def delete_documents(
    request: BulkDeleteRequest,
    context: dict = Depends(get_tenant_context),
):

    tenant_id = context["tenantId"]
    user_id = context["userId"]
    database_name = context["databaseName"]

    document_ids = request.documentIds

    # -----------------------------------------------------
    # 1. VALIDATE DOCUMENT IDS
    # -----------------------------------------------------

    if len(document_ids) != len(set(document_ids)):

        raise HTTPException(
            status_code=400,
            detail="Duplicate document IDs are not allowed",
        )

    if any(
        not document_id.startswith("c")
        or len(document_id) != 25
        for document_id in document_ids
    ):

        raise HTTPException(
            status_code=400,
            detail="Invalid document ID",
        )

    # Use consistent lock acquisition order.
    document_ids = sorted(document_ids)

    acquired_locks = []
    deleted_ids = []
    cleanup_failures = []

    # -----------------------------------------------------
    # 2. CONNECT TO TENANT DATABASE
    # -----------------------------------------------------

    try:

        async with get_tenant_connection(database_name) as connection:

            try:

                # =========================================
                # 3. ACQUIRE ADVISORY LOCKS
                # =========================================

                for document_id in document_ids:

                    async with connection.cursor() as cursor:

                        await cursor.execute(
                            """
                            SELECT pg_advisory_lock(
                                hashtextextended(%s, 0)
                            )
                            """,
                            (document_id,)
                        )

                    # Session-level locks survive transaction commits.
                    await connection.commit()

                    acquired_locks.append(document_id)

                # =========================================
                # 4. DATABASE DELETION TRANSACTION
                # =========================================

                async with connection.transaction():

                    async with connection.cursor() as cursor:

                        # ---------------------------------
                        # CHECK INGESTION JOBS
                        # ---------------------------------

                        await cursor.execute(
                            """
                            SELECT
                                j."id",
                                j."status"
                            FROM "RAGIngestionJob" AS j
                            INNER JOIN "RAGDocumentVersion" AS v
                                ON v."id" = j."versionId"
                            WHERE v."documentId" = ANY(%s)
                            ORDER BY j."id"
                            FOR UPDATE OF j
                            """,
                            (document_ids,)
                        )

                        job_rows = await cursor.fetchall()

                        running_jobs = [
                            row[0]
                            for row in job_rows
                            if row[1] == "RUNNING"
                        ]

                        if running_jobs:

                            raise HTTPException(
                                status_code=409,
                                detail=(
                                    "One or more documents are "
                                    "currently being processed. "
                                    "Please try deletion again shortly."
                                ),
                            )

                        # ---------------------------------
                        # VERIFY DOCUMENTS EXIST
                        # ---------------------------------

                        await cursor.execute(
                            """
                            SELECT d."id"
                            FROM "RAGDocument" AS d
                            WHERE d."id" = ANY(%s)
                            ORDER BY d."id"
                            FOR UPDATE OF d
                            """,
                            (document_ids,)
                        )

                        document_rows = await cursor.fetchall()

                        if len(document_rows) != len(document_ids):

                            raise HTTPException(
                                status_code=404,
                                detail=(
                                    "One or more documents were "
                                    "not found or are unavailable."
                                ),
                            )

                        # ---------------------------------
                        # CHECK MANAGE PERMISSIONS
                        # ---------------------------------

                        await cursor.execute(
                            """
                            SELECT d."id"
                            FROM "RAGDocument" AS d
                            WHERE
                                d."id" = ANY(%s)
                                AND EXISTS (
                                    SELECT 1
                                    FROM "RAGAccessPolicy" AS ap
                                    WHERE
                                        ap."documentId" = d."id"
                                        AND ap."principalType" = 'USER'
                                        AND ap."principalId" = %s
                                        AND ap."permission" = 'MANAGE'
                                )
                            """,
                            (document_ids, user_id)
                        )

                        manageable_rows = await cursor.fetchall()

                        manageable_ids = {
                            row[0] for row in manageable_rows
                        }

                        if manageable_ids != set(document_ids):

                            raise HTTPException(
                                status_code=403,
                                detail=(
                                    "You do not have MANAGE permission "
                                    "for every selected document."
                                ),
                            )

                        # ---------------------------------
                        # PERMANENTLY DELETE DOCUMENTS
                        # ---------------------------------

                        await cursor.execute(
                            """
                            DELETE FROM "RAGDocument"
                            WHERE "id" = ANY(%s)
                            RETURNING "id"
                            """,
                            (document_ids,)
                        )

                        deleted_rows = await cursor.fetchall()

                        deleted_ids = [
                            row[0] for row in deleted_rows
                        ]

                # =========================================
                # 5. DELETE STORAGE FOLDERS
                # =========================================

                # Database deletion is committed before
                # deleting files from the filesystem.

                for document_id in deleted_ids:

                    try:

                        await delete_document_folder(
                            tenant_id=tenant_id,
                            document_id=document_id
                        )

                    except Exception as cleanup_error:

                        cleanup_failures.append(document_id)

                        print(
                            "Document storage cleanup failed:",
                            document_id,
                            type(cleanup_error).__name__,
                            str(cleanup_error),
                        )

            finally:

                # =========================================
                # 6. RELEASE ADVISORY LOCKS
                # =========================================

                for document_id in reversed(acquired_locks):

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

                    except Exception as unlock_error:

                        print(
                            "Advisory lock release failed:",
                            document_id,
                            str(unlock_error),
                        )

        # =============================================
        # 7. RETURN DELETION RESULT
        # =============================================

        return {
            "success": True,
            "message": (
                "Documents permanently deleted"
                if not cleanup_failures
                else (
                    "Documents deleted from the database, "
                    "but some storage files need cleanup"
                )
            ),
            "deletedCount": len(deleted_ids),
            "deletedDocumentIds": deleted_ids,
            "storageCleanupFailedIds": cleanup_failures,
        }

    except HTTPException:

        raise

    except Exception as error:

        print(
            "Bulk document deletion failed:",
            type(error).__name__,
            str(error),
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to delete selected documents",
        )
