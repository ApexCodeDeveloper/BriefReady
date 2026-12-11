import logging
from fastapi import FastAPI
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


@app.on_event("startup")
async def startup():
    logger.info("BriefReady API starting up")
    logger.info(f"Gemini model: {settings.GEMINI_MODEL}")
    logger.info(f"Supabase URL: {settings.SUPABASE_URL}")