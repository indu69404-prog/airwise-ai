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
