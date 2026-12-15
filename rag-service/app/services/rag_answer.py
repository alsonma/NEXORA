
from app.services.retrieval import retrieve_chunks
from app.services.generation import generate_answer


async def answer_question(
    query: str,
    context: dict,
    top_k: int = 5
) -> dict:
    """
    Retrieve relevant company documents and generate
    an AI answer using Ollama.
    """

    # Step 1: Retrieve relevant document chunks.
    retrieved_chunks = await retrieve_chunks(
        query=query,
        context=context,
        top_k=top_k
    )

    # Step 2: Generate an answer from retrieved content.
    answer = await generate_answer(
        query=query,
        retrieved_chunks=retrieved_chunks
    )

    # Step 3: Prepare source references.
    sources = []

    seen_documents = set()

    for chunk in retrieved_chunks:

        document_id = chunk.get("documentId")

        if not document_id or document_id in seen_documents:
            continue

        seen_documents.add(document_id)

        sources.append({
            "documentId": document_id,
            "documentTitle": chunk.get("documentTitle"),
            "originalFileName": chunk.get("originalFileName"),
            "versionId": chunk.get("versionId"),
            "versionNumber": chunk.get("versionNumber"),
            "similarity": chunk.get("similarity"),
            "chunkId": chunk.get("chunkId"),
            "pageNumber": chunk.get("pageNumber"),
            "sectionTitle": chunk.get("sectionTitle")
        })

    return {
        "answer": answer,
        "sources": sources,
        "retrievedChunks": len(retrieved_chunks)
    }
