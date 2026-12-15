
import asyncio
import hashlib
import shutil
from pathlib import Path
from uuid import uuid4

from app.core.config import settings


ALLOWED_EXTENSIONS = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain",
}


def get_tenant_storage_folder(tenant_id: str) -> Path:
    tenant_hash = hashlib.sha256(
        tenant_id.encode("utf-8")
    ).hexdigest()

    return (
        Path(settings.RAG_STORAGE_ROOT)
        / tenant_hash
        / "documents"
    )


def get_safe_document_folder(
    tenant_id: str,
    document_id: str
) -> Path:
    """
    Return a validated folder belonging to this tenant
    and document.
    """

    if not tenant_id or not document_id:
        raise ValueError("Invalid tenant or document ID")

    root = Path(settings.RAG_STORAGE_ROOT).resolve()

    tenant_folder = get_tenant_storage_folder(
        tenant_id
    ).resolve()

    document_folder = (
        tenant_folder / document_id
    ).resolve()

    if root not in tenant_folder.parents:
        raise ValueError("Invalid tenant storage path")

    if tenant_folder not in document_folder.parents:
        raise ValueError("Invalid document storage path")

    return document_folder


async def save_document(
    tenant_id: str,
    document_id: str,
    filename: str,
    content: bytes,
) -> str:

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported file extension")

    folder = get_tenant_storage_folder(
        tenant_id
    )

    version_folder = folder / document_id / "v1"

    await asyncio.to_thread(
        version_folder.mkdir,
        parents=True,
        exist_ok=True
    )

    storage_name = f"{uuid4().hex}{extension}"

    destination = version_folder / storage_name

    await asyncio.to_thread(
        destination.write_bytes,
        content
    )

    return destination.relative_to(
        Path(settings.RAG_STORAGE_ROOT)
    ).as_posix()


async def delete_document(
    storage_key: str
) -> None:
    """
    Delete one stored file safely.
    """

    root = Path(settings.RAG_STORAGE_ROOT).resolve()

    destination = (
        root / storage_key
    ).resolve()

    if root not in destination.parents:
        raise ValueError("Invalid storage key")

    if destination.is_file():
        await asyncio.to_thread(
            destination.unlink
        )


async def delete_document_folder(
    tenant_id: str,
    document_id: str
) -> None:
    """
    Permanently delete all files belonging to one
    document inside the specified tenant folder.
    """

    document_folder = get_safe_document_folder(
        tenant_id,
        document_id
    )

    if not document_folder.exists():
        return

    if not document_folder.is_dir():
        raise ValueError(
            "Document storage path is not a directory"
        )

    await asyncio.to_thread(
        shutil.rmtree,
        document_folder
    )


async def read_storage_file(
    storage_key: str
) -> bytes:
    """
    Read a stored document while preventing
    path traversal.
    """

    root = Path(settings.RAG_STORAGE_ROOT).resolve()

    destination = (
        root / storage_key
    ).resolve()

    if root not in destination.parents:
        raise ValueError("Invalid storage key")

    if not destination.is_file():
        raise FileNotFoundError(
            "Stored document was not found"
        )

    return await asyncio.to_thread(
        destination.read_bytes
    )


async def save_extracted_text(
    tenant_id: str,
    document_id: str,
    text: str
) -> str:
    """
    Save extracted text alongside the original
    document version.
    """

    folder = get_tenant_storage_folder(
        tenant_id
    )

    version_folder = folder / document_id / "v1"

    await asyncio.to_thread(
        version_folder.mkdir,
        parents=True,
        exist_ok=True
    )

    filename = f"extracted_{uuid4().hex}.txt"

    destination = version_folder / filename

    await asyncio.to_thread(
        destination.write_text,
        text,
        encoding="utf-8"
    )

    return destination.relative_to(
        Path(settings.RAG_STORAGE_ROOT)
    ).as_posix()
