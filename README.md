# FrostOps — Q4 Peak-Season Retail Intelligence on AWS

**Built for "Build for winter, run it on AWS"**: An autonomous, zero-touch RevOps agent built with **AWS Strands Agents** (open-source Python SDK) and packaged for serverless **AWS SAM (`Lambda` + `API Gateway` + `DynamoDB` + `S3`)** to help B2B retail & enterprise sales teams survive the **December holiday peak & Q4 year-end budget sprint**.

![FrostOps Architecture](docs/architecture.jpg)

---

## 01 · The Winter Moment (One Person, One Problem)

Every **December**, Enterprise Account Executives and RevOps leads face the highest-stakes 3 weeks of the year:
1. **Winter Holiday Retail Surge:** Fortune 500 retailers (`Home Depot`, `Costco`, `Kroger`, `Albertsons`, `Macy's`, `Kohl's`) are under peak holiday traffic pressure while rushing to commit expiring Q4 / year-end IT budgets before December 31.
2. **Holiday Lead Flood:** End-of-year webinars and seasonal promos flood HubSpot with a mix of real Fortune 500 VPs and personal/student emails—while reps burn **4–6 hours** manually researching SEC 10-K filings, executive hires, and cloud/legacy modernization signals.

**FrostOps** automates the entire loop in **~11 seconds at ~$0.018/account** (and disqualifies non-ICP holiday spam in **`<2s` at `$0.00`**), writing structured intelligence directly into HubSpot CRM and firing Slack alerts only when an account clears Tier 1 (`>= 82`).

---

## 02 · Where AWS Fits (Open-Source + Cloud Ready)

| AWS Component | File | Role in FrostOps |
| :--- | :--- | :--- |
| **AWS Strands Agents (`strands-agents`)** *(Open Source — runs locally, no AWS account needed)* | [`backend/services/strands_agent.py`](backend/services/strands_agent.py) | Registers FrostOps's SEC EDGAR revenue lookup and deterministic Winter Q4 ICP scorer as `@tool`-decorated AWS Strands tools (`sec_edgar_winter_scale_lookup`, `deterministic_winter_q4_score`) exposed via `GET /api/aws/status` and `build_strands_winter_agent()`. |
| **AWS SAM (`template.yaml`)** | [`template.yaml`](template.yaml) | Declarative `AWS::Serverless-2016-10-31` stack packaging FrostOps for one-command `sam build && sam deploy --guided`. |
| **AWS Lambda + HTTP API Gateway** | [`backend/lambda_handler.py`](backend/lambda_handler.py) | `Mangum(app)` ASGI adapter running FastAPI serverlessly on Python 3.13 Lambda behind HTTP API Gateway. |
| **Amazon DynamoDB + Amazon S3** | [`template.yaml`](template.yaml) | Serverless pay-per-request `FrostOpsRunsTable` (with `domain-index` GSI) and private `FrostOpsSnapshotsBucket` for durable audit snapshots. |

---

## Live Console Screenshots

### Tier-1 Winter Retail Brief (`Kroger · $147.64B · 87/100`), HubSpot Sync & Slack Block Kit
![Tier-1 Enterprise Brief and CRM Sync](docs/screenshot-tier1-brief.jpg)

### Autonomous HubSpot Auto-Watcher & `<2s` Non-ICP Holiday Fast Gate (`$0.00`)
![Full RevOps Console and Non-ICP Fast Gate](docs/screenshot-fast-gate.jpg)

---

## Quickstart (Runs Locally — No AWS Account Required)

```bash
# 1. Backend (FastAPI + AWS Strands Agents)
cd backend
cp .env.example .env   # Add GEMINI_API_KEY & TAVILY_API_KEY (HubSpot/Slack optional: dry_run fallback)
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # or: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 2. Frontend (Next.js Editorial Console)
cd ../frontend
cp .env.example .env.local
npm install
npm run dev
```

Open **`http://localhost:3000`** (auto-hydrates 9 Fortune 500 winter retail/enterprise accounts at `$0` cost) and inspect **`http://127.0.0.1:8000/api/aws/status`** to see live AWS Strands Agents tool registration.

### Serverless AWS Deployment (AWS SAM)
```bash
sam build
sam deploy --guided
```

---

## Testing

```bash
# Deterministic unit tests + icp_config.yaml + AWS Strands tool verification (0 API keys required)
pytest backend/tests/test_signalops.py -k "not live" -v
```

---

## License

MIT — see [LICENSE](LICENSE).
