# JalDrishti

**Groundwater Telemetry Analytics, GEC-2015 Assessment, and Seasonal Aquifer Forecasting**  
*Central Ground Water Board (CGWB) Problem Statement #25068*

**Author:** Abhishek Jayagond  
**Repository:** https://github.com/abhishekjayagond/JalDrishti

---

## Overview

JalDrishti is a groundwater monitoring and forecasting platform built for Central Ground Water Board (CGWB) Problem Statement #25068. The system processes groundwater level observations from automated Digital Water Level Recorders (DWLR), evaluates aquifer extraction using statutory GEC-2015 guidelines, and forecasts future pre-monsoon water table depths using machine learning.

In India, groundwater accounts for roughly 63% of net irrigated agriculture and 85% of rural drinking water supplies. In many agricultural regions, pumping heavily outpaces seasonal monsoon recharge, causing steady water table depletion. Under the National Hydrology Project, the CGWB has deployed over 5,260 automated DWLR stations across the country. While this network provides regular water-level observations, turning raw sensor readings into practical guidance requires reliable data pipelines, statutory accounting, and interpretable forecasting models.

JalDrishti was built to address these challenges. It currently runs on a verified baseline of 390 long-term Karnataka CGWB observation wells (covering 32 years of pre-monsoon records from 1994 to 2025; 28,544 validated station-years) along with 78 nationwide benchmark stations across 26 states for interface continuity.

---

## What the System Does

JalDrishti organizes groundwater analytics into four core tasks:

### 1. Water Table Fluctuation Analytics (Task 1)
- Computes elapsed-UTC-time normalized water-level change velocities (`rate_per_hour`, `rate_per_day`, `rate_per_week`) and 7-day elapsed-day linear regression trends alongside 30-day daily moving averages and $3\sigma$ / sudden-drop anomaly alerts.
- Enforces minimum observation span requirements (`rate_status = "insufficient_cadence"` with `None` rates on sparse annual records) rather than misreporting snapshot gaps as sub-daily rates.
- Maps monitoring stations across India using an accurate vector-based base map with official state boundaries.

### 2. Dynamic Monsoon Recharge Estimation (Task 2)
- Evaluates station-level groundwater response to precipitation events using discrete daily rainfall thresholds ($\ge 10.0\text{ mm/day}$) and a `72 h` response window (lag capped at `48 h`) to report observed water-level recovery ($\text{m}$) and event recovery rate ($\text{m/day}$).
- Computes seasonal water level recovery ($\Delta h_{monsoon} = h_{pre} - h_{post}$ in metres) and remaining storage capacity (`well_depth_m - current_level_m` in metres), identifying stations with minimal or negative recovery.
- *Note:* Task 2 measures empirical water-table response rather than computing volumetric aquifer recharge ($R = S_y \cdot \Delta h \cdot A$) directly from formation specific yield. Statutory block-scale extraction evaluation is handled separately under Task 3.

### 3. Aquifer Assessment & Statutory GEC-2015 Categorization (Task 3)
- **Official GEC-2015 Administrative Categorization:**
  Evaluates administrative blocks or taluks strictly using the volumetric Stage of Groundwater Extraction (SOE):
  $$\text{SOE (\%)} = \left( \frac{\text{Current Annual Groundwater Extraction for All Uses}}{\text{Net Annual Groundwater Availability}} \right) \times 100\%$$
  The official statutory categories are:
  - **Safe:** $\text{SOE} \le 70\%$
  - **Semi-Critical:** $70\% < \text{SOE} \le 90\%$
  - **Critical:** $90\% < \text{SOE} \le 100\%$
  - **Over-Exploited:** $\text{SOE} > 100\%$
