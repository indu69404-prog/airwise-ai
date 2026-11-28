"""
AirWise AI - Master Test Suite Runner
Executes all automated quality, security, telemetry, and AI verification suites.
"""

import sys
import asyncio
import time

# Ensure unbuffered output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from test_system_health import run_system_health_tests
from test_air_quality_api import run_air_quality_tests
from test_gemini_integration import run_gemini_integration_tests
from test_indoor_scenarios import run_indoor_tests
from test_mobility_scenarios import run_mobility_tests
from test_planner_scenarios import run_planner_tests
from test_chat_scenarios import run_chat_tests

async def main():
    start_time = time.time()
    print("=" * 80)
    print("AIRWISE AI - COMPREHENSIVE AUTOMATED VERIFICATION SUITE")
    print("PromptWars Virtual Challenge 06 Quality Audit")
    print("=" * 80)

    suites = [
        ("System Health & Security Audit", run_system_health_tests),
        ("Air Quality Telemetry & Breakpoint Math", run_air_quality_tests),
        ("Google Gemini Structured Recommendations", run_gemini_integration_tests),
        ("Smart Routine Planner & Activity Alternation", run_planner_tests),
        ("7-Domain Grounded Conversational AI Assistant", run_chat_tests),
        ("Module 1: Indoor Air Quality Assistant", run_indoor_tests),
        ("Module 2: Green Mobility Advisor & Exposure Modeling", run_mobility_tests),
    ]

    passed = 0
    failed = 0
    results = []

    for name, runner in suites:
        print(f"\n>>> EXECUTING SUITE: {name}")
        t0 = time.time()
        try:
            await runner()
            elapsed = time.time() - t0
            passed += 1
            results.append((name, "PASSED", f"{elapsed:.2f}s"))
        except Exception as e:
            elapsed = time.time() - t0
            failed += 1
            results.append((name, f"FAILED: {str(e)}", f"{elapsed:.2f}s"))
            print(f"❌ {name} failed: {e}")

    total_time = time.time() - start_time
    print("\n" + "=" * 80)
    print("AIRWISE AI - MASTER TEST EXECUTION SUMMARY")
    print("=" * 80)
    for name, status, duration in results:
        indicator = "✅" if status == "PASSED" else "❌"
        print(f"{indicator} {name:<55} {status:<15} ({duration})")

    print("-" * 80)
    print(f"Total Suites: {len(suites)} | Passed: {passed} | Failed: {failed} | Time: {total_time:.2f}s")
    print("=" * 80)

    if failed > 0:
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
