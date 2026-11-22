import sys
import asyncio

# Ensure unbuffered output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from httpx import AsyncClient, ASGITransport
from app.main import app

async def run_system_health_tests():
    print("=" * 80)
    print("AIRWISE AI - SYSTEM HEALTH & SECURITY AUDIT TEST SUITE")
    print("=" * 80)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        # Test 1: Root Endpoint
        print("\n[TEST 1/4] Root Service Metadata (GET /)")
        resp = await client.get("/")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        data = resp.json()
        assert "app" in data and "version" in data, "Missing core app metadata"
        print(f"✅ HTTP 200 OK | App: {data['app']} | Version: {data['version']}")

        # Test 2: API Health Check
        print("\n[TEST 2/4] Health Check (GET /api/v1/health)")
        resp = await client.get("/api/v1/health")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        data = resp.json()
        assert data["status"] == "healthy", "Service status not healthy"
        assert "gemini_configured" in data, "Missing gemini_configured boolean"
        print(f"✅ HTTP 200 OK | Status: {data['status']} | Gemini Configured: {data['gemini_configured']}")

        # Test 3: System Status & API Catalog
        print("\n[TEST 3/4] System Capabilities & Status (GET /api/v1/status)")
        resp = await client.get("/api/v1/status")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        data = resp.json()
        assert data["status"] == "operational", "Status not operational"
        assert len(data["features"]) >= 5, "Features list incomplete"
        print(f"✅ HTTP 200 OK | Status: {data['status']} | Features: {len(data['features'])} registered")

        # Test 4: Security Audit - Zero Secrets Exposure (GET /api/v1/recommendations/status)
        print("\n[TEST 4/4] Security Verification: No Secrets Exposed (GET /api/v1/recommendations/status)")
        resp = await client.get("/api/v1/recommendations/status")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        data = resp.json()
        assert "masked_key" not in data, "SECURITY VIOLATION: Partial API key exposed in status endpoint!"
        assert "api_key" not in data and "key" not in data, "SECURITY VIOLATION: Secret field exposed in response!"
        assert data["gemini_configured"] in [True, False], "gemini_configured must be boolean"
        print(f"✅ HTTP 200 OK | Zero API keys exposed | Gemini Configured: {data['gemini_configured']}")

    print("\n" + "=" * 80)
    print("🎉 ALL 4 SYSTEM HEALTH & SECURITY TESTS PASSED!")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(run_system_health_tests())
