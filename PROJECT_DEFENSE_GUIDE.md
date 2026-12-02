# JalDrishti — Comprehensive Technical Defense Guide & System Manual

**Project Title:** JalDrishti — Groundwater Analytics, GEC-2015 Assessment, Rainfall Integration & Forecasting

**Author / Candidate:** Abhishek Jayagond  
**Repository:** [https://github.com/abhishekjayagond/JalDrishti](https://github.com/abhishekjayagond/JalDrishti)  
**Target Platform:** Native Windows 10/11 (Python 3.10/3.11, Node.js v18/v20, PostgreSQL 15 + TimescaleDB, Redis)  
**Academic / Viva Reference:** Comprehensive Project Viva & Defense Manual  

---

## Executive Summary

JalDrishti is a hydroinformatics and predictive analytics platform developed in alignment with Central Ground Water Board (CGWB) Problem Statement #25068. It analyses curated historical CGWB groundwater observations and supports batch-based data ingestion rather than continuous live telemetry streaming. The platform provides groundwater fluctuation and rainfall-event response analytics, statutory Ground Water Estimation Committee (GEC-2015) assessment support, non-parametric trend analysis, and machine-learning-based pre-monsoon groundwater-depth projections. Its retrospective single-step 2026 hindcast has a calibrated split-conformal uncertainty radius of approximately ±5.73 m bgl. The recursive 2027 future projection is provided as a point estimate because calibrated multi-step uncertainty is unavailable. The rainfall analytics and rule-based crop suitability advisory are specifically scoped to Belagavi district, Karnataka.

---

## Table of Contents
1. [Project Overview & National Groundwater Context](#1-project-overview--national-groundwater-context)
2. [Problem Statement & Scientific Motivation](#2-problem-statement--scientific-motivation)
3. [Complete System Architecture](#3-complete-system-architecture)
4. [Technology Stack & Architectural Rationale](#4-technology-stack--architectural-rationale)
5. [Data Sources, Provenance & Preprocessing](#5-data-sources-provenance--preprocessing)
6. [Hydrological & Statistical Methodology](#6-hydrological--statistical-methodology)
7. [Machine Learning Architecture & Why Linear Regression](#7-machine-learning-architecture--why-linear-regression)
8. [Model Training, Evaluation & Conformal Uncertainty](#8-model-training-evaluation--conformal-uncertainty)
9. [Database Design & TimescaleDB Optimization](#9-database-design--timescaledb-optimization)
10. [REST API Architecture & Endpoint Reference](#10-rest-api-architecture--endpoint-reference)
11. [Frontend Engineering & Farmer-Centric UX Design](#11-frontend-engineering--farmer-centric-ux-design)
12. [Security, Configuration & Operational Reliability](#12-security-configuration--operational-reliability)
13. [Installation & Native Windows Execution Guide](#13-installation--native-windows-execution-guide)
14. [Testing, Quality Assurance & Verification Protocols](#14-testing-quality-assurance--verification-protocols)
15. [Scientific Limitations & Future Roadmap](#15-scientific-limitations--future-roadmap)

---

## 1. Project Overview & National Groundwater Context

### 1.1 The Indian Hydrogeological Context
India is the largest extractor of groundwater globally, abstracting an estimated **245 billion cubic meters (BCM)** annually according to CGWB national compilations. Groundwater accounts for:
- **63% of India's total net irrigated agriculture area**, sustaining national grain production.
- **85% of rural domestic drinking water supplies**, serving over 800 million citizens.
- **50% of urban water supply systems**, experiencing severe stress during summer pre-monsoon months.

In vast regions of peninsular hard-rock aquifers (Karnataka, Maharashtra, Andhra Pradesh, Tamil Nadu) and northwestern alluvial plains (Punjab, Haryana, Rajasthan), agricultural pumping heavily outpaces natural rainfall recharge. The depletion of water tables has forced deeper drilling, increased pumping energy costs, mobilized mineral contaminants (fluoride, arsenic, and high salinity in specific geological pockets), and reduced baseflows in seasonal river systems.

### 1.2 Administrative & Statutory Framework
Groundwater in India is assessed according to methodologies established by the **Ground Water Resource Estimation Committee (GEC)**, with the current statutory standard being **GEC-2015**. The Central Ground Water Board (CGWB) under the Ministry of Jal Shakti evaluates over 7,000 assessment units (blocks, taluks, mandals, and watersheds) across the nation.

JalDrishti translates hydrogeological assessments and sensor observations into an operational decision-support tool serving two distinct user personas:
1. **Government Hydrologists & District Water Officers:** Granular volumetric budgets, Modified Mann-Kendall trend metrics, Sen's slope velocities, and statutory GEC-2015 compliance metrics.
2. **Farmers & Agricultural Operators:** Intuitive, clear forecasts of water table depths (in meters below ground level), operational depth screening tiers, and seasonal water table change indicators.

---

## 2. Problem Statement & Scientific Motivation

### 2.1 The Legacy Telemetry Deficit
Historically, groundwater monitoring in India relied on manual water-level tape measurements in open dug wells four times a year (Pre-monsoon May, Post-monsoon November, Monsoon August, and Post-rabi January). This manual paradigm suffered from:
- **Temporal aliasing:** Sudden pumping drawdown events, peak monsoon recharge surges, and localized water harvesting impacts went largely unrecorded.
- **Human transcription errors & sensor lag:** Paper logs took months to reach regional CGWB offices, delaying drought mitigation declarations.
- **Absence of predictive intelligence:** Official reports were retrospective historical summaries published 1–2 years after field collection.

### 2.2 The DWLR Revolution & Its Data Science Challenges
Under the World Bank-aided **National Hydrology Project (NHP)**, CGWB has deployed over **5,260 automated Digital Water Level Recorders (DWLR)** equipped with hydrostatic pressure transducers and cellular (4G/GPRS) or satellite telemetry modems. While telemetry provides frequent water-level readings, it introduces distinct algorithmic challenges:
1. **Sensor drift & barometric pressure noise:** Submersible transducers require barometric compensation and outlier filtration.
2. **Missing calendar intervals:** Field coverage gaps and hardware servicing cause non-uniform, irregular sampling sequences (such as the missing pre-monsoon measurement period for calendar year `2021` in the available CGWB dataset).
3. **Complex multi-year trend detection:** Hydrogeological series exhibit strong seasonal autocorrelation, rendering standard linear regression or ordinary Mann-Kendall tests susceptible to inflated Type-I error rates (false positives).
4. **Hydrological nonstationarity:** Climate variability, shifting monsoon onset windows, and agricultural borewell expansion complicate assumptions of stationary identical distributions.

---

## 3. Complete System Architecture

JalDrishti is designed as a distributed, service-oriented architecture optimized for sensor ingestion, structured storage, and clear user presentation.

### 3.1 Architectural Flow Diagram (Mermaid)

```mermaid
flowchart TD
    subgraph Data_Layer ["Data Ingestion & Persistence Layer"]
        A1["CGWB 390 Verified Wells (1994-2025)\n+ 78 Benchmark Centroids"] --> C1[("PostgreSQL 15 + TimescaleDB\nPort 5432\nstations · dwlr_readings\nbelagavi_rainfall_observations")]
        A2["NWDP Belagavi Daily Rainfall\n79 Stations · 15 Taluks (2021-2025)"] --> C1
        C2[("Redis Local Service\nPort 6379 — Provisioned,\nInactive in Active API Path")]
    end

    subgraph Backend_Services ["Backend Application Services"]
        C1 <--> D1["FastAPI Core Backend (Port 8000)\nTasks 1-3 · GEC-2015 · Belagavi Advisory"]
        D1 <--> D2["FastAPI AI Service (Port 8010)\nOLS Linear Regression & Conformal Inference"]
    end

    subgraph Frontend_App ["Bilingual Frontend Console (EN / ಕನ್ನಡ)"]
        D1 <--> F1["React 18 Single Page Application\n(Port 3000)"]
        F1 --> G1["Overview & Depth Screening Cards"]
        F1 --> G2["Groundwater Map\n(Web Mercator State SVG)"]
        F1 --> G3["Groundwater Forecast\n(Horizontal Dot Plot & 2027 Diamond)"]
        F1 --> G4["Belagavi Crop & Water Advisory\n(15 Taluks · Rule-Based Screening)"]
    end
```

### 3.2 Service Inventory & Operational Scope
- **Core Backend Service (FastAPI — Port 8000):** Serves station metadata, telemetry queries, historical time-series retrieval, Task 1 water table fluctuation analytics, Task 2 rainfall recharge estimation, and Task 3 statutory GEC-2015 unit evaluations.
- **AI Forecasting Microservice (FastAPI — Port 8010):** Independent analytical microservice running Scikit-Learn regression pipelines, conformal calibration lookups, and multi-horizon autoregressive projections.
- **Primary Database (PostgreSQL 15 + TimescaleDB — Port 5432):** Houses relational metadata (stations, aquifers, administrative boundaries) and partitioned time-series hypertables (`dwlr_readings`).
- **Cache Engine (Redis — Port 6379):** Provisioned and configured in `.env`/`config.py`. In the current implementation, API endpoints query PostgreSQL directly via SQLAlchemy; Redis is provisioned as an integrated infrastructure service prepared for horizontal scaling.
- **Frontend Console (React 18 — Port 3000):** Clean, accessible user interface built without heavyweight UI libraries, utilizing standard CSS variables, responsive SVG graphics, and Web Mercator geospatial transformations.

---

## 4. Technology Stack & Architectural Rationale

### 4.1 Technology Matrix
| Component | Technology Selected | Alternatives Evaluated | Rationale & Trade-offs |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | **React 18 (SPA)** | Vue, Angular, Next.js | Component-driven architecture, virtual DOM reconciliation, and broad ecosystem compatibility without server-side rendering complexity. |
| **Styling & Visualization** | **Pure CSS & Native SVG** | Chart.js, Recharts, D3.js | Eliminates large bundle bloat; provides direct mathematical control over SVG viewports, downward groundwater physical axes, and responsive margin buffers. |
| **Backend API Engine** | **FastAPI (Python 3.10+)** | Django, Flask, Express.js | Native asynchronous (`async`/`await`) concurrency, automatic OpenAPI/Swagger schema generation, Pydantic type validation, and high JSON throughput. |
| **AI / Scientific Stack** | **NumPy, SciPy, Scikit-Learn** | PyTorch, TensorFlow | Optimal for tabular hydrological time series; zero GPU dependencies; fully deterministic and reproducible across diverse hardware. |
| **Primary Database** | **PostgreSQL 15 + TimescaleDB** | MongoDB, InfluxDB | ACID transactional relational integrity for station metadata coupled with automated hypertable partitioning and analytical chunk management for time-series readings. |
| **Process Orchestration** | **Native Windows PowerShell** | Docker Compose, Vagrant | Direct OS-level execution with zero hypervisor overhead, full offline capability, and low system resource overhead. |

### 4.2 Native Windows Runtime Rationale
JalDrishti is designed to execute directly on native Windows:
1. **Direct Windows Process Execution:** Runs directly in Windows PowerShell using a local Python virtual environment (`.venv`), Node.js, and portable local binaries in `.local_services/`.
2. **Zero Docker/WSL2 Virtualization Requirement:** Eliminates the requirement for Docker Desktop, Hyper-V configuration, or Linux virtual machine allocation on evaluation machines, ensuring the system can run on standard university laptops.
3. **Streamlined Local Debugging:** Enables direct code debugging and process inspection with standard IDEs (VS Code) without container attachment friction.
4. **Offline Capability:** The system executes completely offline during university evaluations without pulling remote container images from external registries.
5. **Redis Service Role:** Redis is provisioned in `.local_services/redis/` and configured in `.env`/`config.py` (`REDIS_URL = "redis://localhost:6379"`). Application endpoints currently query PostgreSQL/TimescaleDB via SQLAlchemy; Redis is provisioned as an integrated infrastructure service prepared for horizontal scaling.

---

## 5. Data Sources, Provenance & Preprocessing

### 5.1 Groundwater Level Datasets & Provenance
JalDrishti maintains strict scientific honesty regarding data provenance:
1. **Verified Real Karnataka Observation Wells (390 Stations):** Extracted directly from official CGWB published hydrological yearbooks (*"Pre-monsoon Water Level Data 1994–2025"*). Contains **28,579 raw records** cleaned to **28,544 validated station-years** across all 31 Karnataka districts (e.g., Bagalkote, Belagavi, Bengaluru Rural, Ballari, Mysuru).
2. **Nationwide Benchmark Fallback Grid (78 Centroids):** 3 scientifically calibrated reference stations per Indian state/UT (covering 26 states) providing geographical continuity and realistic baseline values for the interactive national map while awaiting additional state DWLR ingestion.
3. **Live Telemetry & API Scope:** Real-time automated continuous streaming from India-WRIS and live IMD APIs represents a target architectural capability; scraper modules (`backend/fetch/`, `data/scripts/`) provide on-demand batch ingestion with local sample fallback.

### 5.2 Rainfall Data Provenance
1. **Verified Belagavi District Daily Rainfall (`belagavi_rainfall_observations`):** Sourced from the **National Water Data Portal (NWDP / NWIC, Ministry of Jal Shakti — Karnataka Surface Water / WRD Manual Daily Rainfall)** via `data/scripts/import_belagavi_rainfall.py`. Covers **141,234** station-day records (`2021-01-01` to `2025-12-31`) across **79 gauges** and all **15 official Belagavi taluks** (`141,233` `OBSERVED` records and `1` `SUSPECT_OUTLIER` excluded from aggregates). Missing observations are preserved as gaps and never zero-filled.
2. **Legacy IMD Gridded / Prototype Schema:** The `rainfall` schema supports state/district daily totals (`backend/fetch/fetch_rainfall.py`), while the live PostgreSQL table currently contains `0` rows because active operational rainfall analytics in this release focus exclusively on the verified Belagavi gauge dataset.

### 5.3 Preprocessing & Quality Assurance Pipeline
- **Outlier Elimination:** Extreme values outside physical plausibility ($depth < 0\text{ m}$ or $depth > 300\text{ m bgl}$) are flagged and filtered.
- **Calendar Alignment:** Water table depths measured between May 1 and May 31 are assigned to the statutory Pre-Monsoon measurement window.
- **Missing Year 2021 Handling:** Calendar year `2021` has no pre-monsoon measurements in the available CGWB dataset. Rather than fabricating synthetic data or interpolating across non-stationary drought conditions, JalDrishti's feature pipeline explicitly tracks calendar-year intervals (`years_back_1` to `years_back_4`) and calculates `gwl_slope_4` over actual elapsed time ($t_i - t_{i-4}$), preserving mathematical validity.

---

## 6. Hydrological & Statistical Methodology

JalDrishti implements the statutory algorithms defined by CGWB and recognized non-parametric environmental statistics.

### 6.1 Task 1: Water Table Fluctuation (WTF) Analytics
In `backend/algorithms/task1_fluctuation.py`, short-term water table dynamics are computed using true UTC elapsed-time normalization rather than fixed reading counts:
$$v(\Delta t) = \frac{h(t_{\text{end}}) - h(t_{\text{start}})}{(t_{\text{end}} - t_{\text{start}}) / u}$$
- **Elapsed-Time Velocity Windows:** Computes `rate_per_hour` (`1.5 h` window, $\ge 0.25\text{ h}$ span), `rate_per_day` (`24 h` window, $\ge 6\text{ h}$ span), and `rate_per_week` (`168 h` window, $\ge 24\text{ h}$ span). On sparse annual records lacking sub-weekly cadence, rates are suppressed as `None` (`rate_status = "insufficient_cadence"`) rather than distorting snapshot gaps into daily rates.
- **30-Day Daily Moving Average & 7-Day Trend:** Regresses recent water levels against elapsed UTC days ($\ge 1.0\text{ day}$ span) alongside a 30-day resampled daily average.
- **Anomaly Detection:** Flags hourly steps exceeding `2.0 m` (`sudden_drop`) alongside data-cleaning statistical anomalies.

### 6.2 Task 2: Dynamic Monsoon Recharge Response
In JalDrishti's Task 2 (`backend/algorithms/task2_recharge.py`), groundwater recharge response is evaluated from observed rainfall-event and seasonal water-level behavior:
- **Discrete Event Detection:** Identifies rainfall events $\ge 10.0\text{ mm/day}$ and evaluates the minimum depth within a `72 h` response window, reporting observed water-level recovery ($\text{m}$), response lag capped at `48 h`, and event recovery rate ($\text{m/day}$).
- **Seasonal Pre/Post Difference & Storage Capacity:** Computes seasonal water level difference ($\Delta h_{monsoon} = h_{pre} - h_{post}$ in metres) and remaining well depth capacity (`well_depth_m - current_level_m`), assigning heuristic zone categories (`High` / `Moderate` / `Low` / `Critical` recharge response).
- *Methodological Distinction:* Task 2 measures empirical water-table response and recovery lag at individual stations; JalDrishti does **not** implement GEC-2015 volumetric block recharge ($R = S_y \cdot \Delta h \cdot A$) from formation specific yield (standard GEC-2015 volumetric formula is background hydrological theory, while Task 3 uses official administrative SOE).

### 6.3 Task 3: Official GEC-2015 Classification vs Point-Level Depth Screening
A central distinction in JalDrishti is the clear separation between statutory administrative categorization and point-level operational depth screening:

#### A. Statutory GEC-2015 Assessment (Assessment Unit Level)
According to the official GEC-2015 methodology, classification is strictly governed by the volumetric **Stage of Groundwater Extraction (SOE)**:
$$\text{SOE} = \left( \frac{\text{Current Annual Groundwater Extraction for All Uses}}{\text{Net Annual Groundwater Availability}} \right) \times 100\%$$

| Stage of Extraction (SOE) | Official GEC-2015 Category | Administrative Implication |
| :--- | :--- | :--- |
| $\le 70\%$ | **Safe** | Unrestricted groundwater development; institutional financing available. |
| $> 70\% \text{ to } 90\%$ | **Semi-Critical** | Cautious groundwater development; close monitoring required. |
| $> 90\% \text{ to } 100\%$ | **Critical** | Stricter regulation; artificial recharge structures mandatory. |
| $> 100\%$ | **Over-Exploited** | Moratorium on new commercial/industrial borewells; immediate state intervention. |

*Scientific Integrity Safeguards in JalDrishti:*
1. Water level trends (e.g., Mann-Kendall) provide advisory diagnostic context but **never overwrite statutory volumetric SOE categories**.
2. Missing or unverified SOE values strictly return `unassessed` rather than guessing or defaulting to Safe.
3. Verified official categories remain accessible even when local station real-time telemetry is offline.

#### B. Point-Level Operational Depth Bands (`depth_band`, Monitoring Well Level)
To provide physical water-table screening context at individual monitoring stations (`classify_gwl_depth()`), the API and interface assign an explicit point-level `depth_band`:
- **Shallow** (`0–8 m bgl`): Water table near ground surface.
- **Moderate** (`8–15 m bgl`): Moderate depth below ground level.
- **Deep** (`15–25 m bgl`): Deep water table.
- **Very Deep** (`>25 m bgl`): Very deep water table (`Unavailable` when valid observation/forecast data is absent).

*Crucial Rule:* Individual monitoring wells must **never** be labeled as official GEC-2015 "Safe", "Semi-Critical", "Critical", or "Over-Exploited" based on water depth, nor treated as direct farm pump-sizing or borewell-yield guarantees. Those categories are statutory administrative designations sourced exclusively from official GEC-2015 volumetric SOE records.

### 6.4 Non-Parametric Trend Diagnostics & Statistical Rigor

1. **Hamed & Rao (1998) Modified Mann-Kendall Test:** Calculates the Mann-Kendall score $S$:
   $$S = \sum_{k=1}^{n-1} \sum_{j=k+1}^n \text{sgn}(x_j - x_k)$$
   When tied observation values exist, the null variance $V_0(S)$ is reduced by the standard tie correction:
   $$V_0(S) = \frac{1}{18} \left[ n(n-1)(2n+5) - \sum_{i=1}^m t_i(t_i-1)(2t_i+5) \right]$$
   Where $t_i$ is the number of ties in the $i$-th group.
   For series with significant lag autocorrelation, the variance $V(S)$ is adjusted by the empirical variance correction factor:
   $$\frac{n}{n^*} = 1 + \frac{2}{n(n-1)(n-2)} \sum_{i=1}^{n-1} (n - i)(n - i - 1)(n - i - 2) \rho_s(i)$$
   Where $\rho_s(i)$ is the rank autocorrelation of the detrended series.

   *Methodological Assumptions & Limitations:*
   - Assumes contiguous, equidistant observations ($\Delta t = 1.0\text{ yr}$). In `task3_evaluation.py`, when irregular intervals are detected under default settings (`allow_irregular=False`), the test reports `trend_direction='not_evaluated'`.
   - On short series ($n = 15$) with moderate autocorrelation ($\phi = 0.40$), our Monte Carlo simulations show that while Modified MK adjusts variance ($V^*/V_0 = 1.0371$), the empirical Type-I error remains elevated at 0.1400 (vs 0.1430 unadjusted, a 2.1% reduction). It does not fully restore the nominal 0.05 level for short series with high persistence.

2. **Sen's Slope Estimator & Gilbert (1987) 95% Confidence Interval:**
   Sen's slope is the median of all pairwise differences:
   $$\beta = \text{median} \left\{ \frac{x_j - x_k}{j - k} : j > k \right\}$$
   The two-tailed 95% confidence interval $[\beta_{lower}, \beta_{upper}]$ is determined using Gilbert's (1987) rank-order formulation based on the variance $V(S)$ of the Mann-Kendall score:
   $$C_\alpha = z_{1 - \alpha/2} \sqrt{V(S)}$$
   The lower and upper confidence limits correspond to the $k_1$-th and $k_2$-th ordered pairwise slopes:
   $$k_1 = \max\left(1, \left\lfloor \frac{N' - C_\alpha}{2} \right\rfloor \right), \quad k_2 = \min\left(N', \left\lceil \frac{N' + C_\alpha}{2} \right\rceil + 1 \right)$$

3. **Monte Carlo Simulation Validation Suite Results:**
   The simulation suite ([validate_trend_simulations.py](file:///D:/major-project/JalDrishti/backend/algorithms/validate_trend_simulations.py)) evaluated 1,000 Monte Carlo iterations across 6 benchmark scenarios:
   - **Scenario 1 (Null Hypothesis, $H_0: \text{slope}=0$, $n=15$):** Type-I error = **0.0460** (nominal $\alpha = 0.05$); Sen's slope 95% CI coverage = **95.40%**; Mean estimated slope = **-0.00103 m/yr**.
   - **Scenario 2 (Positive Trend):** At $+0.15\text{ m/yr}$, Power = **100.00%**, Mean slope = **+0.1495 m/yr**, 95% CI coverage = **95.40%**. At $+0.25\text{ m/yr}$, Power = **100.00%**, Mean slope = **+0.2492 m/yr**, 95% CI coverage = **95.50%**.
   - **Scenario 3 (Negative Trend):** At $-0.15\text{ m/yr}$ and $-0.25\text{ m/yr}$, **100.00%** of runs correctly classified below guideline range.
   - **Scenario 4 (Autocorrelated Residuals, AR(1) $\phi = +0.40$):** Unadjusted MK Type-I error = **0.1430**; Modified MK Type-I error = **0.1400**; Mean variance factor $V^*/V_0 = \mathbf{1.0371}$; False positive reduction = **2.10%**.
   - **Scenario 5 (Tied Observations):** Null Type-I error = **0.0490**; Null 95% CI coverage = **98.30%**; Trend power = **100.00%**.
   - **Scenario 6 (Missing Years & Irregular Intervals):** Default rejection rate = **100.0%**; Continuous-time Null Type-I error = **0.0420**; CI coverage = **95.80%**; Trend power (+0.20 m/yr) = **100.00%**.

---

## 7. Machine Learning Architecture & Why Linear Regression

### 7.1 Model Selection & Disqualification Analysis
Five candidate models were trained, calibrated, and evaluated across identical historical splits:

| Model Architecture | Val MAE | Test MAE | Test RMSE | Test $R^2$ | Status | Decision & Scientific Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Linear Regression (OLS)** | **1.81 m** | **1.68 m** | **2.50 m** | **0.55** | **SELECTED** | **Lowest chronological 2017–2019 validation MAE among eligible models; deterministic and explainable.** |
| **Random Forest Regressor** | 1.83 m | 1.77 m | 2.57 m | 0.52 | Eligible | Slightly higher validation error (MAE 1.83 m); cannot extrapolate continuous deepening trends. |
| **Long Short-Term Memory (LSTM)** | 1.80 m | 1.68 m | 2.44 m | 0.57 | Disqualified | **Sequence Starvation & Non-uniform Spacing.** Annual groundwater records have only $T \approx 25$ steps. Deep recurrence requires hundreds of timesteps; missing year 2021 required synthetic imputation; high initialization variance across runs. |
| **Spatio-Temporal Graph Neural Net (STGNN)** | 2.60 m | 2.49 m | 3.20 m | 0.26 | Disqualified | **Spatial Graph Sparsity & Edge Fabrication.** Observation wells are spaced 15–40 km apart across discontinuous fractured rock aquifers. Constructing distance-based adjacency graphs fabricated false hydraulic connectivity between hydrologically isolated crystalline basins. |
| **Persistence Baseline ($y_{t} = y_{t-1}$)** | 2.12 m | 2.16 m | 3.25 m | 0.24 | Disqualified | Naive benchmark; lacks multi-year lag weighting. |

### 7.2 Mathematical Formulation of the Selected Model
The served model is an Ordinary Least Squares (OLS) autoregressive formulation operating on the exact 13 `FEATURES` defined in `ai/src/models.py`:
$$\hat{y}_{t} = w_0 + w_{\text{lat}}\phi + w_{\text{lon}}\lambda + \sum_{k=1}^4 w_k y_{\text{lag}, k} + \sum_{k=1}^4 w_{\Delta k}\,\Delta y_k + w_{\mu}\bar{y}_4 + w_{\sigma}s_4 + w_{\text{slope}}\,\text{slope}_4$$
- **Spatial Coordinates (`latitude`, `longitude`):** Account for macro-scale climatic and elevation gradients across Karnataka.
- **Lags (`gwl_lag_1` to `gwl_lag_4`) & Calendar Intervals (`years_back_1` to `years_back_4`):** Capture 4-observation aquifer memory alongside exact elapsed calendar-year spacing across missing years (such as 2021).
- **Rolling Statistics & Elapsed-Time Slope (`gwl_mean_4`, `gwl_std_4`, `gwl_slope_4`):** Capture local level baseline, dispersion, and linear temporal slope calculated over actual calendar timestamps. (Note: raw target calendar year `t` is not an OLS input feature.)

---

## 8. Model Training, Evaluation & Conformal Uncertainty

### 8.1 Chronological Split Strategy (Data Leakage Prevention)
To strictly prevent temporal data leakage, random cross-validation ($k$-fold) was explicitly avoided. JalDrishti implements a **4-way chronological split**:

```
[1998 ────── 2016]    [2017 ── 2019]    [2020, 2022]    [2023 ────── 2025]
    TRAIN SET           VAL SET          CALIBRATION         TEST SET
  (6,870 samples)    (1,074 samples)    (406 samples)     (997 samples)
  Fits model weights   Model selection   Conformal bounds  Unseen evaluation
```
- **Train (1998–2016):** Fits regression weights and feature scalers.
- **Validation (2017–2019):** Used to evaluate candidate architectures and establish model eligibility.
- **Calibration (2020, 2022):** Held-out set used strictly to compute non-conformity scores for conformal prediction.
- **Test (2023–2025):** 997 completely unseen out-of-sample observations representing real-world evaluation.

### 8.2 Distribution-Free Conformal Prediction
JalDrishti uses **Split Conformal Inference** to produce statistically valid prediction intervals:
1. On the calibration set ($n = 406$), calculate non-conformity absolute residuals:
   $$\alpha_i = |y_i - \hat{y}_i|$$
2. For a nominal confidence level of $1 - \alpha = 90\%$, compute the conformal quantile level:
   $$p = \frac{\lceil (n + 1)(1 - \alpha) \rceil}{n} = \frac{\lceil 407 \times 0.90 \rceil}{406} = \frac{367}{406} \approx 0.9039$$
   This yields the calibrated uncertainty radius:
   $$r = 5.7342\text{ m bgl}$$
3. The resulting prediction interval for single-step projections is:
   $$\hat{C}(X_{new}) = [\hat{y}_{new} - 5.73\text{ m}, \hat{y}_{new} + 5.73\text{ m}]$$
4. **Empirical Verification on Test Set (2023–2025, $n = 997$):**
   - 2023 Test Coverage: **97.77%** (358 samples; MAE: 1.55 m)
   - 2024 Test Coverage: **96.15%** (338 samples; MAE: 1.71 m)
   - 2025 Test Coverage: **95.02%** (301 samples; MAE: 1.80 m)
   - **Overall Empirical Coverage: 96.39%**, comfortably exceeding the nominal 90% benchmark.

### 8.3 Scientific Honesty: Retrospective Hindcast (2026) vs Future Projection (2027)
- **Pre-Monsoon 2026 (Hindcast):** May 2026 has already passed. A prediction for 2026 evaluated in late 2026 is an empirical **hindcast**. Because it is a single-step projection from verified 2025 data, its conformal uncertainty radius ($5.73\text{ m}$) is mathematically calibrated.
- **Pre-Monsoon 2027 (Future Projection):** May 2027 is a future event requiring **multi-step recursive autoregression** ($\hat{y}_{2026}$ fed back into the lag-1 feature). Because errors compound over recursive steps, single-step conformal guarantees are no longer formally valid. JalDrishti transparently designates 2027 uncertainty as *unavailable* rather than presenting unverified bounds.

---

## 9. Database Design & TimescaleDB Optimization

### 9.1 Relational Schema & Entity-Relationship Model

```mermaid
erDiagram
    STATIONS ||--o{ DWLR_READINGS : records
    STATIONS ||--o{ RAINFALL_RECORDS : measures
    ASSESSMENT_UNITS ||--o{ STATIONS : contains

    STATIONS {
        varchar station_id PK
        varchar station_name
        varchar district
        varchar state
        numeric latitude
        numeric longitude
        varchar aquifer_type
        numeric baseline_depth
        boolean is_active
    }

    DWLR_READINGS {
        timestamptz timestamp PK
        varchar station_id PK
        numeric water_level_mbgl
        numeric battery_voltage
        numeric temperature_c
        smallint quality_flag
    }

    ASSESSMENT_UNITS {
        varchar unit_id PK
        varchar unit_name
        varchar district
        varchar state
        numeric total_annual_extractable_resource
        numeric current_annual_extraction
        numeric stage_of_extraction_pct
        varchar official_gec_category
        smallint assessment_year
    }
```

### 9.2 TimescaleDB Hypertables & Chunking Strategy
- **Hypertable Conversion:** The `dwlr_readings` table is partitioned on `timestamp` using TimescaleDB with a 7-day chunk time interval:
  ```sql
  SELECT create_hypertable('dwlr_readings', 'timestamp', chunk_time_interval => INTERVAL '7 days');
  ```
- **Chunk Partitioning:** By restricting chunks to 7-day windows, recent writes and queries stay localized to the active working set.
- **Compound Indexing:** An index on `(station_id, timestamp DESC)` enables efficient retrieval of the latest station reading and time-range queries.

---

## 10. REST API Architecture & Endpoint Reference

| Method | Endpoint | Description | Primary Query Parameters |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Core system health and service status | None |
| `GET` | `/api/stations` | List monitoring stations with latest telemetry | `state`, `district`, `limit`, `skip` |
| `GET` | `/api/stations/{station_id}` | Detailed station metadata and recent readings | `station_id` (path), `limit` |
| `GET` | `/api/task1/{station_id}` | Water table fluctuation analytics (moving average, velocity) | `station_id` (path) |
| `GET` | `/api/task2/{station_id}` | Dynamic monsoon recharge recovery analysis | `station_id` (path) |
| `GET` | `/api/task3/{station_id}` | Point-level operational depth indicator & trend | `station_id` (path) |
| `GET` | `/api/gec/assessment-unit/{block_name}` | Assessment unit GEC-2015 evaluation & SOE | `block_name` (path), `canonical_id` |
| `GET` | `/api/gec/assessment-units` | Registry of statutory assessment units | `state`, `category` |
| `GET` | `/api/ai/forecast/{station_id}` | Pre-monsoon depth forecast (2026 hindcast & 2027 estimate) | `station_id` (path) |
| `GET` | `/api/ai/metrics` | Audited model evaluation metrics and chronological splits | None |
| `GET` | `/api/belagavi/metadata` | Supported Belagavi taluks (15), zones (3), crop options | None |
| `GET` | `/api/belagavi/rainfall/{taluk}` | Daily, monthly, seasonal NWDP rainfall analytics (2021–2025) | `taluk` (path), `season`, `year` |
| `GET` | `/api/belagavi/crop-advisory` | Rule-based Belagavi crop suitability & groundwater advisory | `taluk`, `season`, `soil_type`, `irrigation`, `year` |

---

## 11. Frontend Engineering & Farmer-Centric UX Design

### 11.1 Navigation & Farmer-Centric Usability
The bilingual (English / ಕನ್ನಡ via `LanguageContext.js`) React UI focuses on four active views (`Overview`, `Groundwater Map`, `Groundwater Forecast`, `Crop Advisory`):
1. **Location Selector & Search:** Search by village, block, or district with optional geolocation lookup and station confirmation.
2. **Compact Forecast Summary & GEC-2015 Context:** Displays the 2027 Outlook (`Possible decline`, `No clear change`, `Possible recovery`, or `Insufficient data`), statutory GEC-2015 taluk badge (`Safe` Green, `Semi-Critical` Amber, `Critical` Orange, `Over-Exploited` Red, `Not Assessed` Grey), and regional disclaimer.
3. **Horizontal Dot-Plot History & 2027 Projection Chart:** Displays measured annual depth dots horizontally (`0 m` on left increasing rightward), inserts dynamic `"No observations recorded: YYYY–YYYY"` gap separators without connecting lines across years, and places the 2027 OLS model estimate on a dedicated amber diamond row.
4. **Belagavi Crop & Water Advisory (`BelagaviCropAdvisory.js`):** Scoped exclusively to Belagavi's 15 taluks (Zone 3, Zone 8, Zone 9), pairing observed taluk rainfall and CGWB groundwater context with transparent KVK/UAS-aligned rule screening (no ML crop prediction or suitability percentages).

### 11.2 Visualization Engineering: The Horizontal Depth Axis
- **Observed Year Rows:** Each observed calendar year gets its own horizontal depth track (`m bgl`) with `0 m` on the left and increasing depth to the right; missing years are explicitly excluded and labeled via compact gap separators rather than interpolated.
- **Model Projection Row (`2027`):** Highlighted with an **amber diamond** (`#f59e0b`) and value badge strictly separated from measured observations without inventing a 2026 value.

### 11.3 Interactive Map & GeoJSON Projection
The geospatial console uses an authentic vector base map of India with official state boundaries. A calibrated Web Mercator mathematical transform maps longitude and latitude to the SVG viewport with 93.8% polygon containment.

---

## 12. Security, Configuration & Operational Reliability

### 12.1 Environment Configuration & Secrets Management
- All configuration settings are decoupled from source code and managed via `.env` files using Pydantic's `BaseSettings`.
- A documented `.env.example` template is maintained in version control. Real secrets, database passwords, and API keys are strictly excluded from git tracking via `.gitignore`.
- Database connections enforce connection pooling with configurable pool size, recycle intervals, and automated timeout handling.

### 12.2 Input Sanitization & Validation
- Every incoming HTTP request is parsed and validated by Pydantic models. Malformed payloads are rejected with standard HTTP 422 Unprocessable Entity responses before reaching business logic or SQL queries.
- CORS (Cross-Origin Resource Sharing) is configured explicitly for authorized development origins (`http://localhost:3000`).

---

## 13. Installation & Native Windows Execution Guide

### 13.1 Prerequisites
- **Operating System:** Windows 10 or 11 (64-bit)
- **Python:** Version 3.10 or 3.11 installed and added to PATH
- **Node.js:** Version 18.x or 20.x LTS with npm
- **Git:** Standard Windows Git client
- **Local Services:** PostgreSQL 15 and Redis binaries in `.local_services/`

### 13.2 Automated Startup
```powershell
cd D:\major-project\JalDrishti
.\start-jaldrishti.ps1
```
The script validates Python and Node.js environments, boots local PostgreSQL and Redis services, launches the FastAPI backend and AI microservice, starts the React development server, and opens the console in the default browser.

### 13.3 Process Shutdown
```powershell
.\stop-jaldrishti.ps1
```
Stops the backend, AI service, frontend, Redis, and PostgreSQL cleanly.

---

## 14. Testing, Quality Assurance & Verification Protocols

Automated test suites across all layers of the platform:

### 14.1 Backend & Algorithm Test Suite
Run backend tests using pytest (verified December 2, 2026 with PostgreSQL running on port 5432):
```powershell
.\.venv\Scripts\python.exe -m pytest backend/tests -v
```
- **Results:** **61 passed** (`22` algorithm tests in `test_algorithms.py`, `21` API & GEC-2015 integration tests in `test_api.py`, and `18` Belagavi rainfall & crop-advisory tests in `test_belagavi_advisory.py`).
- Validates elapsed-time fluctuation velocities (including irregular & sparse annual cadence handling), recharge response estimators, Hamed-Rao Modified Mann-Kendall variance adjustments, Sen's slope confidence intervals, GEC-2015 statutory categorization, and Belagavi rainfall/crop-advisory guardrails.

### 14.2 AI Forecasting Test Suite
Run AI forecasting pipeline tests (verified December 2, 2026):
```powershell
.\.venv\Scripts\python.exe -m pytest ai/tests -v
```
- **Results:** **10 passed** (**71 passed** combined with `backend/tests`).
- Validates model artifact loading (`linear_regression.joblib`), feature engineering pipeline, 4-lag autoregressive vector assembly, conformal interval calculation, `depth_band` classification, and multi-horizon recursive projection logic.

### 14.3 Frontend Automated Test Suite
Run frontend unit & UI SSR test suites (verified December 2, 2026):
```powershell
npm test --prefix frontend -- --watchAll=false
```
- **Results:** **47 passed** across 2 test suites (`app_sprint.test.js`, `map_projection.test.js`).
- Validates horizontal dot-plot rendering, gap separators, bilingual EN/KN localization across all 4 active tabs, GEC status styling, `Depth Band` labels, and Belagavi Crop Advisory rule UI rendering.

### 14.4 Production Frontend Build Verification
Verify production bundling (verified December 2, 2026):
```powershell
npm run build --prefix frontend
```
- **Results:** Compiled successfully (`main.6c92d798.js` `170.45 kB`, `main.5e67b9e6.css` `10.19 kB` gzipped).

### 14.5 Monte Carlo Statistical Simulation Suite
Run the statistical verification suite:
```powershell
.\.venv\Scripts\python.exe backend/algorithms/validate_trend_simulations.py
```
- **Results:** **All 6 benchmark scenarios successfully validated** across 1,000 Monte Carlo iterations (Scenario 1 Null Type-I error 0.0460; Scenario 2 Power 100%; Scenario 3 100% below guideline; Scenario 4 AR(1) $\phi=0.40$ Type-I error 0.1400 vs 0.1430; Scenario 5 Ties Type-I error 0.0490 and 98.3% CI coverage; Scenario 6 Missing years 100% rejection under default and continuous-time Type-I error 0.0420).

---

## 15. Scientific Limitations & Future Roadmap

### 15.1 Scientific Limitations
1. **Conformal Exchangeability Assumption:** Split conformal prediction guarantees marginal coverage assuming exchangeability (i.i.d.) between calibration and test data. In non-stationary hydrological systems subject to decadal rainfall trends or changing agricultural pumping patterns, future coverage may deviate from nominal bounds.
2. **Geographical Scope:** Verified groundwater series (`1994–2025`) cover Karnataka (390 wells), while nationwide coverage uses 78 benchmark fallback nodes. Rainfall integration and rule-based crop suitability advisory are strictly scoped to **Belagavi district (15 taluks)** (`2021–2025` daily gauges), with `0` CGWB monitoring stations currently mapped inside 3 post-2017 taluks (`Kagwad`, `Kittur`, `Mudalagi`).
3. **Pumping Draft Data:** Direct smart electricity metering on agricultural borewells is not publicly available; net draft is currently estimated using GEC-2015 norm averages rather than direct telemetric smart meters.

### 15.2 Future Development Roadmap
- **Satellite InSAR & GRACE Assimilation:** Incorporating GRACE-FO gravimetric anomalies and Sentinel-1 InSAR land subsidence observations to constrain aquifer storage coefficients.
- **Multilingual Voice & SMS Notifications:** Developing IVR and WhatsApp messaging in regional languages (Kannada, Hindi, Telugu, Marathi) to deliver water table forecasts directly to rural farmers.
- **Additional District Validation:** Extending verified NWDP/KSNDMC rain-gauge integration and district-specific KVK rule validation beyond the Belagavi pilot where local agronomic tables exist.

---

*End of Comprehensive Defense Guide.*
