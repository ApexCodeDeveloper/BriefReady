import logging
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import analyze

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="BriefReady API",
    description="AI-powered requirement analysis platform",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(analyze.router)


@app.get("/health")
@app.get("/api/health")
async def health():
    return {"status": "ok", "model": settings.GEMINI_MODEL}


def _model_payload(model_id: str) -> dict:
    return {
        "id": model_id,
        "object": "model",
        "created": 0,
        "owned_by": "briefready",
    }


@app.get("/v1/models")
async def list_models():
    """OpenAI-compatible model listing.

    Some local AI tooling probes this endpoint on startup. BriefReady only
    uses Gemini, so we advertise the configured model instead of returning
    a 404.
    """
    return {
        "object": "list",
        "data": [_model_payload(settings.GEMINI_MODEL)],
    }


@app.get("/v1/models/{model_id}")
async def get_model(model_id: str):
    if model_id != settings.GEMINI_MODEL:
        raise HTTPException(status_code=404, detail=f"Model '{model_id}' not found")
    return _model_payload(model_id)


@app.on_event("startup")
async def startup():
    logger.info("BriefReady API starting up")
    logger.info(f"Gemini model: {settings.GEMINI_MODEL}")
    logger.info(f"Supabase URL: {settings.SUPABASE_URL}")