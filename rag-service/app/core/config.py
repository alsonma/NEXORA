
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "NEXORA RAG Service"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"

    HOST: str = "127.0.0.1"
    PORT: int = 8001

    INTERNAL_API_SECRET: str

    PLATFORM_DATABASE_URL: str
    TENANT_DATABASE_URL_TEMPLATE: str

    RAG_STORAGE_ROOT: str = "./storage"
    MAX_UPLOAD_SIZE_MB: int = 20

    DB_POOL_MIN_SIZE: int = 1
    DB_POOL_MAX_SIZE: int = 5

    # Ollama embeddings
    OLLAMA_BASE_URL: str = "http://127.0.0.1:11434"
    OLLAMA_EMBEDDING_MODEL: str = "nomic-embed-text"
    OLLAMA_EMBEDDING_MODEL_VERSION: str = "latest"
    OLLAMA_TIMEOUT_SECONDS: int = 180
    
     # Ollama answer generation
    OLLAMA_GENERATION_MODEL: str = "llama3.2:1b"
    OLLAMA_GENERATION_TIMEOUT_SECONDS: int = 180

    # Worker settings
    WORKER_POLL_INTERVAL_SECONDS: int = 5
    WORKER_BATCH_SIZE: int = 5
    WORKER_STALE_JOB_MINUTES: int = 60

    # Text chunking
    RAG_CHUNK_SIZE: int = 1200
    RAG_CHUNK_OVERLAP: int = 150

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
