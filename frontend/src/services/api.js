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
