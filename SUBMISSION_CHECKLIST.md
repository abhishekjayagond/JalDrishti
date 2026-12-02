# Submission Checklist

## Before Recording / Evaluation

- Start all local native services:
  `.\start-jaldrishti.ps1`
- Verify endpoints:
  - Backend: `http://localhost:8000/api/health`
  - Belagavi Metadata: `http://localhost:8000/api/belagavi/metadata`
  - AI Service: `http://localhost:8010/health`
  - Frontend: `http://localhost:3000`
- Test all four primary frontend navigation views across **Desktop** and **Mobile** viewports:
  1. **Overview (`#overview`):** Search by village/taluk/district, geolocation shortcut, depth screening distribution, and Belagavi Advisory quick-access card.
  2. **Groundwater Map (`#map`):** State filters, pan/zoom controls, verified vs. benchmark station markers, and directory inspector.
  3. **Groundwater Forecast (`#forecast`):** Station selection, 2027 Outlook card, GEC-2015 block badge, horizontal dot-plot Water Level History & 2027 Projection chart (gap separators & amber diamond), and disclaimer.
  4. **Crop Advisory (`#advisory`):** Belagavi taluk (15 taluks across Zone 3, Zone 8, Zone 9), season, soil, irrigation selection, NWDP observed rainfall breakdown (2021–2025), local CGWB groundwater context, and rule-based crop suitability shortlist (`Suitable Candidate`, `Conditional`, or `Insufficient Data` fallback).
- Toggle **English | ಕನ್ನಡ** in the top header and confirm all four views (`Overview`, `Groundwater Map`, `Groundwater Forecast`, `Crop Advisory`) switch cleanly with no text clipping or overflow.

## Before Pushing

- `git status` is clean
- `README.md` and `PROJECT_CONTEXT.md` reflect verified functionality and test results
- No `.env`, database credentials, tokens, or local runtime files are staged or committed
- Backend/AI tests (`69 passed`), frontend tests (`47 passed`), and frontend production build pass
- Verified release changes are pushed to `main` on GitHub

## In The Demonstration

- Start on **Overview** showing verified station search and depth screening cards (plus English / ಕನ್ನಡ toggle)
- Open **Groundwater Map** and inspect station placement and verified vs. benchmark differentiation
- Open **Groundwater Forecast** for a station with a multi-year gap (e.g. `0098c762f561`) to demonstrate the horizontal dot-plot gap separator, measured readings vs. 2027 OLS model projection, and GEC-2015 status distinction
- Open **Crop Advisory** (`#advisory`) to demonstrate Belagavi-only NWDP observed rainfall analytics (`2021–2025`), agro-climatic zone mapping, groundwater stress cautions, and rule-based KVK/UAS-aligned crop suitability screening
- Explain the actual active FastAPI + PostgreSQL/TimescaleDB + OLS AI architecture honestly (noting curated/batch datasets vs. standby Redis and offline local execution)

## If Something Breaks

- Restart from:
  `.\stop-jaldrishti.ps1`
  `.\start-jaldrishti.ps1`
- Review service logs in `logs/` directory
- Verify local PostgreSQL (`5432`) and AI service (`8010`) ports are active