- **Scientific Integrity Rule:** Water table trends provide advisory context on whether water levels are deepening or recovering, but they **never overwrite official statutory SOE categories**. If extraction data is missing or unverified, the system marks the unit as `unassessed` rather than assuming a category.
- **Operational Point-Level Depth Bands (`depth_band`):**
  Separate from statutory GEC-2015 assessment, the API and interface classify individual monitoring-well depth observations and projections into physical `depth_band` categories (`Shallow`, `Moderate`, `Deep`, `Very Deep`, `Unavailable`):
  - **Shallow** (`0–8 m bgl`): Water table near the surface.
  - **Moderate** (`8–15 m bgl`): Moderate depth below ground level.
  - **Deep** (`15–25 m bgl`): Deep water table.
  - **Very Deep** (`>25 m bgl`): Very deep water table.
  *(These depth bands are physical point-level labels for individual monitoring wells. They are never labeled as official GEC-2015 categories and do not provide pump-selection or borewell-yield recommendations.)*
- **Statistical Trend Diagnostics:**
  - Hamed & Rao (1998) Modified Mann-Kendall test to account for autocorrelation in hydrological series.
  - Sen's slope estimator with Gilbert (1987) 95% confidence intervals and tied-rank adjustments.
  - Evaluation against the CGWB guideline threshold range ($0.10–0.20\text{ m/year}$).

### 4. Seasonal Machine Learning Forecasting (Task 4)
- Forecasts future pre-monsoon water table depths (in metres below ground level) for the upcoming May measurement window.
- Trained on 390 long-history Karnataka observation wells spanning 1994 to 2025.
- Uses a strict 4-way chronological split to prevent temporal data leakage:
  - **Training (1998–2016, 6,870 samples):** Fits model weights and scalers.
  - **Validation (2017–2019, 1,074 samples):** Used for candidate model evaluation and selection.
  - **Calibration (2020, 2022, 406 samples):** Used strictly to calibrate conformal uncertainty intervals.
  - **Test (2023–2025, 997 samples):** Untouched out-of-sample holdout evaluation performed after model selection.
- Evaluated across candidate models on the chronological validation split (`2017–2019`), where **Linear Regression (OLS)** achieved the lowest Validation MAE (**1.81 m bgl** vs. Random Forest **1.83 m bgl**) among production-eligible models and was selected before final holdout testing. On the unseen `2023–2025` test set, the selected model achieved:
  - Test RMSE: **2.50 m bgl**
  - Test MAE: **1.68 m bgl**
  - Test $R^2$: **0.55**
- **Conformal Prediction:** Uses split conformal inference to calculate a distribution-free uncertainty interval ($r = 5.73\text{ m bgl}$) at 90% nominal confidence, achieving 96.39% empirical coverage across the 2023–2025 test set.
- **Forecast Horizons:** Pre-monsoon 2026 is evaluated as a single-step hindcast from 2025 data (with calibrated uncertainty). Pre-monsoon 2027 is a multi-step recursive projection; uncertainty is designated as unavailable to avoid false statistical precision. The frontend renders historical years alongside the 2027 estimate as a horizontal dot plot with explicit observation-gap separators rather than interpolating missing years.

### 5. Belagavi District Rainfall Analytics & Crop Suitability Advisory (Final Phase)
- **Belagavi-Only Geographic Scope:** Strictly limited to the **15 official taluks of Belagavi district, Karnataka** across three agro-climatic settings (UAS Dharwad / NARP mapping):
  - **Hilly Region (Zone 9):** `Khanapur`.
  - **Northern Transitional Region (Zone 8):** `Belagavi`, `Bailhongal`, `Chikkodi`, `Hukkeri`, plus post-2017 taluks `Kittur` (carved from Bailhongal) and `Nippani` (carved from Chikkodi).
  - **Northern Dry Region (Zone 3):** `Athani`, `Gokak`, `Raibag`, `Ramdurg`, `Saundatti`, plus post-2017 taluks `Kagwad` (carved from Athani), `Mudalagi` (carved from Gokak), and `Yaragatti` (carved from Saundatti).
