import logging
from fastapi import APIRouter, HTTPException, Request, status
from app.models.schemas import (
    AIRecommendationRequest,
    AIRecommendationEnvelope,
    AIChatRequest,
    AIChatResponse
)
from app.services.gemini_service import (
    generate_ai_recommendations,
    chat_with_gemini
)
from app.core.config import settings
from app.core.rate_limiter import ai_rate_limiter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/recommendations", tags=["Google Gemini AI Intelligence"])


@router.post("/generate", response_model=AIRecommendationEnvelope)
async def get_recommendations(req: AIRecommendationRequest, request: Request):
    """
    Generate personalized, structured AI recommendations grounded in measured atmospheric telemetry.
    Uses Google GenAI SDK (google-genai) with structured schema validation and caching.
    """
    ai_rate_limiter.check_rate_limit(request)
    try:
        envelope = await generate_ai_recommendations(req)
        return envelope
    except Exception as e:
        logger.error(f"Error generating AI recommendations: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while generating AI recommendations. Please try again later."
        )


@router.post("/chat", response_model=AIChatResponse)
async def chat_assistant(req: AIChatRequest, request: Request):
    """
    Conversational AI Assistant grounded in the user's active city and real-time pollutant readings.
    """
    ai_rate_limiter.check_rate_limit(request)
    try:
        response = await chat_with_gemini(req)
        return response
    except ValueError as ve:
        logger.warning(f"Validation rejection in chat: {ve}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except Exception as e:
        logger.error(f"Error processing AI chat: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while processing your chat request. Please try again later."
        )


@router.get("/status")
async def get_ai_status():
    """
    Check Google Gemini configuration and model status.
    Credentials remain strictly on the backend and are never returned.
    """
    has_key = bool(settings.GEMINI_API_KEY.strip())
    return {
        "gemini_configured": has_key,
        "model": settings.GEMINI_MODEL,
        "sdk": "google-genai",
        "structured_output": True,
        "caching_enabled": True
    }
