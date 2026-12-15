
from app.core.config import settings


def split_text(text: str) -> list[dict]:
    """
    Split extracted text into overlapping character chunks.
    """

    chunk_size = settings.RAG_CHUNK_SIZE
    overlap = settings.RAG_CHUNK_OVERLAP

    if chunk_size <= 0:
        raise ValueError("RAG_CHUNK_SIZE must be positive")

    if overlap < 0 or overlap >= chunk_size:
        raise ValueError(
            "RAG_CHUNK_OVERLAP must be smaller than chunk size"
        )

    chunks = []

    start = 0
    text_length = len(text)

    while start < text_length:

        end = min(start + chunk_size, text_length)

        # Avoid cutting a word when a nearby whitespace exists.
        if end < text_length:
            boundary = text.rfind(" ", start, end)

            if boundary > start + (chunk_size // 2):
                end = boundary

        chunk_content = text[start:end].strip()

        if chunk_content:
            chunks.append({
                "content": chunk_content,
                "characterStart": start,
                "characterEnd": end,
                "tokenCount": len(chunk_content.split())
            })

        if end >= text_length:
            break

        start = max(end - overlap, start + 1)

    return chunks