- **Verified Observed Rainfall Analytics (`belagavi_rainfall_observations`):**
  - Integrates **141,234** daily manual rain-gauge records (`2021-01-01` to `2025-12-31`) across **79 stations** from the National Water Data Portal (NWDP / NWIC — Karnataka SW SF) via `data/scripts/import_belagavi_rainfall.py` (`141,233` `OBSERVED` records and `1` flagged `SUSPECT_OUTLIER` excluded from aggregates).
  - Computes seasonal totals (`Kharif` Jun–Sep, `Rabi` Oct–Feb, `Summer` Mar–May), monthly totals, rainy days ($\ge 2.5\text{ mm}$), longest consecutive dry spells, and comparisons against published CGWB Booklet normals (available for the 10 pre-2017 taluks) and observed 2021–2025 means. Missing observations are never converted to zero.
- **Transparent Rule-Based Crop Suitability Screening (Not ML):**
  - Evaluates taluk, agro-climatic zone, growing season, soil group, irrigation source, observed taluk rainfall, and CGWB GEC-2015 / groundwater depth trend context across **15** KVK/UAS Dharwad/ICAR-CRIDA-aligned crop profiles using explicit categorical rules (`Suitable Candidate`, `Conditional`, or `Insufficient Data` — capped at 3 candidates, with **no** suitability percentages or ML crop yield model).
  - Provides advisory screening guidance only (not a farm-specific guarantee) and advises verification with KLE KVK Mattikoppa, ICAR-BIRDS KVK Tukkanatti, or local Raita Samparka Kendras before sowing.

---

## Why Linear Regression?

During development, five approaches were trained on 1998–2016 data and ranked on the chronological **2017–2019 validation split** ($n = 1,074$) to determine production selection, then evaluated on the **997-sample unseen test holdout (2023–2025)**:

| Model | Val MAE (m) | Test MAE (m) | Test RMSE (m) | Test $R^2$ | Status | Selection & Practical Rationale |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Linear Regression (OLS)** | **1.81** | **1.68** | **2.50** | **0.55** | **Selected** | **Lowest validation MAE among eligible models; deterministic; transparent feature weights.** |
| **Random Forest Regressor** | 1.83 | 1.77 | 2.57 | 0.52 | Eligible | Slightly higher validation MAE; cannot extrapolate continuous deepening trends. |
| **LSTM (Deep Recurrent)** | 1.80 | 1.68 | 2.44 | 0.57 | Disqualified | Annual series have only ~25 steps (sequence starvation); missing year 2021 required artificial imputation; high parameter initialization variance. |
| **STGNN (Graph Neural Net)** | 2.60 | 2.49 | 3.20 | 0.26 | Disqualified | Wells are 15–40 km apart across fractured bedrock; distance-based graph edges fabricated connections across impermeable barriers; spatial over-smoothing. |
| **Persistence Baseline ($y_t = y_{t-1}$)** | 2.12 | 2.16 | 3.25 | 0.24 | Disqualified | Simple benchmark verifying that learned models outperform copying the last reading. |

The served Linear Regression model uses 13 features: `latitude`, `longitude`, 4 historical pre-monsoon depth lags (`gwl_lag_1` to `gwl_lag_4`), 4 actual calendar-year lag intervals (`years_back_1` to `years_back_4`, handling missing observation years such as 2021 without synthetic imputation), 4-reading rolling mean (`gwl_mean_4`), standard deviation (`gwl_std_4`), and calendar-time slope (`gwl_slope_4`). It matches or outperforms complex alternatives on unseen data while running in less than 1 ms and offering full physical explainability.

---

## System Architecture

