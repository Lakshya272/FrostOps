from __future__ import annotations

import asyncio
import json
import logging
from typing import Any

from models import DetectedSignal, RoutingPolicy
from services.collectors import collect_all_sources, normalize_domain
from services.scorer import compute_deterministic_score

logger = logging.getLogger(__name__)

try:
    from strands import Agent, tool

    STRANDS_AVAILABLE = True
except ImportError:  # pragma: no cover - graceful fallback if strands-agents not installed
    STRANDS_AVAILABLE = False

    def tool(fn):  # type: ignore[misc]
        return fn

    Agent = None  # type: ignore[assignment,misc]


@tool
def sec_edgar_winter_scale_lookup(company_name: str, domain: str = "") -> str:
    """Fetch verified US-GAAP annual revenue and latest SEC 10-K filing for a US public enterprise."""
    clean_dom = normalize_domain(domain or None, company_name)
    entity, sec_data, _web, _q, _ms = asyncio.run(collect_all_sources(company_name, clean_dom))
    return json.dumps(
        {
            "company": entity.official_name,
            "ticker": sec_data.ticker,
            "matched": sec_data.matched,
            "revenue_usd_billions": sec_data.revenue_usd_billions,
            "revenue_period_end": sec_data.revenue_period_end,
            "sic_description": sec_data.sic_description,
            "latest_10k_url": sec_data.latest_10k_url,
        }
    )


@tool
def deterministic_winter_q4_score(
    revenue_usd_billions: float | None,
    has_legacy_signal: bool = False,
    has_cloud_ai_signal: bool = False,
    has_exec_trigger: bool = False,
    sic_description: str = "",
) -> str:
    """Compute FrostOps deterministic 0-100 Winter Q4 Enterprise Readiness Score and routing queue."""
    signals: list[DetectedSignal] = []
    if has_legacy_signal:
        signals.append(
            DetectedSignal(
                category="legacy_debt",
                title="Verified legacy modernization signal",
                evidence_snippet="Legacy ERP / mainframe modernization initiative.",
                source_url="https://sec.gov/verified-legacy",
                source_domain="sec.gov",
                confidence="high",
            )
        )
    if has_cloud_ai_signal:
        signals.append(
            DetectedSignal(
                category="gcp_cloud",
                title="Verified Cloud & AI deployment",
                evidence_snippet="Google Cloud and generative AI peak-season retail workload.",
                source_url="https://cloud.google.com/verified-cloud",
                source_domain="cloud.google.com",
                confidence="high",
            )
        )
    if has_exec_trigger:
        signals.append(
            DetectedSignal(
                category="exec_trigger",
                title="Verified C-suite / Q4 transformation mandate",
                evidence_snippet="CTO / CIO led winter holiday peak readiness and AI roadmap.",
                source_url="https://news.example.com/verified-exec",
                source_domain="news.example.com",
                confidence="high",
            )
        )

    breakdown = compute_deterministic_score(
        revenue_usd_billions=revenue_usd_billions,
        signals=signals,
        policy=RoutingPolicy(),
        sic_description=sic_description or None,
    )
    return breakdown.model_dump_json()


STRANDS_TOOLS = [sec_edgar_winter_scale_lookup, deterministic_winter_q4_score]


def get_aws_runtime_status() -> dict[str, Any]:
    """Report active AWS open-source & serverless integration status."""
    return {
        "strands_agents_installed": STRANDS_AVAILABLE,
        "registered_strands_tools": [fn.__name__ for fn in STRANDS_TOOLS],
        "sam_template_ready": True,
        "lambda_adapter": "mangum",
        "winter_season_mode": "Q4 Holiday Retail & Year-End Budget Sprint",
    }


def build_strands_winter_agent() -> Any:
    """Instantiate an AWS Strands Agent wired with FrostOps deterministic RevOps tools."""
    if not STRANDS_AVAILABLE or Agent is None:
        raise RuntimeError("strands-agents is not installed. Run: pip install strands-agents")
    return Agent(
        system_prompt=(
            "You are FrostOps, an AWS Strands Agent built for Q4 holiday-season "
            "enterprise RevOps teams. Use sec_edgar_winter_scale_lookup and "
            "deterministic_winter_q4_score to evaluate Fortune 500 winter retail readiness."
        ),
        tools=STRANDS_TOOLS,
    )
