
import asyncio
import json
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError

from app.core.config import settings


EMBEDDING_DIMENSIONS = 768
BATCH_SIZE = 16


def _embed_batch(texts: list[str]) -> list[list[float]]:
    """
    Generate embeddings using the local Ollama API.
    """

    url = (
        settings.OLLAMA_BASE_URL.rstrip("/")
        + "/api/embed"
    )

    payload = {
        "model": settings.OLLAMA_EMBEDDING_MODEL,
        "input": texts
    }

    request = Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:
        with urlopen(
            request,
            timeout=settings.OLLAMA_TIMEOUT_SECONDS
        ) as response:

            result = json.loads(
                response.read().decode("utf-8")
            )

    except HTTPError as error:
        raise RuntimeError(
            f"Ollama HTTP error: {error.code}"
        ) from error

    except URLError as error:
        raise RuntimeError(
            f"Unable to connect to Ollama: {error.reason}"
        ) from error

    except json.JSONDecodeError as error:
        raise RuntimeError(
            "Ollama returned invalid JSON"
        ) from error

    embeddings = result.get("embeddings")

    if not isinstance(embeddings, list):
        raise RuntimeError(
            "Ollama did not return an embeddings array"
        )

    if len(embeddings) != len(texts):
        raise RuntimeError(
            "Ollama returned an unexpected number of embeddings"
        )

    vectors = []

    for embedding in embeddings:

        if not isinstance(embedding, list) or not embedding:
            raise RuntimeError(
                "Invalid embedding returned by Ollama"
            )

        try:
            vector = [float(value) for value in embedding]
        except (TypeError, ValueError) as error:
            raise RuntimeError(
                "Ollama returned invalid embedding values"
            ) from error

        if len(vector) != EMBEDDING_DIMENSIONS:
            raise RuntimeError(
                f"Expected {EMBEDDING_DIMENSIONS} dimensions, "
                f"received {len(vector)}"
            )

        vectors.append(vector)

    return vectors


async def generate_embeddings(
    texts: list[str]
) -> list[list[float]]:
    """
    Generate embeddings asynchronously in batches
    without blocking the event loop.
    """

    if not texts:
        return []

    all_embeddings = []

    for start in range(0, len(texts), BATCH_SIZE):

        batch = texts[start:start + BATCH_SIZE]

        embeddings = await asyncio.to_thread(
            _embed_batch,
            batch
        )

        all_embeddings.extend(embeddings)

    return all_embeddings