```mermaid
flowchart TD
    subgraph Data_Layer ["Data & Persistence Layer"]
        D1["CGWB 390 Wells (1994-2025)\n+ 78 Benchmark Centroids"] --> DB[("PostgreSQL 15 + TimescaleDB\nPort 5432\nstations · dwlr_readings\nbelagavi_rainfall_observations")]
        D2["NWDP Belagavi Daily Rainfall\n79 Stations (2021-2025)\nimport_belagavi_rainfall.py"] --> DB
        D3["CGWB / KVK / UAS-Dharwad\nStatutory & Crop Rule Registries"] --> API
        RD[("Redis Local Service\nPort 6379 — Provisioned,\nInactive in Active API Path")]
    end

    subgraph Service_Layer ["Backend & AI Services"]
        DB <--> API["FastAPI Core Backend (Port 8000)\nTasks 1-3 · GEC-2015 · Belagavi Advisory · /api/ai Proxy"]
        API <--> AI["FastAPI AI Service (Port 8010)\nOLS Regression & Conformal Intervals"]
    end

    subgraph Presentation_Layer ["Bilingual React Frontend (EN / ಕನ್ನಡ)"]
        API <--> UI["React 18 SPA (Port 3000)\nOverview · Groundwater Map\nGroundwater Forecast · Crop Advisory"]
        AI <--> UI
    end
```

---

## Technology Stack

- **Frontend:** React 18 (Ellipsus Dark Editorial UI, bilingual English / ಕನ್ನಡ localization via shared `LanguageContext`), custom SVG maps and horizontal dot-plot charts.
- **Backend APIs:** Python 3.10+, FastAPI, Uvicorn, SQLAlchemy ORM, and Pydantic validation.
- **Database:** PostgreSQL 15 with TimescaleDB extension (`stations`, `dwlr_readings` hypertable, `belagavi_rainfall_observations`, and `rainfall`).
- **Cache Service:** Redis 7 (`.local_services/redis/`, configured via `REDIS_URL`). Currently provisioned as standby infrastructure and launched by `start-jaldrishti.ps1`, but **not active in the current FastAPI API data path** (endpoints query PostgreSQL directly via SQLAlchemy).
- **Machine Learning:** Scikit-Learn, NumPy, SciPy, Joblib.
- **Process Orchestration:** PowerShell launch scripts (`start-jaldrishti.ps1`, `stop-jaldrishti.ps1`).

---

## Quick Start (Windows)

### Prerequisites
- Windows 10 or 11 (64-bit)
- Python 3.10 or 3.11 installed and added to PATH
- Node.js 18.x or 20.x LTS with npm
- Git for Windows
- Local PostgreSQL 15 and Redis binaries placed in `.local_services/`

### Starting the Application
Open a PowerShell terminal in the repository root and run:

```powershell
.\start-jaldrishti.ps1
```

This script:
1. Checks the Python virtual environment and Node.js runtime.
2. Starts local PostgreSQL (TimescaleDB) on port 5432.
3. Starts local Redis on port 6379.
4. Starts the FastAPI Core Backend on `http://localhost:8000`.
5. Starts the FastAPI AI Forecasting Service on `http://localhost:8010`.
6. Starts the React development server on `http://localhost:3000`.
7. Opens the web console in your default browser once services respond.

### Stopping the Application
To shut down all running background services:

```powershell
.\stop-jaldrishti.ps1
```

---

## Testing & Verification

The project includes automated tests for each layer of the application:

```powershell
# 1. Backend and hydrogeological algorithm tests
.\.venv\Scripts\python.exe -m pytest backend/tests

# 2. Machine learning and forecasting pipeline tests
.\.venv\Scripts\python.exe -m pytest ai/tests

# 3. Frontend component tests
npm test --prefix frontend -- --watchAll=false

# 4. Frontend production build verification
npm run build --prefix frontend

# 5. Monte Carlo statistical trend simulation validation (1,000 iterations across 6 scenarios)
.\.venv\Scripts\python.exe backend/algorithms/validate_trend_simulations.py
```

