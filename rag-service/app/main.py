
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import settings
from app.api.routes.health import router as health_router
from app.api.routes.internal import router as internal_router
from app.db.tenant import close_tenant_pools
from app.api.routes.documents import router as documents_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("NEXORA RAG Service starting...")

    yield

    await close_tenant_pools()

    print("NEXORA RAG Service stopped.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan
)

app.include_router(
    health_router,
    prefix="/api/v1",
    tags=["Health"]
)

app.include_router(
    internal_router,
    prefix="/api/v1/internal",
    tags=["Internal Authentication"]
)
app.include_router(
    documents_router,
    prefix="/api/v1/internal",
    tags=["RAG Documents"]
)


@app.get("/")
async def root():
    return {
        "success": True,
        "message": "NEXORA RAG Service is running"
    }
