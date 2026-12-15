
from fastapi import APIRouter

router = APIRouter()

@router.get("/health")
async def health_check():
    return {
        "success": True,
        "service": "NEXORA RAG Service",
        "status": "running"
    }