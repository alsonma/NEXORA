
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.security import get_tenant_context
from app.db.tenant import get_tenant_connection
from app.services.retrieval import retrieve_chunks
from app.services.rag_answer import answer_question

router = APIRouter()

# -------------------------------
# Authentication check
# -------------------------------

@router.get("/whoami")
async def get_current_context(
    context: dict = Depends(get_tenant_context)
):
    return {
        "success": True,
        "message": "NEXORA internal authentication successful",
        "context": context
    }

# -------------------------------
# Tenant database check
# -------------------------------

@router.get("/database-check")
async def check_tenant_database(
    context: dict = Depends(get_tenant_context)
):
    try:
        async with get_tenant_connection(
            context["databaseName"]
        ) as connection:

            async with connection.cursor() as cursor:
                await cursor.execute(
                    """
                    SELECT
                        current_database(),
                        current_user,
                        version()
                    """
                )

                result = await cursor.fetchone()

        return {
            "success": True,
            "message": "Tenant database connection successful",
            "database": result[0],
            "databaseUser": result[1],
            "tenantId": context["tenantId"]
        }

    except Exception as error:
        print("Tenant database connection failed:", error)

        raise HTTPException(
            status_code=503,
            detail="Unable to connect to tenant database"
        )

# -------------------------------
# Retrieval request
# -------------------------------

class RetrievalRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)

# -------------------------------
# AI answer request
# -------------------------------

class AnswerRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)

# -------------------------------
# Retrieve document chunks
# -------------------------------

@router.post("/retrieve")
async def test_retrieval(
    request: RetrievalRequest,
    context: dict = Depends(get_tenant_context)
):
    try:
        results = await retrieve_chunks(
            query=request.query,
            context=context,
            top_k=request.top_k
        )

        return {
            "success": True,
            "count": len(results),
            "results": results
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("RAG retrieval failed:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve document information"
        )

# -------------------------------
# Generate AI answer
# -------------------------------

@router.post("/answer")
async def generate_rag_answer(
    request: AnswerRequest,
    context: dict = Depends(get_tenant_context)
):
    try:
        result = await answer_question(
            query=request.query,
            context=context,
            top_k=request.top_k
        )

        return {
            "success": True,
            "message": "AI answer generated successfully",
            "answer": result["answer"],
            "sources": result["sources"],
            "retrievedChunks": result["retrievedChunks"]
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("RAG answer generation failed:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to generate AI answer"
        )