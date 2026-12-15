
import re
import jwt
from fastapi import HTTPException, Header
from app.core.config import settings

ISSUER = "nexora-backend"
AUDIENCE = "nexora-rag-service"
ALGORITHM = "HS256"


async def get_tenant_context(
    authorization: str | None = Header(default=None)
) -> dict:

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Authentication token required"
        )

    token = authorization.split(" ", 1)[1].strip()

    try:
        payload = jwt.decode(
            token,
            settings.INTERNAL_API_SECRET,
            algorithms=[ALGORITHM],
            issuer=ISSUER,
            audience=AUDIENCE,
            options={
                "require": [
                    "sub",
                    "tenantId",
                    "membershipId",
                    "databaseName",
                    "iat",
                    "exp",
                    "iss",
                    "aud",
                    "tokenType"
                ]
            }
        )

    except jwt.ExpiredSignatureError:
        print("RAG JWT ERROR: Token has expired")
        raise HTTPException(
            status_code=401,
            detail="Authentication token expired"
        )

    except jwt.InvalidTokenError as error:
        print(
            "RAG JWT VERIFICATION ERROR:",
            type(error).__name__,
            str(error)
        )
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )

    database_name = payload.get("databaseName")

    if (
        not isinstance(database_name, str)
        or not re.fullmatch(
            r"[a-zA-Z_][a-zA-Z0-9_]*",
            database_name
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid tenant database context"
        )

    if payload.get("tokenType") != "NEXORA_RAG_ACCESS":
        raise HTTPException(
            status_code=401,
            detail="Invalid token type"
        )

    return {
        "userId": payload["sub"],
        "tenantId": payload["tenantId"],
        "membershipId": payload["membershipId"],
        "databaseName": database_name
    }
