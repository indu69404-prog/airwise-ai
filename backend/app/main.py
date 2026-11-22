from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.routes import health, air_quality, recommendations, planner, indoor, mobility

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="AirWise AI - Smart Urban Air Quality Assistant API backend"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(health.router, prefix=settings.API_V1_PREFIX, tags=["Health"])
app.include_router(air_quality.router, prefix=settings.API_V1_PREFIX, tags=["Air Quality Telemetry"])
app.include_router(recommendations.router, prefix=settings.API_V1_PREFIX, tags=["Google Gemini AI Intelligence"])
app.include_router(planner.router, prefix=settings.API_V1_PREFIX, tags=["Smart Daily Routine Planner"])
app.include_router(indoor.router, prefix=settings.API_V1_PREFIX, tags=["Indoor Air Quality Assistant"])
app.include_router(mobility.router, prefix=settings.API_V1_PREFIX, tags=["Green Mobility Advisor"])


@app.get("/")
async def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs_url": "/docs",
        "health_check": f"{settings.API_V1_PREFIX}/health"
    }
