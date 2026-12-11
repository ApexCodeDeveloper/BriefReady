import logging
from fastapi import APIRouter, Depends, HTTPException, status, Header
from supabase import create_client, Client

from app.config import settings
from app.models import AnalyzeRequest, AnalyzeResponse
from app.services.gemini import gemini_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["analysis"])

# Supabase service client (server-side, bypasses RLS for trusted operations)
supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)


async def get_current_user(authorization: str = Header(None)) -> str:
    """Verify the Supabase JWT and return the user ID."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header",
        )

    token = authorization.split(" ", 1)[1]

    try:
        # Verify the JWT with Supabase Auth
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )
        return user_response.user.id
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Auth verification failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed",
        )


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_request(
    request: AnalyzeRequest,
    user_id: str = Depends(get_current_user),
):
    """Analyze a client project request and store the result."""
    try:
        # Step 1: Run AI analysis via Gemini
        result = await gemini_service.analyze_request(
            title=request.title,
            request_text=request.request_text,
            source_channel=request.source_channel,
        )

        # Step 2: Insert the project record
        project_insert = {
            "user_id": user_id,
            "title": request.title,
            "source_channel": request.source_channel,
            "request_text": request.request_text,
            "project_summary": result.project_summary,
        }
        project_resp = supabase.table("projects").insert(project_insert).execute()

        if not project_resp.data:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to save project",
            )

        project_id = project_resp.data[0]["id"]

        # Step 3: Insert the analysis record
        analysis_insert = {
            "project_id": project_id,
            "user_id": user_id,
            "confirmed_requirements": [r.model_dump() for r in result.confirmed_requirements],
            "unclear_requirements": [r.model_dump() for r in result.unclear_requirements],
            "missing_information": [r.model_dump() for r in result.missing_information],
            "vague_phrases": [r.model_dump() for r in result.vague_phrases],
            "client_questions": [r.model_dump() for r in result.client_questions],
            "suggested_deliverables": [r.model_dump() for r in result.suggested_deliverables],
            "brief": result.brief.model_dump(),
        }
        analysis_resp = supabase.table("analyses").insert(analysis_insert).execute()

        if not analysis_resp.data:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to save analysis",
            )

        analysis_data = analysis_resp.data[0]

        # Step 4: Build and return the response
        return AnalyzeResponse(
            id=analysis_data["id"],
            title=request.title,
            project_summary=result.project_summary,
            confirmed_requirements=result.confirmed_requirements,
            unclear_requirements=result.unclear_requirements,
            missing_information=result.missing_information,
            vague_phrases=result.vague_phrases,
            client_questions=result.client_questions,
            suggested_deliverables=result.suggested_deliverables,
            brief=result.brief,
            source_channel=request.source_channel,
            created_at=analysis_data["created_at"],
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Analysis failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis failed: {str(e)}",
        )