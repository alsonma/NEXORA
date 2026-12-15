CREATE INDEX IF NOT EXISTS "RAGEmbedding_nomic_embed_text_768_cosine_hnsw_idx"
ON "RAGEmbedding"
USING hnsw (
    (embedding::vector(768)) vector_cosine_ops
)
WHERE
    provider = 'ollama'
    AND model = 'nomic-embed-text'
    AND dimensions = 768
    AND embedding IS NOT NULL;