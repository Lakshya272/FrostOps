# Hackathon Submission Copy-Paste Pack ("Build for winter, run it on AWS")

## Project Name
**FrostOps**

## One-Line Tagline
Zero-touch Q4 holiday retail & enterprise account intelligence powered by **AWS Strands Agents** and **AWS SAM (Lambda + API Gateway + DynamoDB)** — cutting 4-hour year-end prospect research to 11 seconds at $0.018/account.

## The Winter Moment (Why We Built It)
Every December, B2B retail and enterprise RevOps teams hit the hardest 3 weeks of the year: Fortune 500 retailers (`Home Depot`, `Costco`, `Kroger`, `Albertsons`, `Macy's`, `Kohl's`) are scaling through holiday peak traffic while racing to spend expiring Q4 IT budgets before December 31. At the same time, end-of-year webinars flood HubSpot with personal/student emails. Reps burn 4–6 hours manually reading SEC 10-Ks and executive news instead of selling.

## How It Works & Where AWS Fits
1. **AWS Strands Agents (Open-Source, Local-First):** `backend/services/strands_agent.py` wraps our SEC EDGAR XBRL revenue extractor and deterministic 4×25 Winter Q4 ICP scorer as `@tool`-decorated AWS Strands tools (`sec_edgar_winter_scale_lookup`, `deterministic_winter_q4_score`), verifiable live at `GET /api/aws/status`.
2. **AWS SAM Serverless Stack (`template.yaml` + `backend/lambda_handler.py`):** Packages the FastAPI + Strands backend via `Mangum` for AWS Lambda + HTTP API Gateway + DynamoDB (`FrostOpsRunsTable`) + S3 (`FrostOpsSnapshotsBucket`).
3. **Anti-Hallucination & Governance Loop:** Verifies every citation URL verbatim against SEC EDGAR + Tavily, drops stale news (>365d), computes pure-Python 0–100 scores, lets RevOps run `<20ms` `$0` policy dry-runs in the UI, and idempotently upserts HubSpot CRM + fires Tier-1 Slack alerts.

## 90-Second Demo Video Script (Record & Submit Fast!)
- **0:00–0:15 (Hook):** Open `http://localhost:3000` (or `https://signalops-revops.vercel.app`). *"It's mid-December—Q4 IT budgets expire in days, holiday retail traffic is peaking at Kroger, Costco, and Home Depot, and RevOps reps are drowning in 4-hour manual research and junk webinar leads. This is FrostOps, built with AWS Strands Agents and AWS SAM."*
- **0:15–0:40 (Live Intelligence & Guardrails):** Click **Kroger (87/100 Tier 1)**. Point to: (1) SEC EDGAR verified `$147.64B` revenue, (2) 4×25 pure-Python score breakdown, (3) clickable verified citations, (4) HubSpot CRM Sync card & Slack Block Kit card.
- **0:40–0:55 (Fast Gate & `$0` Governance):** Click **Alex Rivera (`gmail.com`, 5/100)** to show `<2s` `$0.00` non-ICP holiday lead filtering. Open **Routing Policy**, drag Tier-1 cutoff slider, show `<20ms` `$0` Slack noise delta preview.
- **0:55–1:25 (Where AWS Fits):** Briefly show `GET /api/aws/status`, `backend/services/strands_agent.py` (`@tool` AWS Strands Agents), and `template.yaml` (AWS SAM Lambda + API Gateway + DynamoDB + S3).
- **1:25–1:30 (Close):** *"Zero hallucinated links, ~$0.018 per account, runs locally with AWS Strands Agents or serverlessly on AWS Lambda. Thanks!"*
