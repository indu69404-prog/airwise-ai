/**
 * AirWise AI API Client
 * Centralized service layer for communicating with the FastAPI backend.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export async function fetchHealth() {
  const response = await fetch(`${API_BASE_URL}/api/v1/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status: ${response.status}`);
  }
  return response.json();
}

export async function fetchSystemStatus() {
  const response = await fetch(`${API_BASE_URL}/api/v1/status`);
  if (!response.ok) {
    throw new Error(`Status check failed with status: ${response.status}`);
  }
  return response.json();
}

/**
 * Searches global cities with focus on Indian cities via backend geocoding service.
 */
export async function searchCities(query) {
  if (!query || query.trim().length < 2) return [];
  const response = await fetch(`${API_BASE_URL}/api/v1/air-quality/search?q=${encodeURIComponent(query.trim())}`);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `City search failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Retrieves live air quality telemetry, CPCB Indian NAQI, US EPA AQI, and European CAQI.
 */
export async function fetchCurrentAirQuality(lat, lon, city = '', region = '') {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lon: lon.toString()
  });
  if (city) params.append('city', city);
  if (region) params.append('region', region);

  const response = await fetch(`${API_BASE_URL}/api/v1/air-quality/current?${params.toString()}`);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `Air quality data retrieval failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Retrieves curated list of major Indian cities.
 */
export async function fetchCuratedCities() {
  const response = await fetch(`${API_BASE_URL}/api/v1/air-quality/curated-cities`);
  if (!response.ok) {
    throw new Error(`Curated cities fetch failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Generates personalized, structured AI recommendations grounded in measured telemetry.
 */
export async function fetchAIRecommendations(airQualityContext, userProfile = null, customQuery = null) {
  const response = await fetch(`${API_BASE_URL}/api/v1/recommendations/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      air_quality: airQualityContext,
      user_profile: userProfile,
      custom_query: customQuery
    })
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `AI recommendation generation failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Sends message to conversational Gemini AI assistant grounded in telemetry.
 */
export async function sendAIChatMessage(message, airQualityContext, userProfile = null, conversationHistory = []) {
  const response = await fetch(`${API_BASE_URL}/api/v1/recommendations/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      air_quality: airQualityContext,
      user_profile: userProfile,
      conversation_history: conversationHistory
    })
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `AI chat request failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Checks backend Google Gemini configuration and model status.
 */
export async function fetchAIStatus() {
  const response = await fetch(`${API_BASE_URL}/api/v1/recommendations/status`);
  if (!response.ok) {
    throw new Error(`AI status check failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Generates personalized Smart Daily Routine plan with Gemini grounded in telemetry and preferences.
 */
export async function fetchSmartRoutinePlan(city, airQualityContext, hourlyForecast, preferences, personaId = 'general') {
  const response = await fetch(`${API_BASE_URL}/api/v1/planner/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      city,
      air_quality: airQualityContext,
      hourly_forecast: hourlyForecast || [],
      preferences,
      persona_id: personaId
    })
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `Routine plan generation failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Generates interactive, contextual indoor air quality recommendations with Gemini.
 */
export async function fetchIndoorRecommendations(payload) {
  const response = await fetch(`${API_BASE_URL}/api/v1/indoor/recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `Indoor air quality recommendation generation failed: HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Generates contextual Green Mobility advice and personal exposure vs carbon footprint comparisons.
 */
export async function fetchGreenMobilityAdvice(payload) {
  const response = await fetch(`${API_BASE_URL}/api/v1/mobility/recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || `Green mobility advice generation failed: HTTP ${response.status}`);
  }
  return response.json();
}


