from fastapi import APIRouter, HTTPException, status
from app.models.schemas import IndoorAnalysisRequest, IndoorAnalysisResponse
from app.services.indoor_service import generate_indoor_recommendations

router = APIRouter(prefix="/indoor", tags=["Indoor Air Quality Assistant"])


@router.post("/recommendations", response_model=IndoorAnalysisResponse)
async def get_indoor_recommendations(req: IndoorAnalysisRequest):
    """
    Generate contextual, interactive indoor air quality recommendations,
    ventilation decisions conditioned on outdoor air telemetry, source evaluations,
    filtration/CADR sizing, dust reduction, and practical low-cost improvements.
    """
    try:
        analysis = await generate_indoor_recommendations(req)
        return analysis
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error generating indoor air recommendations: {str(e)}"
        )
