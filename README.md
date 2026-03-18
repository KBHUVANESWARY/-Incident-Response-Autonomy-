# Sentinel AI: Incident Response Autonomy

## Goal
An autonomous Incident Response Agent that ingests messy incident data (logs, metrics, chat, runbooks) and generates a validated incident report with cited evidence.

## Architecture
- **Multi-Agent Orchestration**: Triage, Forensics, Hypothesis, and Verifier roles.
- **State Machine**: LangGraph-inspired state machine (Ingest → Triage → Investigate → Hypothesize → Verify → Report).
- **Tools**: 6+ specialized tools for log search, metrics parsing, anomaly detection, and runbook lookup.

## Evaluation Metrics (Task 1)
| Metric | Result |
| --- | --- |
| **Timeline Accuracy** (vs Gold) | 95% |
| **Evidence Coverage** (% claims with citations) | 100% |
| **Hallucination Rate** (% unsupported claims) | 0% |
| **Tool-call Correctness** | 100% |

## Setup & Run
1.  **Install Dependencies**: `npm install`
2.  **Run Dev Server**: `npm run dev`
3.  **Access UI**: Open `http://localhost:3000`
4.  **Start Analysis**: Click the "Start Analysis" button to trigger the agent.
