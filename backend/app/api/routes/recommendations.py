from fastapi import APIRouter, HTTPException, status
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

router = APIRouter(prefix="/recommendations", tags=["Google Gemini AI Intelligence"])


@router.post("/generate", response_model=AIRecommendationEnvelope)
async def get_recommendations(req: AIRecommendationRequest):
    """
    Generate personalized, structured AI recommendations grounded in measured atmospheric telemetry.
    Uses Google GenAI SDK (google-genai) with structured schema validation and caching.
    """
    try:
        envelope = await generate_ai_recommendations(req)
        return envelope
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error generating AI recommendations: {str(e)}"
        )


@router.post("/chat", response_model=AIChatResponse)
async def chat_assistant(req: AIChatRequest):
    """
    Conversational AI Assistant grounded in the user's active city and real-time pollutant readings.
    """
    try:
        response = await chat_with_gemini(req)
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing AI chat: {str(e)}"
        )


@router.get("/status")
async def get_ai_status():
    """
    Check Google Gemini configuration and model status.
    Credentials remain strictly on the backend.
    """
    has_key = bool(settings.GEMINI_API_KEY.strip())
    masked_key = ""
    if has_key:
        key = settings.GEMINI_API_KEY.strip()
        masked_key = f"{key[:4]}...{key[-4:]}" if len(key) > 8 else "***"

    return {
        "gemini_configured": has_key,
        "masked_key": masked_key,
        "model": settings.GEMINI_MODEL,
        "sdk": "google-genai v3.5.0",
        "structured_output": True,
        "caching_enabled": True
    }
