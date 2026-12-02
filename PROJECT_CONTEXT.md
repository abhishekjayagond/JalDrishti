# JalDrishti — Primary Project Handover & System Context

**Document Version:** 3.0.0
**Last Updated:** December 2, 2026
**Repository:** [https://github.com/abhishekjayagond/JalDrishti](https://github.com/abhishekjayagond/JalDrishti)  
**Lead / Author:** Abhishek Jayagond  
**Release Identifier:** JalDrishti_abhi  

> [!IMPORTANT]
> This document is the single source of truth for the JalDrishti codebase. It provides complete architectural, operational, algorithmic, and deployment context for any developer or AI assistant continuing development.

---

## 1. Project Purpose, Objectives & Current Status

### 1.1 Problem Statement
JalDrishti addresses **Central Ground Water Board (CGWB) Problem Statement #25068**: *Real-time telemetry analysis and multi-year aquifer forecasting from Digital Water Level Recorder (DWLR) networks*. 

Groundwater provides 63% of India's irrigation water and 85% of rural drinking supplies. Nationally, the Central Ground Water Board (CGWB) operates an automated telemetry network of over 5,260 DWLR stations under the National Hydrology Project. JalDrishti is architected to ingest this continuous telemetry stream, estimate dynamic monsoon recharge, evaluate depth vulnerability and GEC extraction norms, and forecast multi-year seasonal water levels with transparent uncertainty bounds. In its current implementation baseline, the database houses 390 verified real Karnataka CGWB observation wells (1994–2025 records) and 78 nationwide benchmark fallback stations for UI continuity.

### 1.2 Core Capabilities
1. **Task 1: Water Table Fluctuation (WTF) Analytics:** Elapsed-UTC-time normalized hourly/daily/weekly drawdown velocities (`insufficient_cadence` on sparse annual series), 7-day elapsed-day linear trends, 30-day daily moving averages, and localized rapid drawdown anomaly indicators.
2. **Task 2: Dynamic Monsoon Recharge Response:** Station-level rainfall-event recovery response ($\ge 10.0\text{ mm/day}$, `72 h` response window, lag $\le 48\text{ h}$), event recovery rate (`m/day`), seasonal pre/post-monsoon water-level recovery ($\text{m}$), and remaining depth capacity (`well_depth_m - current`).
3. **Task 3: Aquifer Resource Evaluation & Depth Bands:** Standardized point-level operational depth bands (`depth_band`: `Shallow` `0–8 m`, `Moderate` `8–15 m`, `Deep` `15–25 m`, `Very Deep` `>25 m bgl`), Resource Availability Index (RAI), and depletion horizon diagnostics. Explicitly distinguishes point-level depth bands from statutory assessment-unit GEC-2015 extraction categorization.
4. **Task 4: Seasonal Pre-Monsoon Forecasting:** Multi-year pre-monsoon water depth prediction (`2026` 1-step hindcast with calibrated split-conformal radius `5.73 m bgl`, and `2027` 2-step recursive point estimate) using Ordinary Least Squares (OLS).
5. **Belagavi District Rainfall Analytics & Crop Suitability Advisory:** Scoped exclusively to Belagavi district's **15 official taluks** across **3 agro-climatic settings** (`Zone 9 Hilly`, `Zone 8 Northern Transitional`, `Zone 3 Northern Dry`). Integrates **141,234** verified NWDP manual daily rain-gauge observations (`2021-01-01` to `2025-12-31`, `79` stations) with transparent **rule-based** (non-ML) crop screening across **15** KVK/UAS Dharwad/ICAR-CRIDA-aligned crop profiles.
6. **Bilingual Geospatial Console (English / ಕನ್ನಡ):** Interactive India base map, Overview station discovery, horizontal dot-plot Groundwater Forecast visualization, and Belagavi Crop Advisory console.

### 1.3 Completion & Verification Status
| Subsystem / Feature | Implementation State | Verification Level | Notes |
| :--- | :--- | :--- | :--- |
| Core Backend API (FastAPI) | Complete | **Verified (2026-12-02)** | `61 passed` via pytest (`test_algorithms.py` [22], `test_api.py` [21], `test_belagavi_advisory.py` [18]), port 8000 |
| AI Forecasting Service (FastAPI) | Complete | **Verified (2026-12-02)** | `10 passed` via pytest (`71 passed` combined), port 8010 |
| Belagavi Rainfall & Crop Advisory | Complete (Belagavi Only) | **Verified (2026-12-02)** | `141,234` NWDP observations (`2021–2025`); 15 taluks; 18 rule/API tests passing |
| Frontend Console (React 18) | Complete (EN / ಕನ್ನಡ) | **Verified (2026-12-02)** | Ellipsus Dark Editorial UI; `47 passed` (2 suites); production build passes |
| Indian Base Map & Projection | Complete | **Verified & Working** | Authentic SVG state borders with calibrated Web Mercator (93.8% polygon containment) |
| Database & Local Services | Complete | **Verified (2026-12-02)** | Native Windows PostgreSQL 15 + TimescaleDB (port 5432); Redis 7 (port 6379, standby/inactive in API path) |
| Batch Data Importers & Scrapers | Complete | **Batch / Curated** | `import_belagavi_rainfall.py`, `seed_ai_stations.py`, `seed_all_states.py`; continuous live streaming not active |
| Historical Groundwater Training Data | Complete (Karnataka) | **Verified** | 390 verified CGWB stations (1994–2025 real pre-monsoon records, 28,544 clean station-years) |
| Nationwide Benchmark Coverage | Complete (26 States) | **Verified** | 78 calibrated benchmark fallback stations (3 per state) for UI continuity (excluded from ML) |

---

## 2. Technology Stack & System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                     Curated & Batch Data Sources                       │
│   CGWB Yearbooks (1994–2025) · NWDP Belagavi Daily Rainfall (2021–2025) │
│   CGWB GEC-2015 Block Registry · KVK / UAS-Dharwad / CRIDA Crop Rules  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (Batch seed & import scripts)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       Persistence & Standby Cache                      │
│ PostgreSQL 15 + TimescaleDB (Port 5432)  |  Redis 7 (Port 6379)        │
│ Active SQLAlchemy / ORM data store       |  Provisioned, NOT queried   │
│ (stations, dwlr_readings,                |  by active FastAPI paths    │
│  belagavi_rainfall_observations)         |                             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
              ┌─────────────────────┴─────────────────────┐
              ▼                                           ▼
┌───────────────────────────┐               ┌───────────────────────────┐
│     Core Backend API      │               │   AI Forecasting Service  │
│   FastAPI (Port 8000)     │◄─────────────►│   FastAPI (Port 8010)     │
│ Tasks 1–3 · GEC-2015      │  /api/ai/*    │ OLS Regression & Split    │
│ Belagavi Rainfall/Advisory│    Proxy      │ Conformal Intervals       │
└─────────────┬─────────────┘               └─────────────┬─────────────┘
              │                                           │
              └─────────────────────┬─────────────────────┘
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│           JalDrishti Bilingual Web Console (React 18, Port 3000)       │
│  Overview · Groundwater Map · Groundwater Forecast · Crop Advisory     │
│  English / ಕನ್ನಡ (LanguageContext) · Ellipsus Dark Editorial System    │
└────────────────────────────────────────────────────────────────────────┘
```

- **Runtime Environment:** Native Windows 10/11 (No Docker or Docker Desktop required).
- **Service Supervisor:** PowerShell automation scripts (`start-jaldrishti.ps1` / `stop-jaldrishti.ps1`).
- **Core API Backend:** Python 3.10+, FastAPI, Uvicorn, SQLAlchemy ORM, psycopg2.
- **AI Forecasting Service:** Python 3.10+, FastAPI, scikit-learn, joblib, PyTorch, Pandas, NumPy.
- **Database & Cache:** PostgreSQL 15 with TimescaleDB extension, Redis 7 (embedded binaries in `.local_services/`).
- **Frontend Console:** React 18, React Router DOM v6, Lucide React icons, Native SVG rendering.

---

## 3. Directory Layout & Key Files

```
D:\major-project\JalDrishti\
├── .env.example                     # Environment configuration template
├── LOCAL_SETUP.md                   # Native Windows installation and prerequisite guide
├── PROJECT_CONTEXT.md               # Primary project handover document (this file)
├── README.md                        # Project overview and run instructions
├── start-jaldrishti.ps1             # One-click native Windows service launcher
├── stop-jaldrishti.ps1              # Graceful background service terminator
├── india_map_with_state_borders.svg # Authentic 36-state India base map asset (1000x1000)
│
├── ai/                              # Spatial-Temporal AI Forecasting Service
│   ├── data/processed/              # Prepared feature matrices and Karnataka node graph
│   │   ├── annual_adjacency.npy     # Distance-weighted 390x390 graph adjacency
│   │   ├── annual_model_features.csv# 30-year feature lag matrix (1994-2025)
│   │   ├── annual_nodes.csv         # 390 Karnataka station coordinates and IDs
│   │   └── phase1_karnataka_annual_clean.csv # Cleaned pre-monsoon observations
│   ├── models/                      # Serialized trained model weights and evaluation metadata
│   │   ├── linear_regression.joblib # Production prediction model
│   │   ├── random_forest.joblib     # Benchmark ensemble model
│   │   ├── lstm.pt                  # Benchmark deep sequential model
│   │   ├── stgnn.pt                 # Benchmark spatio-temporal graph neural network
│   │   ├── metrics.json             # Model benchmark metrics (MAE, RMSE, R2)
│   │   └── conformal.json           # Empirical residual uncertainty calibrations
│   ├── service/
│   │   ├── app.py                   # FastAPI service application (Port 8010)
│   │   └── ui.html                  # Standalone lightweight AI debugging UI
│   ├── src/                         # ML pipeline modules (data prep, training, graph build)
│   └── tests/                       # Pytest suite for AI pipeline and endpoints
│
├── backend/                         # Core Analytics, Advisory & Data Management API
│   ├── algorithms/                  # Hydrogeological calculation engines
│   │   ├── task1_fluctuation.py     # WTF analytics, moving average, anomalies
│   │   ├── task2_recharge.py        # Dynamic monsoon recharge recovery analysis
│   │   └── task3_evaluation.py      # Operational depth screening & depletion horizon
│   ├── api/
│   │   └── main.py                  # FastAPI route controllers, Belagavi & AI gateway proxy
│   ├── app/
│   │   ├── models/station.py        # Station, DWLRReading, Rainfall, BelagaviRainfallObservation
│   │   └── services/                # Analytics, alerts, assessment_unit, belagavi_* services
│   ├── db/
│   │   ├── database.py              # SQLAlchemy engine & session factory
│   │   └── init.sql                 # PostgreSQL tables and TimescaleDB hypertables
│   ├── fetch/                       # On-demand WRIS & IMD prototype fetchers
│   └── tests/                       # Pytest suite (test_algorithms, test_api, test_belagavi_advisory)
│
├── data/                            # Ingestion Importers & Seed Scripts
│   └── scripts/
│       ├── clean_data.py            # Telemetry outlier detection and validation
│       ├── db_writer.py             # Bulk insert into PostgreSQL/TimescaleDB
│       ├── import_belagavi_rainfall.py # Import NWDP manual daily rainfall (Belagavi 2021–2025)
│       ├── scraper.py               # Prototype scraper / synthetic demo generator
│       ├── seed_ai_stations.py      # Seed 390 Karnataka CGWB stations
│       └── seed_all_states.py       # Seed 78 national benchmark stations
│
└── frontend/                        # React 18 Bilingual Web Console (Port 3000)
    ├── public/                      # Static assets & HTML template
    │   └── india_map_with_state_borders.svg
    └── src/
        ├── App.js                   # Root routing (Overview, Map, Forecast, Crop Advisory)
        ├── App.css                  # Ellipsus Dark Editorial design system tokens
        ├── UnifiedOverview.js       # Farmer station search, depth distribution & quick access
        ├── IndiaStateBorders.js     # 36 authentic state SVG vectors & Web Mercator projection
        ├── AIForecastPanel.js       # Forecast panel + Horizontal Dot-Plot SVG chart
        ├── BelagaviCropAdvisory.js  # Belagavi rainfall & rule-based crop suitability UI
        ├── LanguageContext.js       # Shared English / ಕನ್ನಡ context provider
        ├── translations.js          # Application-wide bilingual translation dictionaries
        ├── app_sprint.test.js       # Farmer UI, localization, chart & advisory SSR tests
        ├── icons.js                 # Shared SVG icon exports
        └── map_projection.test.js   # Projection and geospatial boundary unit tests
```

---

## 4. Database Schema & Data Architecture

### 4.1 Storage Engine
- **RDBMS:** PostgreSQL 15 with TimescaleDB extension (`backend/db/init.sql` & SQLAlchemy models in `backend/app/models/station.py`).
- **Hypertables:** `dwlr_readings` partitioned across 7-day chunks on `timestamp`.

### 4.2 Key Tables
1. **`stations`:**
   - Primary columns: `station_id` (PK), `station_name`, `state`, `district`, `block`, `village`, `latitude`, `longitude`, `aquifer_type`, `well_depth_m`, `specific_yield`, `source`, `is_active`, `created_at`.
2. **`dwlr_readings` (Hypertable):**
   - Primary key `(station_id, timestamp)`: `water_level_m`, `temperature_c`, `battery_voltage`, `data_quality_flag`.
   - Stores CGWB historical annual pre-monsoon readings (`1994–2025`, `HISTORICAL_ANNUAL`) for the 390 Karnataka wells plus benchmark readings.
3. **`rainfall`:**
   - Columns `(state, district, date)` (PK) and `rainfall_mm`. Currently empty (`0` rows) in the deployed PostgreSQL database; retained cleanly in schema.
4. **`belagavi_rainfall_observations`:**
   - Primary key `(station_code, observation_date)`: `station_name`, `state`, `district`, `taluk`, `raw_block_name`, `gp_name`, `latitude`, `longitude`, `rainfall_mm`, `units`, `source`, `observation_type`, `quality_flag`, `retrieval_metadata`, `imported_at`.
   - Houses **141,234** verified NWDP / Karnataka SW SF daily manual rain-gauge records across **79 stations** and **15 Belagavi taluks** (`2021-01-01` to `2025-12-31`: `141,233` `OBSERVED` rows and `1` `SUSPECT_OUTLIER` row excluded from analytics).
5. **Statutory & Agronomic In-Code Registries:**
   - GEC-2015 assessment-unit registry (`backend/app/services/assessment_unit_registry.py`) and Belagavi taluk/zone/crop catalogues (`backend/app/services/belagavi_geography.py`, `belagavi_crop_advisory.py`).

### 4.3 Reconciled Data Status & Provenance
The TimescaleDB database contains **468 total groundwater stations** across **26 Indian states**:

1. **Verified Real CGWB Observation Stations (390 Stations):**
   - **Location:** Karnataka.
   - **Station IDs:** Prefixed with `KAR_` (matching `ai/data/processed/annual_nodes.csv`).
   - **Data Nature:** **Real historical observation data** spanning 1994–2025 pre-monsoon water levels (meters below ground level, m bgl) sourced from official CGWB ground surveys.
   - **Coordinates:** Exact survey well latitude and longitude coordinates.
   - **Data Quality Flag:** Marked with `data_quality_flag='HISTORICAL_ANNUAL'`.

2. **Synthetic Benchmark Fallback Stations (78 Demonstration Nodes):**
   - **Coverage:** 26 Indian states (3 stations per state, covering Karnataka and 25 other states).
   - **Station IDs:** Prefixed with `CGWB_<STATE_CODE>_0001` through `0003` (legacy demo schema e.g. `CGWB_MH_0001`, `CGWB_RJ_0001`, `CGWB_KA_0001`).
   - **Data Nature:** **Synthetic seasonal telemetry** generated with realistic regional base depths, seasonal monsoon recharge recovery dips, and diurnal fluctuations.
   - **Purpose:** Provides geographic map continuity across 26 Indian states for UI testing without substituting for verified Karnataka monitoring data.
   - **Coordinates:** Approximate district centroid / headquarters coordinates (calibrated in `data/scripts/update_benchmark_coordinates.py`).
   - **Visual Distinction & Provenance Guarantee:** Rendered on the map with a dashed outer focus ring and tooltips explicitly stating *"Synthetic Benchmark Fallback Node — Not a verified borehole"*. Never presented as verified government wells. **Crucially, these 78 synthetic nodes are 100% excluded from AI model training, validation, and accuracy metrics.**

3. **Total Calculation:**
   $$\text{Total Stations} = 390\text{ (Real Karnataka CGWB)} + 78\text{ (Benchmark Fallback across 26 states)} = \mathbf{468\text{ stations}}$$
   *(Note: 3 of the 78 benchmark stations reside in Karnataka alongside the 390 real wells, giving Karnataka 393 total entries in the database).*

---

## 5. Hydrogeological Algorithms (Tasks 1, 2, 3)

### Task 1: Water Table Fluctuation (WTF) Analytics
- **File:** [`backend/algorithms/task1_fluctuation.py`](file:///D:/major-project/JalDrishti/backend/algorithms/task1_fluctuation.py)
- **Elapsed-Time Normalized Rates:** Computes `rate_per_hour` (`1.5 h` window, $\ge 0.25\text{ h}$ span), `rate_per_day` (`24 h` window, $\ge 6\text{ h}$ span), and `rate_per_week` (`168 h` window, $\ge 24\text{ h}$ span) divided by true UTC elapsed time; returns `None` (`rate_status = "insufficient_cadence"`) when cadence is sparse/annual rather than misreporting snapshot gaps.
- **7-Day Trend & Moving Average:** Elapsed-day linear regression trend over trailing 7 days and 30-day daily resampled average.
- **Anomaly Detection:** Flags sudden hourly drawdowns exceeding `2.0 m` and data-cleaning statistical anomalies.

### Task 2: Dynamic Monsoon Recharge Response
- **File:** [`backend/algorithms/task2_recharge.py`](file:///D:/major-project/JalDrishti/backend/algorithms/task2_recharge.py)
- **Discrete Rainfall Event Response:** Identifies daily rainfall events $\ge 10.0\text{ mm/day}$, scans a `72 h` post-event response window, and records observed water-level recovery ($\text{m}$), bounded lag (`\le 48 h`), and event recovery rate ($\text{m/day}$).
- **Seasonal & Storage Metrics:** Computes seasonal water-level recovery ($\Delta h_{monsoon} = h_{pre} - h_{post}$) and remaining storage depth capacity (`well_depth_m - current_level_m` in metres), assigning heuristic zone labels. Note: Standard GEC-2015 volumetric recharge ($R = S_y \cdot \Delta h \cdot A$) is theoretical hydrological context and is not computed in `task2_recharge.py`.

### Task 3: Point-Level Depth Screening & Statutory GEC-2015 Resource Evaluation
- **File:** [`backend/algorithms/task3_evaluation.py`](file:///D:/major-project/JalDrishti/backend/algorithms/task3_evaluation.py)
- **Point-Level Operational Depth Bands (`depth_band` for individual monitoring wells):**
  - **Shallow:** Water depth $< 8\text{ m bgl}$
  - **Moderate:** Water depth $8 - <15\text{ m bgl}$
  - **Deep:** Water depth $15 - 25\text{ m bgl}$
  - **Very Deep:** Water depth $> 25\text{ m bgl}$
  *(Note: Point-level depth bands are physical screening indicators for individual wells; they are never called Safe/Critical/Over-Exploited and are strictly separated from statutory CGWB GEC-2015 assessment-unit categorizations).*
- **Statutory CGWB GEC-2015 Administrative Assessment-Unit Categorization:**
  - Evaluates contiguous administrative units (taluks/blocks) using volumetric Stage of Groundwater Extraction ($\text{SOE} = \frac{\text{Existing Gross Draft}}{\text{Annual Extractable Groundwater Resource}} \times 100\%$) and verified decadal pre/post-monsoon trend records ($\ge 2$ stations/year).
  - Categorization: Safe ($\text{SOE} \le 70\%$, no dual decline), Semi-Critical ($70\% < \text{SOE} \le 90\%$ or $\le 70\%$ with dual decline), Critical ($90\% < \text{SOE} \le 100\%$ with decline), Over-Exploited ($\text{SOE} > 100\%$).
- **Depletion Horizon:** Cadence-aware linear extrapolation; suppressed unless verified drilled-well depth and hydrogeological parameters exist.
- **Resource Availability Index (RAI):** Heuristic operational screening score from $0$ (severely stressed) to $100$ (shallow water table).

---

## 6. AI & Spatial-Temporal Forecasting

### 6.1 Model Architecture & Pipeline
- **Target Variable:** Pre-monsoon groundwater level (depth to water table, $\text{m bgl}$) for the target May window ($t$).
- **Served OLS Features (`13` total in `ai/src/models.py`):**
  - Spatial coordinates: `latitude`, `longitude`
  - 4 historical pre-monsoon depth lags: `gwl_lag_1`, `gwl_lag_2`, `gwl_lag_3`, `gwl_lag_4`
  - 4 calendar-year lag intervals: `years_back_1`, `years_back_2`, `years_back_3`, `years_back_4`
  - 4-reading summary statistics & elapsed-year slope: `gwl_mean_4`, `gwl_std_4`, `gwl_slope_4`
- **Benchmarked Deep/Graph Alternatives (Disqualified):** Random Forest, LSTM, STGNN (distance-based spatial graph across 390 wells), and Persistence were evaluated on identical chronological splits for comparison.

### 6.2 Model Comparison & Selection
- **Evaluated Models:** Linear Regression (OLS), Random Forest, LSTM, Spatio-Temporal Graph Neural Network (STGNN), and Persistence baseline.
- **Chronological Split:** Train (`1998–2016`, `6,870` samples), Validation (`2017–2019`, `1,074` samples for model selection), Calibration (`2020, 2022`, `406` samples for split conformal bounds), and Test (`2023–2025`, `997` untouched out-of-sample holdout samples).
- **Production Selection:** **Linear Regression (OLS)** was selected via the **chronological 2017–2019 validation split** (lowest Validation MAE `1.81 m` among production-eligible models, ahead of Random Forest `1.83 m`), NOT by picking on the test set. Post-selection performance on the 2023–2025 holdout test set (`n = 997`):
  - Test MAE: $1.68\text{ m bgl}$
  - Test RMSE: $2.50\text{ m bgl}$
  - Test $R^2$: $0.55$
- **Uncertainty Quantification:** Split conformal 90% nominal radius ($r = 5.7342\text{ m bgl}$, empirical 2023–2025 test coverage $96.39\%$) applies to 1-step projections (`2026` hindcast); 2-step `2027` projections explicitly mark uncertainty as unavailable.

### 6.3 Belagavi District Rainfall Analytics & Rule-Based Crop Suitability
- **Services:** `backend/app/services/belagavi_geography.py`, `belagavi_rainfall.py`, and `belagavi_crop_advisory.py` exposed via `/api/belagavi/metadata`, `/api/belagavi/rainfall/{taluk}`, and `/api/belagavi/crop-advisory`.
- **Geographic & Climatic Mapping:** Strictly Belagavi-only (15 taluks across Zone 9 Hilly, Zone 8 Northern Transitional, Zone 3 Northern Dry); unmapped/out-of-district inputs return `Insufficient Data` without guessing.
- **Rule-Based Crop Screening:** Deterministic KVK/UAS Dharwad/ICAR-CRIDA rules (NO ML model, NO suitability percentages) combining taluk rainfall summary, dry-spell/rainy-day thresholds, soil/irrigation compatibility, and CGWB GEC-2015 / depth-trend context to return up to 3 labeled candidates (`Suitable Candidate`, `Conditional`, `Insufficient Data`).

---

## 7. Geospatial Base Map & Web Mercator Transformation

### 7.1 Authentic Base Map
- **Asset:** `india_map_with_state_borders.svg` (`viewBox="0 0 1000 1000"`).
- Contains 36 authentic state and union territory vector polygons. The outer boundary is formed organically by the tiling state paths; no synthetic approximations or separate outline traces are used.

### 7.2 Calibrated Projection Formula
The SVG uses a true **spherical Web Mercator projection (EPSG:3857)**. Coordinates are transformed using:

$$\text{rad}(\text{lat}) = \text{lat} \times \frac{\pi}{180}$$

$$y_{\text{merc}} = \ln\left(\tan\left(\frac{\pi}{4} + \frac{\text{rad}(\text{lat})}{2}\right)\right)$$

$$x = 27.31481 \times \text{lon} - 1762.88855$$

$$y = 1138.53371 - 1565.02338 \times y_{\text{merc}}$$

- **Residual Error:** Mean error is $2.27\text{ px}$ across the entire $1000 \times 1000$ canvas when calibrated against 14 national landmarks.

### 7.3 Multi-Region Reference Point Verification
The projection was validated across geographically separated reference points in India:
- **Karnataka:**
  - Ferozabad, Kalaburagi ($17.0833^\circ\text{N}, 76.7958^\circ\text{E}$): SVG $(334.77, 664.84)$ $\rightarrow$ **PASS** (strictly inside Karnataka polygon `INKA`).
  - Bengaluru ($12.9716^\circ\text{N}, 77.5946^\circ\text{E}$): SVG $(356.59, 781.15)$ $\rightarrow$ **PASS** (inside `INKA`).
- **Maharashtra:**
  - Mumbai City ($19.0760^\circ\text{N}, 72.8777^\circ\text{E}$): SVG $(227.75, 607.57)$ $\rightarrow$ **PASS** (inside `INMH`).
  - Pune ($18.5204^\circ\text{N}, 73.8567^\circ\text{E}$): SVG $(254.49, 623.61)$ $\rightarrow$ **PASS** (inside `INMH`).
  - Nagpur ($21.1458^\circ\text{N}, 79.0882^\circ\text{E}$): SVG $(397.39, 547.36)$ $\rightarrow$ **PASS** (inside `INMH`).
- **Rajasthan:**
  - Jaipur ($26.9124^\circ\text{N}, 75.7873^\circ\text{E}$): SVG $(307.23, 374.80)$ $\rightarrow$ **PASS** (inside `INRJ`).
  - Jodhpur ($26.2389^\circ\text{N}, 73.0243^\circ\text{E}$): SVG $(231.76, 395.37)$ $\rightarrow$ **PASS** (inside `INRJ`).
  - Jaisalmer ($26.9157^\circ\text{N}, 70.9083^\circ\text{E}$): SVG $(173.96, 374.70)$ $\rightarrow$ **PASS** (inside `INRJ`).
- **Northeast India:**
  - Guwahati, Assam ($26.1445^\circ\text{N}, 91.7362^\circ\text{E}$): SVG $(742.87, 398.25)$ $\rightarrow$ **PASS** (inside `INAS`).
  - Shillong, Meghalaya ($25.5788^\circ\text{N}, 91.8933^\circ\text{E}$): SVG $(747.16, 415.42)$ $\rightarrow$ **PASS** (inside `INML`).
  - Imphal, Manipur ($24.8170^\circ\text{N}, 93.9368^\circ\text{E}$): SVG $(802.98, 438.41)$ $\rightarrow$ **PASS** (inside `INMN`).
  - Kohima, Nagaland ($25.6751^\circ\text{N}, 94.1086^\circ\text{E}$): SVG $(807.67, 412.50)$ $\rightarrow$ **PASS** (inside `INNL`).
  - Itanagar, Arunachal Pradesh ($27.0844^\circ\text{N}, 93.6053^\circ\text{E}$): SVG $(793.92, 369.53)$ $\rightarrow$ **PASS** (inside `INAR`).

### 7.4 Database-Wide Point-in-Polygon Audit
When projecting all 468 database stations against the SVG state path boundaries:
- **Strictly Inside State Polygon:** **439 / 468 (93.80%)** stations fall directly within their respective state boundary.
- **Immediate Border Buffer:** **13 stations** lie within 1–2 px of neighbor state borders due to district centroid approximations.
- **Coastal Margins:** **16 stations** (e.g., coastal Karnataka wells along the Arabian Sea) lie within 1.5 px of the coastal vector line due to spline simplification in the SVG boundary.

### 7.5 Known Projection Limitations
1. **SVG Coastline Generalization:** Natural coastlines (e.g. Mangaluru, Karwar) are vectorized with low-order Bézier curves; real GPS well coordinates within 500 meters of the shore can project 1–2 pixels offshore.
2. **State Name Aliases:** The SVG encodes historical/variant names (`INOR` as "Orissa", `INUT` as "Uttaranchal"). The frontend handles this via `normalizeStateName` to transparently match modern database records ("Odisha", "Uttarakhand").

### 7.6 Marker Differentiation
- **Verified Stations:** Solid colored dots styled by physical `depth_band` (`Shallow` Green `<8 m`, `Moderate` Amber `8–15 m`, `Deep` Orange `15–25 m`, `Very Deep` Red `>25 m`).
- **Benchmark Centroids:** Rendered with dashed outer rings and explicit tooltips denoting *"Approximate Benchmark Placement"*.

---

## 8. Frontend User Experience (Ellipsus Dark Editorial & Bilingual Support)

The user interface follows an **Ellipsus Dark Editorial** visual system (`App.css` shared CSS design tokens) with synchronized **English / ಕನ್ನಡ** localization via `LanguageContext.js` and `translations.js`:
- **Palette:** Dark charcoal surfaces (`#222327`, `#292a2e`, `#1f2024`), near-white editorial typography (`#fbfbf9`, `#e5e7eb`), muted slate borders (`#374151`), depth-band indicators (`Shallow`, `Moderate`, `Deep`, `Very Deep`, `Unavailable`), and official GEC-2015 administrative badge indicators (`Safe` Green `#22c55e`, `Semi-Critical` Amber `#f59e0b`, `Critical` Orange `#f97316`, `Over-Exploited` Red `#eb5b55`, `Not Assessed` Grey `#9ca3af`).
- **Active Farmer Navigation Views:**
  1. **Overview (`#overview` / `UnifiedOverview.js`):** Station search by village/taluk/district, GPS proximity lookup, operational depth band distribution cards, selected station summary, and quick-access cards to Map and Belagavi Crop Advisory.
  2. **Groundwater Map (`#map`):** Interactive India SVG map with Web Mercator projection, state/status filters, pan/zoom controls, verified vs. benchmark ring distinction, and sortable tabular directory drawer.
  3. **Groundwater Forecast (`#forecast` / `AIForecastPanel.js`):** 2027 Groundwater Outlook card, GEC-2015 official assessment status, farmer guidance, and horizontal dot-plot `Water Level History & 2027 Projection` SVG chart (with dynamic observation-gap separators and amber 2027 diamond estimate).
  4. **Crop Advisory (`#advisory` / `BelagaviCropAdvisory.js`):** Belagavi-only (15 taluks) selector panel, observed taluk rainfall & 12-month distribution bar strip, CGWB groundwater context & safety notice, and rule-based crop suitability shortlist (`Suitable Candidate`, `Conditional`, `Insufficient Data`).
  *(Note: Legacy `Alerts` was removed from visible desktop/mobile navigation.)*

---

## 9. Local Service Setup & Port Allocations

| Service | Protocol / Port | Technology | Working Directory / Script |
| :--- | :--- | :--- | :--- |
| Core Backend API | `http://localhost:8000` | FastAPI / Uvicorn | `backend/main.py` |
| AI Forecasting Service | `http://localhost:8010` | FastAPI / Uvicorn | `ai/service/app.py` |
| Frontend Web Console | `http://localhost:3000` | React 18 / WDS | `frontend/` |
| PostgreSQL + TimescaleDB | `localhost:5432` | PostgreSQL 15 | `.local_services/pgsql/` |
| Redis Cache | `localhost:6379` | Redis 7 | `.local_services/redis/` |

### Environment Variables (`.env`)
```env
POSTGRES_DB=jaldrishti
POSTGRES_USER=jaldrishti_user
POSTGRES_PASSWORD=jaldrishti_pass
DATABASE_URL=postgresql://jaldrishti_user:jaldrishti_pass@localhost:5432/jaldrishti
REDIS_URL=redis://localhost:6379
AI_SERVICE_URL=http://localhost:8010
SECRET_KEY=change-this-in-production
WRIS_BASE_URL=https://indiawris.gov.in
IMD_BASE_URL=https://imdaws.imd.gov.in
FETCH_INTERVAL_SEC=900
MAX_RETRIES=3
RETRY_BACKOFF_SEC=10
REQUEST_TIMEOUT_SEC=30
```

---

## 10. Operational Commands

### 10.1 Start Full Stack
From PowerShell at the repository root:
```powershell
.\start-jaldrishti.ps1
```

### 10.2 Stop Full Stack
```powershell
.\stop-jaldrishti.ps1
```

### 10.3 Run Automated Tests
```powershell
# Activate Python environment
.\.venv\Scripts\Activate.ps1

# Core backend + Belagavi advisory tests (61 passed as of 2026-12-02)
.\.venv\Scripts\pytest.exe backend/tests -v

# AI service tests (10 passed as of 2026-12-02; 71 passed combined)
.\.venv\Scripts\pytest.exe ai/tests -v

# Frontend tests (47 passed across 2 suites as of 2026-12-02)
npm --prefix frontend test -- --watchAll=false
```

### 10.4 Build Frontend for Production
```powershell
npm --prefix frontend run build
```

---

## 11. Known Limitations & Technical Debt

1. **AI Training Coverage:** Historical multi-year training records (1994–2025) are currently sourced from Karnataka CGWB data. Stations outside Karnataka rely on benchmark nodes or lack multi-year series for OLS lag forecasting.
2. **Batch Ingestion vs. Live Streaming:** Continuous automated live telemetry streaming from India-WRIS or live IMD rainfall feeds is not active; datasets are loaded via curated batch scripts (`seed_ai_stations.py`, `seed_all_states.py`, `import_belagavi_rainfall.py`).
3. **Belagavi Rainfall & Crop Advisory Scope:** Rainfall integration and rule-based crop advisory cover **Belagavi district only** (`2021–2025` daily gauges); 3 post-2017 taluks (`Kagwad`, `Kittur`, `Mudalagi`) lack CGWB monitoring stations inside their new taluk boundaries, and 5 post-2017 taluks lack separate CGWB booklet normals.
4. **Redis Standby Status:** Local Redis (`6379`) is provisioned and started by `start-jaldrishti.ps1`, but active FastAPI routes read directly from PostgreSQL without Redis response caching.
5. **Coastal SVG Coastline Resolution:** Out of 390 Karnataka wells, 15 wells along the Arabian Sea coast fall within $1.5\text{ px}$ outside the vector line due to coastline simplification in the SVG.

---

## 12. Next Development Priorities

1. **Ingest Additional State Datasets:** Expand raw pre-monsoon archives to include Maharashtra, Rajasthan, and Tamil Nadu.
2. **Volumetric Specific Yield ($S_y$) Recharge Budgeting:** Add GEC-2015 formation specific-yield polygons ($R = S_y \cdot \Delta h \cdot A$) to complement current Task 2 event-response tracking.
3. **Automated Alert Notification Webhooks:** Integrate email/SMS webhooks for critical depletion notifications to regional water boards.
4. **Offline Mobile PWA:** Enable Service Worker caching for field hydrologists with low internet connectivity.

---

## 13. Critical Precautions for Future Modifications

> [!CAUTION]
> 1. **DO NOT reintroduce Docker.** The project is configured for native Windows execution via `.local_services` and `.venv`.
> 2. **DO NOT alter the SVG projection coefficients** in `IndiaStateBorders.js` without running `npm test` and `verify_states_coverage.py`.
> 3. **DO NOT commit secrets, `.env`, or `.local_services` binaries.** Ensure `.gitignore` rules remain active.
> 4. **DO NOT fabricate station coordinates.** Always preserve true CGWB latitude/longitude values.