### Verified Test Results (Verified December 2, 2026)
- **Backend Tests (`backend/tests/`):** **61 passed** with PostgreSQL active on port 5432 (`22` algorithm tests in `test_algorithms.py`, `21` API & GEC-2015 integration tests in `test_api.py`, and `18` Belagavi rainfall & crop-advisory tests in `test_belagavi_advisory.py`).
- **AI Tests (`ai/tests/`):** **10 passed** (`71 passed` total when run together via `.\.venv\Scripts\pytest.exe ai/tests backend/tests -v`).
- **Frontend Tests:** **47 passed** across 2 suites (`app_sprint.test.js` and `map_projection.test.js`).
- **Production Build:** Compiled cleanly (`main.6c92d798.js` 170.45 kB, `main.5e67b9e6.css` 10.19 kB gzipped).
- **Monte Carlo Simulations (prior baseline verification):** All 6 benchmark scenarios validated (Scenario 1 Null Type-I error: 0.0460; Scenario 2 Power: 100%; Scenario 3 Negative trend: 100% below guideline; Scenario 4 Autocorrelation: Type-I error 0.1400 vs 0.1430; Scenario 5 Tied ranks: 98.3% coverage; Scenario 6 Missing years: continuous-time Type-I error 0.0420).

---

## REST API Summary

| Endpoint | Method | Purpose |
| :--- | :---: | :--- |
| `/api/health` | `GET` | Core backend health check and service status |
| `/api/stations` | `GET` | Station list with optional state/district filters |
| `/api/stations/{station_id}` | `GET` | Station metadata and historical readings |
| `/api/task1/{station_id}` | `GET` | Water table fluctuation metrics and drawdown velocity |
| `/api/task2/{station_id}` | `GET` | Monsoon recharge response estimate |
| `/api/task3/{station_id}` | `GET` | Station depth screening and exploratory indicators |
| `/api/gec/assessment-unit/{block_name}` | `GET` | Official GEC-2015 assessment unit evaluation and SOE |
| `/api/gec/assessment-units` | `GET` | List of statutory administrative assessment units |
| `/api/ai/forecast/{station_id}` | `GET` | Pre-monsoon water depth forecast (2026 hindcast & 2027 estimate) |
| `/api/ai/metrics` | `GET` | Audited model evaluation metrics and split details |
| `/api/belagavi/metadata` | `GET` | Supported Belagavi taluks (15), agro-climatic zones, and advisory options |
| `/api/belagavi/rainfall/{taluk}` | `GET` | Observed daily/monthly/seasonal rainfall analytics for a Belagavi taluk |
| `/api/belagavi/crop-advisory` | `GET` | Rule-based Belagavi crop suitability and water advisory |

---

## Data Provenance & Current Scope

- **Measured Groundwater Observations:** 390 verified observation wells in Karnataka extracted from official CGWB yearbooks (*"Pre-monsoon Water Level Data 1994–2025"*), providing 28,544 validated station-years, alongside 78 national benchmark nodes across 26 states for interface continuity (excluded from ML training).
- **Verified Observed Rainfall (Belagavi):** 141,234 daily manual rain-gauge records (`2021-01-01` to `2025-12-31`, 79 stations across all 15 Belagavi taluks) imported from NWDP/NWIC into `belagavi_rainfall_observations`. The legacy `rainfall` table (`(state, district, date)`) holds `0` rows, and automated continuous live India-WRIS/IMD streaming or live rainfall forecasting is not active in the current deployment.
- **Groundwater Forecasts:** 2026 retrospective hindcasts (with calibrated split-conformal bounds) and 2027 recursive estimates generated by the OLS linear regression service (`/api/ai/forecast/{station_id}`), explicitly separated from measured readings.
- **Rule-Based Crop Suitability Advisory:** Strictly scoped to **Belagavi district (15 taluks)** using KVK / UAS Dharwad / ICAR-CRIDA agronomic rules combined with observed taluk rainfall and local CGWB groundwater context. Advisories are screening guidance only, not guaranteed farm-specific crop yields or borewell water availability.

---

## License & Author

- **Project:** JalDrishti  
- **Author:** Abhishek Jayagond  
- **Repository:** https://github.com/abhishekjayagond/JalDrishti  
- **License:** [MIT License](./LICENSE)  
- **Copyright:** (c) 2026 Abhishek Jayagond. All Rights Reserved.
