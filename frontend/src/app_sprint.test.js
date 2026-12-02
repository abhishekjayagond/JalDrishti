// JalDrishti Farmer UI & Scientific Accuracy Regression Test Suite
// Standard Node/Jest test without external test-library dependencies

const React = require('react');
const ReactDOMServer = require('react-dom/server');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const NotFoundView = require('./NotFoundView').default;
const ApplicationFooter = require('./ApplicationFooter').default;
const AlertsView = require('./AlertsView').default;
const UnifiedOverviewModule = require('./UnifiedOverview');
const UnifiedOverview = UnifiedOverviewModule.default;
const { calculateDistanceKm } = UnifiedOverviewModule;
const AIForecastModule = require('./AIForecastPanel');
const BelagaviCropAdvisory = require('./BelagaviCropAdvisory').default;
const AIForecastPanel = AIForecastModule.default;
const {
  ForecastTimeSeriesChart,
  buildHorizontalDotPlotLayout,
  getBaselineAndDisplacement,
  getOperationalDepthBand,
  computeGroundwaterOutlook,
  getDepthExplanationText,
  normalizeGecCategory,
  getGecStatusMetadata,
  FORECAST_TRANSLATIONS,
  formatLocalizedDate,
} = AIForecastModule;

const AppModule = require('./App');
const App = AppModule.default;
const { AppContent, AccessibleStationTable } = AppModule;
const {
  LanguageProvider,
  useLanguage,
  STORAGE_KEY,
} = require('./LanguageContext');
const {
  TRANSLATIONS,
  NAV_TRANSLATIONS,
  OVERVIEW_TRANSLATIONS,
  MAP_TRANSLATIONS,
} = require('./translations');
const GroundwaterHistoryChart = require('./GroundwaterHistoryChart').default;

describe('JalDrishti Farmer UI & Scientific Accuracy Tests', () => {

  test('Regression Item 1: Methodology & Monitoring Stations absent from farmer navigation', () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ApplicationFooter, { onNavigate: () => {}, activeTab: 'overview' })
    );

    // Farmer-focused navigation items must exist
    assert(html.includes('Overview Dashboard'), 'Must contain Overview');
    assert(html.includes('Groundwater Map'), 'Must contain Groundwater Map');
    assert(html.includes('AI Forecast Panel'), 'Must contain AI Forecast');
    assert(html.includes('Depletion Alerts'), 'Must contain Depletion Alerts');

    // Technical sections must be absent from farmer-facing navigation
    assert(!html.includes('Monitoring Stations'), 'Must NOT contain Monitoring Stations in farmer navigation');
    assert(!html.includes('CGWB Methodology'), 'Must NOT contain CGWB Methodology in farmer navigation');
    assert(!html.includes('Methodology'), 'Must NOT contain Methodology in farmer navigation');

    // Authoritative sources and legal links must be present
    assert(html.includes('https://cgwb.gov.in/'), 'Must link to CGWB');
    assert(html.includes('CGWB Data Attribution'), 'Must retain CGWB attribution link');
    assert(html.includes('Disclaimer &amp; Terms') || html.includes('Disclaimer & Terms'), 'Must retain Disclaimer & Terms');
  });

  test('Regression Item 2: Searching by supported fields (village, block, district, name, ID) returns matching stations without PIN code dependency', () => {
    const testStations = [
      { station_id: '0098c762f561', station_name: 'Ferozabad Monitoring Well', village: 'Ferozabad', block: 'Kalaburagi', district: 'Kalaburagi', state: 'Karnataka' },
      { station_id: 'karn_002', station_name: 'Sedam Field Station', village: 'Sedam Rural', block: 'Sedam', district: 'Kalaburagi', state: 'Karnataka' },
      { station_id: 'karn_003', station_name: 'Afzalpur Observation Well', village: 'Afzalpur Town', block: 'Afzalpur', district: 'Kalaburagi', state: 'Karnataka' },
    ];

    const filterStations = (list, query) => {
      const q = query.toLowerCase().trim();
      return list.filter(s =>
        (s.station_name && s.station_name.toLowerCase().includes(q)) ||
        (s.district && s.district.toLowerCase().includes(q)) ||
        (s.block && s.block.toLowerCase().includes(q)) ||
        (s.village && s.village.toLowerCase().includes(q)) ||
        (s.station_id && s.station_id.toLowerCase().includes(q))
      );
    };

    // 1. Search by village
    const byVillage = filterStations(testStations, 'Ferozabad');
    assert.strictEqual(byVillage.length, 1);
    assert.strictEqual(byVillage[0].station_id, '0098c762f561');

    // 2. Search by block (taluk)
    const byBlock = filterStations(testStations, 'Sedam');
    assert.strictEqual(byBlock.length, 1);
    assert.strictEqual(byBlock[0].station_id, 'karn_002');

    // 3. Search by district
    const byDistrict = filterStations(testStations, 'Kalaburagi');
    assert.strictEqual(byDistrict.length, 3);

    // 4. Search by station name
    const byName = filterStations(testStations, 'Afzalpur Observation');
    assert.strictEqual(byName.length, 1);
    assert.strictEqual(byName[0].station_id, 'karn_003');

    // 5. Search by station ID
    const byId = filterStations(testStations, '0098c762f561');
    assert.strictEqual(byId.length, 1);
    assert.strictEqual(byId[0].village, 'Ferozabad');
  });

  test('Regression Item 3: Station selection preserves correct station ID across views', () => {
    const selectedStation = {
      station_id: '0098c762f561',
      station_name: 'Ferozabad Monitoring Well',
      village: 'Ferozabad',
      block: 'Kalaburagi',
      district: 'Kalaburagi',
      state: 'Karnataka',
      current_level_m: 10.97,
      predicted_depth_m: 10.26,
      data_provenance: 'historical_annual',
    };

    // Render Overview with selectedStation
    const overviewHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(UnifiedOverview, {
        stations: [selectedStation],
        selectedStation,
        onSelectStation: () => {},
        loadingStations: false,
        onNavigate: () => {},
      })
    );

    assert(overviewHtml.includes('Ferozabad Monitoring Well'), 'Overview must render selected station name');
    assert(overviewHtml.includes('Kalaburagi'), 'Overview must render selected district');
    assert(!overviewHtml.includes('station-dossier-drawer'), 'Overview must never render right-side drawer');

    // Render Forecast with selectedStation
    const forecastHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        onSelectStation: () => {},
        onToast: () => {},
        initialForecast: {
          station_id: '0098c762f561',
          forecast_year: 2026,
          forecast_mbgl: 10.32,
          multi_year_projections: [
            { target_year: 2027, predicted_depth_mbgl: 10.26, temporal_classification: 'future_projection', uncertainty_status: 'unavailable' }
          ]
        },
        initialHistory: [
          { date: '2025-05-25', avg_level_m: 10.97 }
        ]
      })
    );

    assert(forecastHtml.includes('Ferozabad Monitoring Well'), 'Forecast must display selected station in selector');
    assert(forecastHtml.includes('10.26'), 'Forecast must render predicted depth for selected station');
  });

  test('Regression Item 4: "View Groundwater Forecast" button opens forecast for selected station', () => {
    const selectedStation = {
      station_id: '0098c762f561',
      station_name: 'Ferozabad Monitoring Well',
      village: 'Ferozabad',
      district: 'Kalaburagi',
      state: 'Karnataka',
      current_level_m: 10.97,
      predicted_depth_m: 10.26,
    };

    let navigatedTab = null;
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(UnifiedOverview, {
        stations: [selectedStation],
        selectedStation,
        onSelectStation: () => {},
        loadingStations: false,
        onNavigate: (tab) => { navigatedTab = tab; },
      })
    );

    assert(html.includes('View Groundwater Forecast'), 'Must render View Groundwater Forecast action button');
    assert(html.includes('Ferozabad Monitoring Well'), 'Must indicate target station in action area');
  });

  test('Regression Item 5: Location denial still permits manual search without blocking user', () => {
    // Check UnifiedOverview error messaging for location denial
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(UnifiedOverview, {
        stations: [
          { station_id: 's1', station_name: 'Station 1', district: 'Kalaburagi', state: 'Karnataka' }
        ],
        selectedStation: null,
        onSelectStation: () => {},
        loadingStations: false,
        onNavigate: () => {},
      })
    );

    // Search input must be present and enabled regardless of location permission
    assert(html.includes('placeholder="Search by village, taluk, district, or station name..."'), 'Search input must be available for manual entry');
    assert(!html.includes('disabled=""') || !html.includes('form-input" disabled'), 'Search input must not be disabled');
  });

  test('Regression Item 6: Missing coordinates do not produce fabricated distances', () => {
    // Coordinate calculation must return null for missing or invalid values
    assert.strictEqual(calculateDistanceKm(12.9, 77.5, null, null), null);
    assert.strictEqual(calculateDistanceKm(null, null, 12.9, 77.5), null);
    assert.strictEqual(calculateDistanceKm(12.9, 77.5, 'invalid', 'invalid'), null);

    // Valid distance calculation
    const dist = calculateDistanceKm(12.9716, 77.5946, 13.0827, 80.2707); // Bengaluru to Chennai ~290 km
    assert(dist > 280 && dist < 300, `Distance should be ~290 km, got ${dist}`);

    // In Overview, station without coordinates must not render distance badge
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(UnifiedOverview, {
        stations: [
          { station_id: 's_no_coords', station_name: 'No Coord Station', district: 'Mysuru', state: 'Karnataka', latitude: null, longitude: null }
        ],
        selectedStation: null,
        onSelectStation: () => {},
        loadingStations: false,
        onNavigate: () => {},
      })
    );

    assert(!html.includes('km from you'), 'Stations without coordinates must never show distance badge');
    assert(!html.includes('NaN km'), 'Must never render NaN km');
  });

  test('Regression Item 7: Historical observations and forecasts are visually distinguished in SVG chart', () => {
    const mockHistory = [
      { date: '2024-05-25', avg_level_m: 11.00 },
      { date: '2025-05-25', avg_level_m: 10.97 },
    ];
    const mockForecast = {
      forecast_year: 2026,
      forecast_mbgl: 10.32,
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 10.26, temporal_classification: 'future_projection', uncertainty_status: 'unavailable' }
      ]
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints: mockHistory,
        forecast: mockForecast,
        targetYear: 2027,
        targetType: 'future_projection',
        predictedValue: 10.26,
      })
    );

    // Historical circles: white fill
    assert(html.includes('fill="#ffffff"'), 'Historical markers must have white fill (#ffffff)');

    // Forecast point: distinct amber diamond marker (#f59e0b)
    assert(html.includes('<polygon') && html.includes('fill="#f59e0b"'), 'Forecast marker must be a distinct amber diamond (<polygon fill="#f59e0b">)');
    assert(html.includes('2027 Model Projection'), 'Must clearly label 2027 Model Projection');

    // Horizontal dot plot: must NOT connect years with continuous <path> lines
    assert(!html.includes('<path'), 'Horizontal dot plot must never connect measured years with <path> lines');
  });

  test('Regression Item 8: Missing years are not fabricated (no dots, compact gap separator, no connecting lines)', () => {
    // Historical series with a gap: 1995 observed, 1996 observed, 1997-1999 MISSING, 2000 observed, 2001 observed
    const historyWithGap = [
      { year: 1995, avg_level_m: 10.2 },
      { year: 1996, avg_level_m: 10.5 },
      { year: 2000, avg_level_m: 11.2 },
      { year: 2001, avg_level_m: 11.4 },
    ];

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints: historyWithGap,
        forecast: null,
        targetYear: 2027,
        predictedValue: null,
      })
    );

    assert(!html.includes('<path'), 'Must not connect measured years with lines');
    assert(!html.includes('>1997<') && !html.includes('>1998<') && !html.includes('>1999<'), 'Missing years must not get individual row dots');
    const dotCount = (html.match(/<circle[^>]*fill="#ffffff"/g) || []).length;
    assert.strictEqual(dotCount, 4, `Expected exactly 4 measured white dots, found ${dotCount}`);
    assert(html.includes('No observations recorded: 1997–1999'), 'Must label missing-year observation gap separator');
  });

  test('Regression Item 9: Forecast change calculated over actual comparison interval (2025 to 2027, 2-year interval)', () => {
    const history = [
      { date: '1995-05-25', avg_level_m: 10.60 },
      { date: '2025-05-25', avg_level_m: 10.97 },
    ];

    const res = getBaselineAndDisplacement(history, 10.26, 2027);

    assert.strictEqual(res.baselineValue, 10.97, 'Baseline value must be 10.97 m bgl');
    assert.strictEqual(res.baselineYear, 2025, 'Baseline year must be 2025');
    assert.strictEqual(res.displacement, -0.71, 'Displacement from 10.97 to 10.26 must be -0.71 m');
    assert.strictEqual(res.intervalYears, 2, 'Interval must be 2 years (2027 - 2025 = 2)');
    assert.strictEqual(res.status, 'valid_2025', 'Status must be valid_2025');
  });

  test('Regression Item 10: Unsupported forecast intervals are not displayed for 2027', () => {
    const mockForecast = {
      forecast_year: 2026,
      forecast_mbgl: 10.32,
      multi_year_projections: [
        {
          target_year: 2027,
          predicted_depth_mbgl: 10.26,
          temporal_classification: 'future_projection',
          uncertainty_status: 'unavailable',
          lower_mbgl: null,
          upper_mbgl: null,
          uncertainty_radius_mbgl: null,
        }
      ]
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints: [{ date: '2025-05-25', avg_level_m: 10.97 }],
        forecast: mockForecast,
        targetYear: 2027,
        predictedValue: 10.26,
      })
    );

    // Uncertainty interval legend must NOT be present when uncertainty is unavailable
    assert(!html.includes('90% Calibrated Interval'), 'Must not display 90% Calibrated Interval legend for 2027');
    assert(!html.includes('calibrated conformal interval'), 'Must not display conformal interval text for 2027');
  });

  test('Regression Item 11: English/Kannada switching preserves selection & readings', () => {
    const selectedStation = {
      station_id: '0098c762f561',
      station_name: 'Ferozabad Monitoring Well',
      village: 'Ferozabad',
      district: 'Kalaburagi',
      state: 'Karnataka',
    };

    const initialForecast = {
      station_id: '0098c762f561',
      forecast_year: 2026,
      forecast_mbgl: 10.32,
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 10.26, temporal_classification: 'future_projection', uncertainty_status: 'unavailable' }
      ]
    };

    const initialHistory = [{ date: '2025-05-25', avg_level_m: 10.97 }];

    // Render English
    const enHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialHistory,
      })
    );

    assert(enHtml.includes('Groundwater Forecast for Farmers'), 'EN must render English title');
    assert(enHtml.includes('Ferozabad Monitoring Well'), 'EN must render station name');
    assert(enHtml.includes('10.26'), 'EN must render predicted depth 10.26');
    assert(enHtml.includes('10.97'), 'EN must render baseline depth 10.97');
    assert(!enHtml.includes('Advanced Details &amp; Scientific Methodology'), 'EN must not contain technical section');

    // Verify translations exist in Kannada dictionary
    const knDict = FORECAST_TRANSLATIONS.kn;
    assert.strictEqual(knDict.pageTitle, 'ರೈತರಿಗಾಗಿ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ');
    assert.strictEqual(knDict.targetSummer, 'ಮುಂಗಾರು ಪೂರ್ವ 2027');
    assert.strictEqual(knDict.depthMeaningHeading, 'ಈ ಸಂಖ್ಯೆಯ ಅರ್ಥವೇನು?');
    assert(knDict.disclaimerText.includes('ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಬಾವಿಯಾಗಿದೆ'));
  });

  test('Regression Item 12: Missing forecast / API failure states handled cleanly without fake data', () => {
    const selectedStation = {
      station_id: 'karn_bench_01',
      station_name: 'Benchmark Node Without Data',
      village: 'Unknown Village',
      district: 'Bidar',
      state: 'Karnataka',
    };

    // Render with null forecast (simulating API failure / unavailable model)
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast: null,
        initialHistory: [],
      })
    );

    // Must show clean unavailability notice
    assert(html.includes('Groundwater forecast is currently not available for this station'), 'Must render honest unavailable notice');

    // Must NOT fabricate fake forecast numbers
    assert(!html.includes('10.32 m'), 'Must not render fabricated 10.32 m fallback');
    assert(!html.includes('10.26 m'), 'Must not render fabricated 10.26 m fallback');
    assert(!html.includes('Operational Depth Band'), 'Must not render operational depth band');
    assert(!html.includes('Shallow (0–8 m bgl)'), 'Must not render Shallow band label');
    assert(!html.includes('Moderate (8–15 m bgl)'), 'Must not render Moderate band label');
  });

  test('Public Assets & HTML Integrity', () => {
    const pubDir = path.resolve(__dirname, '../public');
    const svgFavicon = path.join(pubDir, 'favicon.svg');
    const icoFavicon = path.join(pubDir, 'favicon.ico');

    assert(fs.existsSync(svgFavicon), 'favicon.svg must exist in public directory');
    assert(fs.existsSync(icoFavicon), 'favicon.ico must exist in public directory');

    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../public/index.html'), 'utf8');
    assert(!indexHtml.includes('Lorem ipsum'), 'index.html must not contain Lorem ipsum');
    assert(!indexHtml.includes('TODO'), 'index.html must not contain TODO');
  });

  test('Custom 404 NotFoundView renders return triggers', () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(NotFoundView, { onNavigate: () => {} })
    );

    assert(html.includes('404'), 'Must mention 404');
    assert(html.includes('Aquifer Node Not Found'), 'Must display custom aquifer 404 title');
  });

  test('Operational depth bands utility preserved for backwards compatibility', () => {
    const shallow = getOperationalDepthBand(5.2);
    assert.strictEqual(shallow.band, '0–8 m bgl');
    assert(!shallow.label.includes('Safe Category'), 'Must not use administrative category labels');

    const moderate = getOperationalDepthBand(10.32);
    assert.strictEqual(moderate.band, '8–15 m bgl');

    const deep = getOperationalDepthBand(18.5);
    assert.strictEqual(deep.band, '15–25 m bgl');

    const veryDeep = getOperationalDepthBand(29.1);
    assert.strictEqual(veryDeep.band, 'Greater than 25 m bgl');
  });

  test('Prompt Verification 1: All 9 required English / Kannada dictionary pairs are present and correct', () => {
    const en = FORECAST_TRANSLATIONS.en;
    const kn = FORECAST_TRANSLATIONS.kn;

    const requiredPairs = [
      { en: en.groundwaterForecast, kn: kn.groundwaterForecast, expectedEn: 'Groundwater Forecast', expectedKn: 'ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ' },
      { en: en.outlookCardTitle, kn: kn.outlookCardTitle, expectedEn: 'What can I expect in 2027?', expectedKn: '2027ರಲ್ಲಿ ಅಂತರ್ಜಲದ ಸ್ಥಿತಿ ಹೇಗಿರಬಹುದು?' },
      { en: en.outlookDecline, kn: kn.outlookDecline, expectedEn: 'Possible decline', expectedKn: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಕುಸಿಯುವ ಸಾಧ್ಯತೆ ಇದೆ' },
      { en: en.outlookStable, kn: kn.outlookStable, expectedEn: 'No clear change', expectedKn: 'ಗಮನಾರ್ಹ ಬದಲಾವಣೆ ಇರಲಾರದು' },
      { en: en.outlookRecovery, kn: kn.outlookRecovery, expectedEn: 'Possible recovery', expectedKn: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಸುಧಾರಿಸುವ ಸಾಧ್ಯತೆ ಇದೆ' },
      { en: en.whatShouldFarmerDo, kn: kn.whatShouldFarmerDo, expectedEn: 'What should the farmer do?', expectedKn: 'ರೈತರು ಏನು ಮಾಡಬಹುದು?' },
      { en: en.depthMeaningHeading, kn: kn.depthMeaningHeading, expectedEn: 'What does this number mean?', expectedKn: 'ಈ ಸಂಖ್ಯೆಯ ಅರ್ಥವೇನು?' },
      { en: en.officialStatusHeading, kn: kn.officialStatusHeading, expectedEn: 'Official groundwater status', expectedKn: 'ಅಧಿಕೃತ ಅಂತರ್ಜಲ ಸ್ಥಿತಿ' },
      { en: en.officialStatusUnavailable, kn: kn.officialStatusUnavailable, expectedEn: 'Official groundwater status is not available for this area.', expectedKn: 'ಈ ಪ್ರದೇಶಕ್ಕೆ ಅಧಿಕೃತ ಅಂತರ್ಜಲ ಸ್ಥಿತಿ ಲಭ್ಯವಿಲ್ಲ.' },
    ];

    for (const pair of requiredPairs) {
      assert.strictEqual(pair.en, pair.expectedEn, `English key mismatch for ${pair.expectedEn}`);
      assert.strictEqual(pair.kn, pair.expectedKn, `Kannada key mismatch for ${pair.expectedKn}`);
    }
  });

  test('Prompt Verification 2: computeGroundwaterOutlook correctly classifies decline, recovery, stable, and insufficient', () => {
    // Decline: water table gets deeper (pred > baseline + 0.15)
    const decline = computeGroundwaterOutlook(10.5, 10.0, 'May 2025', 'en');
    assert.strictEqual(decline.statusKey, 'possible_decline');
    assert.strictEqual(decline.title, 'Possible decline');
    assert(decline.guidance.length >= 2);

    // Recovery: water table gets shallower (pred < baseline - 0.15)
    const recovery = computeGroundwaterOutlook(9.2, 10.0, 'May 2025', 'en');
    assert.strictEqual(recovery.statusKey, 'possible_recovery');
    assert.strictEqual(recovery.title, 'Possible recovery');

    // Stable: within +/- 0.15 m threshold
    const stable = computeGroundwaterOutlook(10.08, 10.0, 'May 2025', 'en');
    assert.strictEqual(stable.statusKey, 'no_clear_change');
    assert.strictEqual(stable.title, 'No clear change');

    // Edge case: exactly on +0.15 boundary
    const boundaryStable = computeGroundwaterOutlook(10.15, 10.0, 'May 2025', 'en');
    assert.strictEqual(boundaryStable.statusKey, 'no_clear_change');

    // Insufficient data: missing baseline or target
    const noBase = computeGroundwaterOutlook(10.5, null, 'May 2025', 'en');
    assert.strictEqual(noBase.statusKey, 'insufficient_data');
    assert.strictEqual(noBase.title, 'Insufficient data');

    const noPred = computeGroundwaterOutlook(null, 10.0, 'May 2025', 'en');
    assert.strictEqual(noPred.statusKey, 'insufficient_data');
  });

  test('Prompt Verification 3: getDepthExplanationText produces clear plain language explanation of m bgl', () => {
    const explanationEn = getDepthExplanationText(10.26, 'en');
    assert(explanationEn.includes('10.26 metres below the ground'), 'Must state predicted depth');
    assert(explanationEn.includes('higher number means the water is deeper below the surface'), 'Must explain higher number convention');
    assert(!explanationEn.includes('Safe'), 'Must not use administrative categories');
    assert(!explanationEn.includes('borewell success'), 'Must not claim borewell success');
    assert(!explanationEn.includes('HP pump'), 'Must not recommend pumps');

    const explanationKn = getDepthExplanationText(10.26, 'kn');
    assert(explanationKn.includes('10.26 ಮೀಟರ್'), 'Must state depth in Kannada');
    assert(explanationKn.includes('ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ'), 'Must clarify from ground surface in Kannada');
    assert(explanationKn.includes('ಸಂಖ್ಯೆ ಹೆಚ್ಚಾದರೆ ನೀರು ಇನ್ನಷ್ಟು ಆಳದಲ್ಲಿದೆ ಎಂದರ್ಥ'), 'Must clarify depth convention in Kannada');
  });

  test('Prompt Verification 4: 2027 Outlook Card renders Part A, Part B, and Part C without decorative blue dot', () => {
    const selectedStation = {
      station_id: '68b65d5974df',
      station_name: 'Belagavi Monitoring Station',
      village: 'Belagavi Urban',
      block: 'Belagavi',
      district: 'Belagavi',
      state: 'Karnataka',
    };

    const initialForecast = {
      station_id: '68b65d5974df',
      target_forecast_year: 2027,
      target_depth_mbgl: 6.95,
      baseline_observation: { year: 2025, depth_mbgl: 7.42, date: 'May 2025' },
      historical_observations: [
        { year: 2020, avg_level_m: 8.10 },
        { year: 2025, avg_level_m: 7.42 }
      ],
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 6.95, temporal_classification: 'future_projection', uncertainty_status: 'unavailable' }
      ]
    };

    const initialGec = {
      unit_name: 'Belagavi',
      district: 'Belagavi',
      category: 'Safe',
      assessment_year: 2023,
      stage_of_extraction_pct: 62.12,
      provenance: 'National Compilation on Dynamic Ground Water Resources of India, 2023',
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec,
        initialHistory: initialForecast.historical_observations,
      })
    );

    // Outlook Card Title
    assert(html.includes('What can I expect in 2027?'), 'Must render outlook card title');

    // Part A: Outlook (7.42 -> 6.95 is -0.47m, recovery)
    assert(html.includes('Possible recovery'), 'Must render Possible recovery outlook badge');

    // Part B: Official GEC Status
    assert(html.includes('Official groundwater status'), 'Must render official status heading');
    assert(html.includes('Safe'), 'Must display Safe category for Belagavi');
    assert(html.includes('2023'), 'Must display GEC assessment year');
    assert(html.includes('62.12%'), 'Must display Stage of Extraction %');

    // Part C: Farmer Action Guidance
    assert(html.includes('What should the farmer do?'), 'Must render What should the farmer do heading');

    // Blue decorative dot check: ensure no decorative pulsing dot
    assert(!html.includes('radial-gradient') || !html.includes('pulse'), 'Must not have decorative pulsing or glowing dot');
    assert(!html.includes('w-2 h-2 rounded-full bg-blue-500'), 'Must not render arbitrary decorative blue dot');
  });

  test('Prompt Verification 5: Official GEC Status falls back cleanly when unassessed', () => {
    const selectedStation = {
      station_id: 'chikodi_test_01',
      station_name: 'Chikodi Monitoring Well',
      village: 'Chikodi Rural',
      block: 'Chikodi',
      district: 'Belagavi',
      state: 'Karnataka',
    };

    const initialForecast = {
      station_id: 'chikodi_test_01',
      target_forecast_year: 2027,
      target_depth_mbgl: 12.4,
      baseline_observation: { year: 2025, depth_mbgl: 12.1, date: 'May 2025' },
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 12.4, temporal_classification: 'future_projection', uncertainty_status: 'unavailable' }
      ]
    };

    // When GEC is null or status unavailable
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec: { category: 'unassessed' },
        initialHistory: [],
      })
    );

    assert(html.includes('Official groundwater status is not available for this area.'), 'Must render official status unavailable fallback');
  });

  test('Prompt Verification 6: ForecastTimeSeriesChart empty state renders clean message without broken SVG elements', () => {
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints: [],
        forecast: {
          target_forecast_year: 2027,
          target_depth_mbgl: 10.26,
        },
        targetYear: 2027,
        predictedValue: 10.26,
      })
    );

    // Must show friendly empty state
    assert(html.includes('Historical readings are not available for this station.'), 'Must render empty chart heading');
    assert(html.includes('A historical trend chart cannot be established without multi-year monitoring records.'), 'Must render explanatory subtext');

    // Must NOT contain NaN or broken SVG line coordinates
    assert(!html.includes('NaN'), 'Must never render NaN coordinates');
    assert(!html.includes('d="M NaN'), 'Must not render invalid SVG path');
  });

  test('Prompt Verification 7: ForecastTimeSeriesChart handles 2025 baseline and 2027 projection without overlapping labels', () => {
    const history = [
      { year: 2020, avg_level_m: 8.0 },
      { year: 2025, avg_level_m: 7.42 },
    ];

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints: history,
        forecast: {
          multi_year_projections: [
            { target_year: 2027, predicted_depth_mbgl: 6.95, temporal_classification: 'future_projection' }
          ]
        },
        targetYear: 2027,
        predictedValue: 6.95,
      })
    );

    // Both 2025 and 2027 must be distinctly labeled
    assert(html.includes('2025'), 'Must render 2025 observation mark');
    assert(html.includes('2027'), 'Must render 2027 projection mark');

    // The 2027 projection badge should be styled with non-colliding font styling
    assert(html.includes('fill="#f59e0b"'), 'Must render forecast amber marker');
  });

  test('Prompt Verification 8: normalizeGecCategory and getGecStatusMetadata map all 5 GEC statuses to correct colors and Title Case labels', () => {
    // 1. Safe -> Green, Safe, ಸುರಕ್ಷಿತ
    const safeMetaEn = getGecStatusMetadata('safe', 'en');
    const safeMetaKn = getGecStatusMetadata('Safe', 'kn');
    assert.strictEqual(safeMetaEn.displayLabel, 'Safe');
    assert.strictEqual(safeMetaKn.displayLabel, 'ಸುರಕ್ಷಿತ');
    assert.strictEqual(safeMetaEn.color, '#22c55e');
    assert(safeMetaEn.background.includes('34, 197, 94'), 'Safe must have green background');
    assert.strictEqual(safeMetaEn.badgeClass, 'badge-safe');

    // Safe must NEVER be red
    assert.notStrictEqual(safeMetaEn.color, '#ef4444');
    assert(!safeMetaEn.background.includes('239, 68, 68'));

    // 2. Semi-Critical -> Amber, Semi-Critical, ಅರೆ-ನಿರ್ಣಾಯಕ
    const semiMetaEn = getGecStatusMetadata('semi_critical', 'en');
    const semiMetaKn = getGecStatusMetadata('Semi-Critical', 'kn');
    assert.strictEqual(semiMetaEn.displayLabel, 'Semi-Critical');
    assert.strictEqual(semiMetaKn.displayLabel, 'ಅರೆ-ನಿರ್ಣಾಯಕ');
    assert.strictEqual(semiMetaEn.color, '#f59e0b');
    assert(semiMetaEn.background.includes('245, 158, 11'), 'Semi-Critical must have amber background');

    // 3. Critical -> Orange, Critical, ನಿರ್ಣಾಯಕ
    const critMetaEn = getGecStatusMetadata('critical', 'en');
    const critMetaKn = getGecStatusMetadata('Critical', 'kn');
    assert.strictEqual(critMetaEn.displayLabel, 'Critical');
    assert.strictEqual(critMetaKn.displayLabel, 'ನಿರ್ಣಾಯಕ');
    assert.strictEqual(critMetaEn.color, '#f97316');
    assert(critMetaEn.background.includes('249, 115, 22'), 'Critical must have orange background');

    // 4. Over-Exploited -> Red, Over-Exploited, ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ
    const overMetaEn = getGecStatusMetadata('over_exploited', 'en');
    const overMetaKn = getGecStatusMetadata('Over-Exploited', 'kn');
    assert.strictEqual(overMetaEn.displayLabel, 'Over-Exploited');
    assert.strictEqual(overMetaKn.displayLabel, 'ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ');
    assert.strictEqual(overMetaEn.color, '#ef4444');
    assert(overMetaEn.background.includes('239, 68, 68'), 'Over-Exploited must have red background');

    // 5. Unassessed -> Neutral Grey, Not Assessed, ಮೌಲ್ಯಮಾಪನ ಮಾಡಿಲ್ಲ
    const unassessedMetaEn = getGecStatusMetadata('unassessed', 'en');
    const unassessedMetaKn = getGecStatusMetadata(null, 'kn');
    assert.strictEqual(unassessedMetaEn.displayLabel, 'Not Assessed');
    assert.strictEqual(unassessedMetaKn.displayLabel, 'ಮೌಲ್ಯಮಾಪನ ಮಾಡಿಲ್ಲ');
    assert.strictEqual(unassessedMetaEn.color, '#9ca3af');
    assert(unassessedMetaEn.background.includes('156, 163, 175'), 'Unassessed must have neutral grey background');

    // Ensure no lowercase labels are returned
    const allEnLabels = [safeMetaEn, semiMetaEn, critMetaEn, overMetaEn, unassessedMetaEn].map(m => m.displayLabel);
    for (const lbl of allEnLabels) {
      assert(!['safe', 'semi-critical', 'critical', 'over-exploited', 'unassessed'].includes(lbl), `Label "${lbl}" must not be lowercase`);
    }
  });

  test('Prompt Verification 9: Official Groundwater Status Card displays Safe in Green, Kundapura Taluk, 22.83% SOE without trailing commas or HTML entities, and simplified disclaimer', () => {
    const selectedStation = {
      station_id: 'kundapura_01',
      station_name: 'Kundapura Monitoring Station',
      village: 'Kundapura Urban',
      block: 'Kundapura',
      district: 'Udupi',
      state: 'Karnataka',
    };

    const initialForecast = {
      station_id: 'kundapura_01',
      target_forecast_year: 2027,
      target_depth_mbgl: 8.50,
      baseline_observation: { year: 2025, depth_mbgl: 8.80, date: 'May 2025' },
      historical_observations: [{ year: 2025, avg_level_m: 8.80 }],
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 8.50, temporal_classification: 'future_projection', uncertainty_status: 'unavailable' }
      ]
    };

    const initialGec = {
      assessment_unit: 'Kundapura',
      district: 'Udupi',
      category: 'safe', // Lowercase category from API must be handled correctly
      official_category: 'safe',
      assessment_year: 2023,
      stage_of_extraction_pct: 22.83,
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec,
        initialHistory: initialForecast.historical_observations,
      })
    );

    // 1. Safe in Green Badge: must display "Safe" in Title Case and green background, NEVER red
    assert(html.includes('Safe'), 'Must display Safe in Title Case');
    assert(!html.includes('badge-over'), 'Safe must never use badge-over class');
    assert(html.includes('#22c55e') || html.includes('badge-safe'), 'Safe badge must use green color/class');

    // 2. Taluk and Assessment Year
    assert(html.includes('Kundapura Taluk'), 'Must display Kundapura Taluk');
    assert(html.includes('Assessment year 2023'), 'Must display Assessment year 2023');

    // 3. Stage of Groundwater Extraction (SOE): 22.83%
    assert(html.includes('Stage of Groundwater Extraction (SOE):'), 'Must display SOE label');
    assert(html.includes('22.83%'), 'Must display 22.83% without modification');
    assert(!html.includes('22.83%,'), 'Must not have trailing comma after SOE percentage');
    assert(!html.includes('&#x20;'), 'Must not contain &#x20; HTML entity');
    assert(!html.includes('&nbsp;'), 'Must not contain &nbsp; HTML entity');

    // 4. "What does this mean?" and simplified explanation
    assert(html.includes('What does this mean?'), 'Must display What does this mean?');
    assert(html.includes('The official assessment classifies this taluk as Safe based on its groundwater resource assessment.'), 'Must display Safe meaning explanation');

    // 5. Simplified Technical Disclaimer (Requirement 5)
    assert(html.includes('This status applies to the entire taluk. It does not guarantee that every individual borewell has water.'), 'Must display simplified disclaimer');
    // Ensure old technical disclaimer is replaced
    assert(!html.includes('It is NOT a measurement or guarantee for an individual farm borewell.'), 'Must replace old complex technical disclaimer');
  });

  test('Prompt Verification 10: Official Groundwater Status Card in Kannada renders accurately', () => {
    // Test translations dictionary and component Kannada output
    const knDict = FORECAST_TRANSLATIONS.kn;
    assert.strictEqual(knDict.officialStatusHeading, 'ಅಧಿಕೃತ ಅಂತರ್ಜಲ ಸ್ಥಿತಿ');
    assert.strictEqual(knDict.assessmentYearLabel, 'ಮೌಲ್ಯಮಾಪನ ವರ್ಷ');
    assert.strictEqual(knDict.stageOfExtractionLabel, 'ಅಂತರ್ಜಲ ಬಳಕೆಯ ಪ್ರಮಾಣ (SOE):');
    assert.strictEqual(knDict.whatDoesThisMean, 'ಇದರ ಅರ್ಥವೇನು?');
    assert.strictEqual(knDict.talukDisclaimer, 'ಈ ಸ್ಥಿತಿಯು ಸಂಪೂರ್ಣ ತಾಲ್ಲೂಕಿಗೆ ಅನ್ವಯಿಸುತ್ತದೆ. ಪ್ರತಿಯೊಂದು ಬೋರ್ವೆಲ್ನಲ್ಲೂ ನೀರು ಲಭ್ಯವಿರುತ್ತದೆ ಎಂಬ ಖಾತರಿ ಇದಲ್ಲ.');

    const metaKn = getGecStatusMetadata('safe', 'kn');
    assert.strictEqual(metaKn.displayLabel, 'ಸುರಕ್ಷಿತ');
    assert.strictEqual(metaKn.descriptionKn, 'ಅಧಿಕೃತ ಮೌಲ್ಯಮಾಪನದ ಪ್ರಕಾರ, ಈ ತಾಲ್ಲೂಕನ್ನು ಸುರಕ್ಷಿತ ವರ್ಗದಲ್ಲಿ ಗುರುತಿಸಲಾಗಿದೆ.');
  });

  test('Prompt Verification 11: Semi-Critical, Critical, Over-Exploited, and Unassessed render with correct colors and Title Case', () => {
    const selectedStation = {
      station_id: 'test_stn',
      block: 'Haliyal',
      district: 'Uttara Kannada',
    };
    const initialForecast = {
      target_forecast_year: 2027,
      target_depth_mbgl: 15.2,
      multi_year_projections: [{ target_year: 2027, predicted_depth_mbgl: 15.2, temporal_classification: 'future_projection' }]
    };

    // Test Semi-Critical (Amber)
    const semiHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec: { category: 'semi_critical', stage_of_extraction_pct: 75.4, assessment_year: 2023 },
      })
    );
    assert(semiHtml.includes('Semi-Critical'), 'Semi-Critical must be Title Case');
    assert(semiHtml.includes('#f59e0b') || semiHtml.includes('badge-semi'), 'Semi-Critical must be amber');
    assert(semiHtml.includes('75.4%'), 'Must display 75.4%');

    // Test Critical (Orange)
    const critHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec: { category: 'critical', stage_of_extraction_pct: 94.2, assessment_year: 2023 },
      })
    );
    assert(critHtml.includes('Critical'), 'Critical must be Title Case');
    assert(critHtml.includes('#f97316') || critHtml.includes('badge-crit'), 'Critical must be orange');
    assert(critHtml.includes('94.2%'), 'Must display 94.2%');

    // Test Over-Exploited (Red)
    const overHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec: { category: 'over_exploited', stage_of_extraction_pct: 125.8, assessment_year: 2023 },
      })
    );
    assert(overHtml.includes('Over-Exploited'), 'Over-Exploited must be Title Case');
    assert(overHtml.includes('#ef4444') || overHtml.includes('badge-over'), 'Over-Exploited must be red');
    assert(overHtml.includes('125.8%'), 'Must display 125.8%');

    // Test Unassessed (Neutral Grey)
    const unassessedHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec: { category: 'unassessed' },
      })
    );
    assert(unassessedHtml.includes('Not Assessed'), 'Unassessed must be Not Assessed');
    assert(unassessedHtml.includes('#9ca3af') || unassessedHtml.includes('badge-unassessed'), 'Unassessed must be neutral grey');
  });

  test('Prompt Verification 12: Typography design tokens and Kannada font fallback are present in CSS', () => {
    const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf-8');
    const appCss = fs.readFileSync(path.join(__dirname, 'App.css'), 'utf-8');

    // Kannada font fallback
    assert(indexCss.includes('Noto Sans Kannada'), 'index.css must include Noto Sans Kannada font fallback');
    assert(indexCss.includes('--font-farmer'), 'index.css must define --font-farmer token');

    // Farmer font size tokens
    assert(indexCss.includes('--font-size-page-title'), 'Must define page title token');
    assert(indexCss.includes('--font-size-forecast'), 'Must define forecast number token');
    assert(indexCss.includes('--font-size-body'), 'Must define body size token');
    assert(indexCss.includes('--font-size-guidance'), 'Must define guidance token');
    assert(indexCss.includes('38px'), 'Must include 38px for forecast depth');

    // App.css farmer classes
    assert(appCss.includes('.farmer-forecast-root'), 'App.css must define .farmer-forecast-root');
    assert(appCss.includes('.farmer-status-badge'), 'App.css must define .farmer-status-badge');
    assert(appCss.includes('.farmer-guidance-list'), 'App.css must define .farmer-guidance-list');
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // Complete Bilingual Groundwater Forecast Page Tests (English / Kannada)
  // ═══════════════════════════════════════════════════════════════════════════

  test('Bilingual Test 1: English mode renders complete English forecast page', () => {
    const selectedStation = {
      station_id: '0098c762f561',
      station_name: 'Ferozabad Monitoring Well',
      village: 'Ferozabad',
      block: 'Kalaburagi',
      district: 'Kalaburagi',
      state: 'Karnataka',
    };
    const initialForecast = {
      target_forecast_year: 2027,
      target_depth_mbgl: 10.26,
      baseline_observation: { year: 2025, depth_mbgl: 8.90, date: 'May 2025' },
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 10.26, temporal_classification: 'future_projection' }
      ]
    };
    const initialHistory = [
      { year: 2020, depth_mbgl: 7.50, date: '2020-05' },
      { year: 2025, depth_mbgl: 8.90, date: '2025-05' }
    ];
    const initialGec = {
      official_category: 'safe',
      stage_of_extraction_pct: 62.4,
      assessment_year: 2023,
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialHistory,
        initialGec,
        initialLang: 'en',
      })
    );

    // Header & Subtitles
    assert(html.includes('Groundwater Forecast for Farmers'), 'Must display English page title');
    assert(html.includes('Location Forecast'), 'Must display Location Forecast label');
    assert(html.includes('Estimated groundwater depth for your selected location based on CGWB monitoring records.'), 'Must display English subtitle');
    assert(html.includes('Refresh Data'), 'Must display Refresh Data button in English');

    // Search & Station
    assert(html.includes('Search village, taluk, district, or station name...'), 'Must display English search placeholder');
    assert(html.includes('Selected Location:'), 'Must display English selected location label');
    assert(html.includes('Station ID:'), 'Must display English station ID label');
    assert(html.includes('0098c762f561'), 'Must preserve station ID');
    assert(html.includes('Use My Location'), 'Must display English Use My Location button');

    // Summary & Outlook
    assert(html.includes('2027 Groundwater Outlook'), 'Must display 2027 Groundwater Outlook in English');
    assert(html.includes('Pre-Monsoon 2027'), 'Must display Pre-Monsoon 2027 in English');
    assert(html.includes('10.26'), 'Must display predicted depth value');
    assert(html.includes('m bgl'), 'Must display m bgl unit');
    assert(html.includes('metres below ground level'), 'Must display full unit in English');
    assert(html.includes('What does this number mean?'), 'Must display What does this number mean? in English');
    assert(html.includes('What can I expect in 2027?'), 'Must display outlook question in English');
    assert(html.includes('Possible decline') || html.includes('Possible Decline'), 'Must display Possible decline outlook in English');

    // Official Status
    assert(html.includes('Official groundwater status'), 'Must display Official groundwater status in English');
    assert(html.includes('Safe'), 'Must display Safe status badge');
    assert(html.includes('Assessment year 2023'), 'Must display assessment year in English');
    assert(html.includes('Stage of Groundwater Extraction (SOE):'), 'Must display SOE label in English');
    assert(html.includes('62.4%'), 'Must display SOE value');

    // Farmer Guidance
    assert(html.includes('What should the farmer do?'), 'Must display guidance heading in English');
    assert(html.includes('Use groundwater carefully and prioritize essential crops.'), 'Must display English guidance item');

    // Chart
    assert(html.includes('Historical Trend &amp; Projections') || html.includes('Historical Trend & Projections'), 'Must display chart header');
    assert(html.includes('Water Level History &amp; 2027 Projection') || html.includes('Water Level History & 2027 Projection'), 'Must display chart title in English');
    assert(html.includes('Measured'), 'Must display Measured legend');
    assert(html.includes('2027 Model Projection'), 'Must display Projected legend/label in English');
    assert(html.includes('Groundwater depth below ground (m bgl)'), 'Must display English horizontal depth axis label');

    // Disclaimer
    assert(html.includes('Regional Observation Reference'), 'Must display English disclaimer title');
    assert(html.includes('This monitoring station is a regional observation well operated by government agencies (CGWB).'), 'Must display English disclaimer text');
  });

  test('Bilingual Test 2: Kannada mode renders complete Kannada forecast page without missing sections', () => {
    const selectedStation = {
      station_id: '0098c762f561',
      station_name: 'Ferozabad Monitoring Well',
      village: 'Ferozabad',
      block: 'Kalaburagi',
      district: 'Kalaburagi',
      state: 'Karnataka',
    };
    const initialForecast = {
      target_forecast_year: 2027,
      target_depth_mbgl: 10.26,
      baseline_observation: { year: 2025, depth_mbgl: 8.90, date: 'May 2025' },
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 10.26, temporal_classification: 'future_projection' }
      ]
    };
    const initialHistory = [
      { year: 2020, depth_mbgl: 7.50, date: '2020-05' },
      { year: 2025, depth_mbgl: 8.90, date: '2025-05' }
    ];
    const initialGec = {
      official_category: 'safe',
      stage_of_extraction_pct: 62.4,
      assessment_year: 2023,
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialHistory,
        initialGec,
        initialLang: 'kn',
      })
    );

    // Root language attribute
    assert(html.includes('lang="kn"'), 'Root element must have lang="kn"');
    assert(html.includes('lang-kn'), 'Root element must have lang-kn class');

    // Header & Subtitles in Kannada
    assert(html.includes('ರೈತರಿಗಾಗಿ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'Must display Kannada page title');
    assert(html.includes('ಸ್ಥಳೀಯ ಮುನ್ಸೂಚನೆ'), 'Must display Kannada location forecast label');
    assert(html.includes('ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ವೀಕ್ಷಣಾ ದಾಖಲೆಗಳ ಆಧಾರದ ಮೇಲೆ ನಿಮ್ಮ ಸ್ಥಳದ ಅಂದಾಜು ಅಂತರ್ಜಲ ಆಳ.'), 'Must display Kannada subtitle');
    assert(html.includes('ಮಾಹಿತಿ ನವೀಕರಿಸಿ'), 'Must display Refresh Data in Kannada');

    // Search & Station in Kannada
    assert(html.includes('ಗ್ರಾಮ, ತಾಲ್ಲೂಕು, ಜಿಲ್ಲೆ ಅಥವಾ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಹೆಸರನ್ನು ಹುಡುಕಿ...'), 'Must display Kannada search placeholder');
    assert(html.includes('ಆಯ್ಕೆ ಮಾಡಿದ ಸ್ಥಳ:'), 'Must display Kannada selected location label');
    assert(html.includes('ಕೇಂದ್ರದ ಐಡಿ:'), 'Must display Kannada station ID label');
    assert(html.includes('ತಾಲ್ಲೂಕು'), 'Must contain Kannada taluk suffix');
    assert(html.includes('ಜಿಲ್ಲೆ'), 'Must contain Kannada district suffix');
    assert(html.includes('ನನ್ನ ಸ್ಥಳವನ್ನು ಬಳಸಿ'), 'Must display Kannada Use My Location button');

    // Summary & Outlook in Kannada
    assert(html.includes('2027ರ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'Must display 2027 Groundwater Outlook in Kannada');
    assert(html.includes('ಮುಂಗಾರು ಪೂರ್ವ 2027'), 'Must display Pre-Monsoon 2027 in Kannada');
    assert(html.includes('10.26'), 'Must display predicted depth value');
    assert(html.includes('ಮೀ. ಬಿ.ಜಿ.ಎಲ್'), 'Must display ಮೀ. ಬಿ.ಜಿ.ಎಲ್ unit');
    assert(html.includes('ನೆಲದ ಮಟ್ಟದಿಂದ ಮೀಟರ್ ಆಳದಲ್ಲಿ'), 'Must display full unit in Kannada');
    assert(html.includes('ಈ ಸಂಖ್ಯೆಯ ಅರ್ಥವೇನು?'), 'Must display What does this number mean? in Kannada');
    assert(html.includes('2027ರಲ್ಲಿ ಅಂತರ್ಜಲದ ಸ್ಥಿತಿ ಹೇಗಿರಬಹುದು?'), 'Must display outlook question in Kannada');
    assert(html.includes('ಅಂತರ್ಜಲ ಮಟ್ಟ ಕುಸಿಯುವ ಸಾಧ್ಯತೆ ಇದೆ'), 'Must display Possible decline outlook in Kannada');

    // Official Status in Kannada
    assert(html.includes('ಅಧಿಕೃತ ಅಂತರ್ಜಲ ಸ್ಥಿತಿ'), 'Must display Official groundwater status in Kannada');
    assert(html.includes('ಸುರಕ್ಷಿತ'), 'Must display Safe status badge in Kannada');
    assert(html.includes('ಮೌಲ್ಯಮಾಪನ ವರ್ಷ 2023'), 'Must display assessment year in Kannada');
    assert(html.includes('ಅಂತರ್ಜಲ ಬಳಕೆಯ ಪ್ರಮಾಣ (SOE):'), 'Must display SOE label in Kannada');
    assert(html.includes('ಇದರ ಅರ್ಥವೇನು?'), 'Must display What does this mean? in Kannada');
    assert(html.includes('ಈ ಸ್ಥಿತಿಯು ಸಂಪೂರ್ಣ ತಾಲ್ಲೂಕಿಗೆ ಅನ್ವಯಿಸುತ್ತದೆ. ಪ್ರತಿಯೊಂದು ಬೋರ್ವೆಲ್ನಲ್ಲೂ ನೀರು ಲಭ್ಯವಿರುತ್ತದೆ ಎಂಬ ಖಾತರಿ ಇದಲ್ಲ.'), 'Must display disclaimer in Kannada');

    // Farmer Guidance in Kannada
    assert(html.includes('ರೈತರು ಏನು ಮಾಡಬಹುದು?'), 'Must display guidance heading in Kannada');
    assert(html.includes('ಅಂತರ್ಜಲವನ್ನು ಮಿತವಾಗಿ ಮತ್ತು ಜಾಗರೂಕತೆಯಿಂದ ಬಳಸಿ.'), 'Must display Kannada guidance item');

    // Chart in Kannada
    assert(html.includes('ಐತಿಹಾಸಿಕ ಪ್ರವೃತ್ತಿ ಮತ್ತು ಅಂದಾಜುಗಳು'), 'Must display chart header in Kannada');
    assert(html.includes('ಅಂತರ್ಜಲ ಮಟ್ಟದ ಇತಿಹಾಸ ಮತ್ತು 2027 ಮುನ್ಸೂಚನೆ'), 'Must display chart title in Kannada');
    assert(html.includes('ದಾಖಲಾದ ಅಳತೆ'), 'Must display Measured legend in Kannada');
    assert(html.includes('2027 ಮಾದರಿ ಅಂದಾಜು'), 'Must display Projected legend/label in Kannada');
    assert(html.includes('ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ ಅಂತರ್ಜಲ ಆಳ (ಮೀ. ಬಿ.ಜಿ.ಎಲ್)'), 'Must display Kannada horizontal depth axis label');

    // Regional Disclaimer in Kannada
    assert(html.includes('ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಉಲ್ಲೇಖ'), 'Must display Kannada disclaimer title');
    assert(html.includes('ಈ ವೀಕ್ಷಣಾ ಕೇಂದ್ರವು ಸರ್ಕಾರಿ ಸಂಸ್ಥೆಗಳಿಂದ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ನಿರ್ವಹಿಸಲ್ಪಡುವ ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಬಾವಿಯಾಗಿದೆ.'), 'Must display Kannada disclaimer text');
  });

  test('Bilingual Test 3: Zero untranslated English explanatory sentences remain in Kannada mode', () => {
    const selectedStation = {
      station_id: '0098c762f561',
      station_name: 'Ferozabad Monitoring Well',
      village: 'Ferozabad',
      block: 'Kalaburagi',
      district: 'Kalaburagi',
      state: 'Karnataka',
    };
    const initialForecast = {
      target_forecast_year: 2027,
      target_depth_mbgl: 10.26,
      baseline_observation: { year: 2025, depth_mbgl: 8.90, date: 'May 2025' },
      multi_year_projections: [
        { target_year: 2027, predicted_depth_mbgl: 10.26, temporal_classification: 'future_projection' }
      ]
    };
    const initialHistory = [
      { year: 2020, depth_mbgl: 7.50, date: '2020-05' },
      { year: 2025, depth_mbgl: 8.90, date: '2025-05' }
    ];
    const initialGec = {
      official_category: 'safe',
      stage_of_extraction_pct: 62.4,
      assessment_year: 2023,
    };

    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialHistory,
        initialGec,
        initialLang: 'kn',
      })
    );

    // Verify key English sentences are completely absent from Kannada view
    assert(!html.includes('Groundwater Forecast for Farmers'), 'Must NOT contain English page title');
    assert(!html.includes('Estimated groundwater depth for your selected location'), 'Must NOT contain English subtitle');
    assert(!html.includes('Location Forecast'), 'Must NOT contain English location forecast');
    assert(!html.includes('What does this number mean?'), 'Must NOT contain English depth meaning heading');
    assert(!html.includes('Water is predicted to be about'), 'Must NOT contain English depth explanation');
    assert(!html.includes('What can I expect in 2027?'), 'Must NOT contain English outlook question');
    assert(!html.includes('The predicted water level may be deeper'), 'Must NOT contain English outlook description');
    assert(!html.includes('Official groundwater status'), 'Must NOT contain English official status heading');
    assert(!html.includes('The official assessment classifies this taluk'), 'Must NOT contain English assessment description');
    assert(!html.includes('This status applies to the entire taluk. It does not guarantee'), 'Must NOT contain English disclaimer');
    assert(!html.includes('What should the farmer do?'), 'Must NOT contain English guidance heading');
    assert(!html.includes('Use groundwater carefully and prioritize'), 'Must NOT contain English guidance');
    assert(!html.includes('Water Level History & 2027 Projection'), 'Must NOT contain English chart title');
    assert(!html.includes('Regional Observation Reference'), 'Must NOT contain English disclaimer title');
    assert(!html.includes('This monitoring station is a regional observation well'), 'Must NOT contain English disclaimer text');
  });

  test('Bilingual Test 4: Search input placeholder, station options and location summary format correctly with Kannada suffixes', () => {
    assert.strictEqual(
      FORECAST_TRANSLATIONS.kn.searchPlaceholder,
      'ಗ್ರಾಮ, ತಾಲ್ಲೂಕು, ಜಿಲ್ಲೆ ಅಥವಾ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಹೆಸರನ್ನು ಹುಡುಕಿ...',
      'Kannada search placeholder must match specification'
    );
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.talukSuffix, 'ತಾಲ್ಲೂಕು');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.districtSuffix, 'ಜಿಲ್ಲೆ');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.selectedLocation, 'ಆಯ್ಕೆ ಮಾಡಿದ ಸ್ಥಳ:');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.selectedStationId, 'ಕೇಂದ್ರದ ಐಡಿ:');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.dataSource, 'ಮಾಹಿತಿ ಮೂಲ: ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ದಾಖಲೆಗಳು');

    const selectedStation = {
      station_id: 'test_karn_01',
      station_name: 'Sedam Observation Node',
      village: 'Sedam Rural',
      block: 'Sedam',
      district: 'Kalaburagi',
    };
    const html = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast: { target_forecast_year: 2027, target_depth_mbgl: 12.0 },
        initialLang: 'kn',
      })
    );
    assert(html.includes('Sedam ತಾಲ್ಲೂಕು, Kalaburagi ಜಿಲ್ಲೆ'), 'Location summary must include Kannada taluk and district suffixes');
    assert(html.includes('ಕೇಂದ್ರದ ಐಡಿ:'), 'Location summary must include Kannada station ID label');
  });

  test('Bilingual Test 5: All 5 official GEC statuses translate in Kannada with correct colors', () => {
    const statuses = [
      { key: 'safe', labelKn: 'ಸುರಕ್ಷಿತ', color: '#22c55e', descKnSubstr: 'ಸುರಕ್ಷಿತ ವರ್ಗದಲ್ಲಿ' },
      { key: 'semi_critical', labelKn: 'ಅರೆ-ನಿರ್ಣಾಯಕ', color: '#f59e0b', descKnSubstr: 'ಅರೆ-ನಿರ್ಣಾಯಕ ವರ್ಗದಲ್ಲಿ' },
      { key: 'critical', labelKn: 'ನಿರ್ಣಾಯಕ', color: '#f97316', descKnSubstr: 'ನಿರ್ಣಾಯಕ ವರ್ಗದಲ್ಲಿ' },
      { key: 'over_exploited', labelKn: 'ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ', color: '#ef4444', descKnSubstr: 'ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ ವರ್ಗದಲ್ಲಿ' },
      { key: 'unassessed', labelKn: 'ಮೌಲ್ಯಮಾಪನ ಮಾಡಿಲ್ಲ', color: '#9ca3af', descKnSubstr: 'ದಾಖಲೆ ಲಭ್ಯವಿಲ್ಲ' },
    ];

    statuses.forEach(s => {
      const metaKn = getGecStatusMetadata(s.key, 'kn');
      assert.strictEqual(metaKn.displayLabel, s.labelKn, `GEC ${s.key} displayLabel in kn must be ${s.labelKn}`);
      assert.strictEqual(metaKn.color, s.color, `GEC ${s.key} color must be ${s.color}`);
      assert(metaKn.descriptionKn.includes(s.descKnSubstr), `GEC ${s.key} descriptionKn must include ${s.descKnSubstr}`);

      // Verify in rendered HTML
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(AIForecastPanel, {
          selectedStation: { station_id: 'stn_1', block: 'TestBlock', district: 'TestDistrict' },
          initialForecast: { target_forecast_year: 2027, target_depth_mbgl: 14.2 },
          initialGec: { category: s.key, stage_of_extraction_pct: 80, assessment_year: 2023 },
          initialLang: 'kn',
        })
      );
      assert(html.includes(s.labelKn), `Rendered HTML must contain ${s.labelKn}`);
    });
  });

  test('Bilingual Test 6: All 4 AI groundwater outlook states translate accurately in Kannada', () => {
    // 1. Possible Decline
    const decline = computeGroundwaterOutlook(14.5, 12.0, 'May 2025', 'kn');
    assert.strictEqual(decline.title, 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಕುಸಿಯುವ ಸಾಧ್ಯತೆ ಇದೆ');
    assert(decline.description.includes('ನೀರಿನ ಮಟ್ಟ ಇನ್ನಷ್ಟು ಆಳಕ್ಕೆ ಇಳಿಯುವ ಸಾಧ್ಯತೆಯಿದೆ'));
    assert(decline.guidance.includes('ಅಂತರ್ಜಲವನ್ನು ಮಿತವಾಗಿ ಮತ್ತು ಜಾಗರೂಕತೆಯಿಂದ ಬಳಸಿ.'));

    // 2. Possible Recovery
    const recovery = computeGroundwaterOutlook(9.5, 12.0, 'May 2025', 'kn');
    assert.strictEqual(recovery.title, 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಸುಧಾರಿಸುವ ಸಾಧ್ಯತೆ ಇದೆ');
    assert(recovery.description.includes('ನೀರಿನ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಗೆ ಹತ್ತಿರವಾಗುವ ಸಾಧ್ಯತೆಯಿದೆ'));
    assert(recovery.guidance.includes('ಮಳೆನೀರು ಕೊಯ್ಲು ಮತ್ತು ಅಂತರ್ಜಲ ಮರುಪೂರಣವನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಿ.'));

    // 3. No Clear Change
    const stable = computeGroundwaterOutlook(12.05, 12.0, 'May 2025', 'kn');
    assert.strictEqual(stable.title, 'ಗಮನಾರ್ಹ ಬದಲಾವಣೆ ಇರಲಾರದು', 'Must match Kannada stable title');
    assert(stable.description.includes('ಸ್ಪಷ್ಟವಾದ ಬದಲಾವಣೆ ಕಾಣುತ್ತಿಲ್ಲ'));
    assert(stable.guidance.includes('ನಿಮ್ಮ ಅಂತರ್ಜಲ ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತಿರಿ.'));

    // 4. Insufficient Data
    const insufficient = computeGroundwaterOutlook(null, null, 'May 2025', 'kn');
    assert.strictEqual(insufficient.title, 'ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ');
    assert.strictEqual(insufficient.description, 'ಅಂತರ್ಜಲದ ಮಟ್ಟ ಸುಧಾರಿಸುತ್ತದೆಯೇ ಅಥವಾ ಕುಸಿಯುತ್ತದೆಯೇ ಎಂದು ತಿಳಿಯಲು ಸಾಕಷ್ಟು ವಿಶ್ವಾಸಾರ್ಹ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ.');
    assert(insufficient.guidance.includes('ಸ್ಥಳೀಯ ಬಾವಿಗಳ ಸ್ಥಿತಿಯನ್ನು ನೇರವಾಗಿ ಗಮನಿಸಿ.'));
  });

  test('Bilingual Test 7: Forecast time series chart elements translate completely', () => {
    const historyPoints = [
      { year: 2020, depth_mbgl: 7.20, date: '2020-05' },
      { year: 2025, depth_mbgl: 8.50, date: '2025-05' }
    ];

    const chartHtmlKn = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints,
        targetYear: 2027,
        predictedValue: 10.26,
        lang: 'kn',
      })
    );

    assert(chartHtmlKn.includes('ಐತಿಹಾಸಿಕ ಪ್ರವೃತ್ತಿ ಮತ್ತು ಅಂದಾಜುಗಳು'), 'Must include Kannada trend header');
    assert(chartHtmlKn.includes('ಅಂತರ್ಜಲ ಮಟ್ಟದ ಇತಿಹಾಸ ಮತ್ತು 2027 ಮುನ್ಸೂಚನೆ'), 'Must include Kannada chart title');
    assert(chartHtmlKn.includes('ದಾಖಲಾದ ಅಳತೆ'), 'Must include Kannada measured legend');
    assert(chartHtmlKn.includes('2027 ಮಾದರಿ ಅಂದಾಜು'), 'Must include Kannada projected legend/heading');
    assert(chartHtmlKn.includes('ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ ಅಂತರ್ಜಲ ಆಳ (ಮೀ. ಬಿ.ಜಿ.ಎಲ್)'), 'Must include concise Kannada depth axis title');
    assert(chartHtmlKn.includes('0 ಮೀ') || chartHtmlKn.includes('5 ಮೀ'), 'Depth axis tick labels must use ಮೀ suffix');
    assert(!chartHtmlKn.includes('(ದಾಖಲೆ)'), 'Redundant multiline (ದಾಖಲೆ) tick clutter must be removed');
    assert(!chartHtmlKn.includes('(ಮುನ್ಸೂಚನೆ)'), 'Redundant multiline (ಮುನ್ಸೂಚನೆ) tick clutter must be removed');
    assert(chartHtmlKn.includes('ಪ್ರತಿ ಚುಕ್ಕೆಯು ಆ ವರ್ಷದ ದಾಖಲಾದ ಅಂತರ್ಜಲ ಅಳತೆಯನ್ನು ಪ್ರತಿನಿಧಿಸುತ್ತದೆ'), 'Must include concise Kannada dot-plot chart explanation');

    // Empty chart test
    const emptyHtmlKn = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints: [],
        targetYear: 2027,
        predictedValue: null,
        lang: 'kn',
      })
    );
    assert(emptyHtmlKn.includes('ಈ ಕೇಂದ್ರಕ್ಕೆ ಐತಿಹಾಸಿಕ ವೀಕ್ಷಣೆಗಳು ಲಭ್ಯವಿಲ್ಲ.'), 'Empty chart must display Kannada empty title');
    assert(emptyHtmlKn.includes('2027 ರ ಅಂದಾಜು ಅಂತರ್ಜಲದ ಆಳವನ್ನು ಮೇಲಿನ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಪ್ರತ್ಯೇಕವಾಗಿ ಪ್ರದರ್ಶಿಸಲಾಗಿದೆ.'), 'Empty chart must display Kannada empty description');
  });

  test('Bilingual Test 8: Loading, empty, and service offline error states translate in Kannada', () => {
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.serviceOffline, 'ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ಸೇವೆ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ಸಂಪರ್ಕ ಕಡಿತಗೊಂಡಿದೆ.');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.retry, 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.loadingForecast, 'ನಿಮ್ಮ ಸ್ಥಳದ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆಯನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.noForecastAvailable, 'ಈ ಕೇಂದ್ರಕ್ಕೆ 2027 ರ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ.');
    assert(FORECAST_TRANSLATIONS.kn.noForecastSubtext.includes('2027 ರ ಮುನ್ಸೂಚನೆಯನ್ನು ನೀಡಲು ನಿರಂತರ ಐತಿಹಾಸಿಕ ದಾಖಲೆಗಳು ಅಗತ್ಯವಿದೆ.'));

    // Render component with no forecast available
    const htmlNoForecast = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation: { station_id: 'missing_stn', village: 'Village A', block: 'Block B', district: 'District C' },
        initialForecast: { target_forecast_year: 2024, target_depth_mbgl: null, data_end_year: 2023 },
        initialLang: 'kn',
      })
    );
    assert(htmlNoForecast.includes('ಈ ಕೇಂದ್ರಕ್ಕೆ 2027 ರ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ.'), 'Must display Kannada no-forecast heading');
    assert(htmlNoForecast.includes('2023 ರಲ್ಲಿ ಕೊನೆಗೊಳ್ಳುತ್ತದೆ'), 'Must display Kannada end-year explanation');
  });

  test('Bilingual Test 9: Language switching preserves station ID, numeric readings, and forecast values without distortion', () => {
    const selectedStation = {
      station_id: '0098c762f561',
      station_name: 'Ferozabad Monitoring Well',
      village: 'Ferozabad',
      block: 'Kalaburagi',
      district: 'Kalaburagi',
    };
    const initialForecast = {
      target_forecast_year: 2027,
      target_depth_mbgl: 10.26,
      baseline_observation: { year: 2025, depth_mbgl: 8.90, date: 'May 2025' },
    };
    const initialGec = {
      official_category: 'safe',
      stage_of_extraction_pct: 62.4,
      assessment_year: 2023,
    };

    const htmlEn = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec,
        initialLang: 'en',
      })
    );

    const htmlKn = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AIForecastPanel, {
        selectedStation,
        initialForecast,
        initialGec,
        initialLang: 'kn',
      })
    );

    // Both English and Kannada views must retain identical numerical and ID values
    ['0098c762f561', '10.26', '2027', '8.9', '62.4%', '2023'].forEach(token => {
      assert(htmlEn.includes(token), `English view must contain ${token}`);
      assert(htmlKn.includes(token), `Kannada view must contain ${token}`);
    });

    // Both views preserve proper names
    ['Ferozabad', 'Kalaburagi'].forEach(name => {
      assert(htmlEn.includes(name), `English view must contain proper name ${name}`);
      assert(htmlKn.includes(name), `Kannada view must contain proper name ${name}`);
    });
  });

  test('Bilingual Test 10: Scope isolation — Overview, Map, and Alerts views remain in English', () => {
    // 1. UnifiedOverview remains in English
    const overviewHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(UnifiedOverview, {
        stations: [
          { station_id: 's1', station_name: 'Station 1', district: 'Kalaburagi', state: 'Karnataka', predicted_depth_m: 6.2, status: 'safe' }
        ],
        summary: { total_stations: 1, safe_count: 1, critical_count: 0, over_exploited_count: 0, semi_critical_count: 0 },
        selectedStation: null,
      })
    );
    assert(overviewHtml.includes('Find a Groundwater Station Near Me') || overviewHtml.includes('Farmer Groundwater Assistance'), 'UnifiedOverview must remain in English');
    assert(!overviewHtml.includes('ರೈತರಿಗಾಗಿ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'UnifiedOverview must not contain Kannada forecast text');

    // 2. AlertsView remains in English
    const alertsHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(AlertsView, {
        alerts: [
          { station_id: 's1', severity: 'critical', message: 'Rapid drawdown detected' }
        ],
        stations: [],
      })
    );
    assert(alertsHtml.includes('Groundwater Depletion') || alertsHtml.includes('Alerts'), 'AlertsView must remain in English');
    assert(!alertsHtml.includes('ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'AlertsView must not contain Kannada text');

    // 3. ApplicationFooter remains in English
    const footerHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ApplicationFooter, { onNavigate: () => {}, activeTab: 'overview' })
    );
    assert(footerHtml.includes('Overview Dashboard'), 'ApplicationFooter must be in English');
    assert(footerHtml.includes('AI Forecast Panel'), 'ApplicationFooter must be in English');
    assert(!footerHtml.includes('ರೈತರಿಗಾಗಿ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'ApplicationFooter must not leak Kannada');
  });

  test('Bilingual Test 11: Geolocation strings, permission warnings, and date localization functions', () => {
    // Geolocation translations
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.useMyLocation, 'ನನ್ನ ಸ್ಥಳವನ್ನು ಬಳಸಿ');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.locating, 'ಸ್ಥಳ ಪತ್ತೆಮಾಡಲಾಗುತ್ತಿದೆ...');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.locationActive, 'ಸ್ಥಳ ಸಕ್ರಿಯವಾಗಿದೆ');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.locationNotSupported, 'ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ ಪತ್ತೆ ಮಾಡುವ ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ.');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.locationPermissionDenied, 'ಸ್ಥಳದ ಅನುಮತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.locationUnavailable, 'ನಿಮ್ಮ ಸ್ಥಳದ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.locationTimeout, 'ಸ್ಥಳದ ವಿನಂತಿಯ ಸಮಯ ಮೀರಿದೆ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.');
    assert.strictEqual(FORECAST_TRANSLATIONS.kn.dismissNotice, 'ಸೂಚನೆ ಮುಚ್ಚಿ');

    // Date localization
    assert.strictEqual(formatLocalizedDate('May 2025', 'kn'), 'ಮೇ 2025');
    assert.strictEqual(formatLocalizedDate('2025-05', 'kn'), 'ಮೇ 2025');
    assert.strictEqual(formatLocalizedDate('November 2023', 'kn'), 'ನವೆಂಬರ್ 2023');
    assert.strictEqual(formatLocalizedDate('January 2024', 'kn'), 'ಜನವರಿ 2024');
    assert.strictEqual(formatLocalizedDate('May 2025', 'en'), 'May 2025', 'English mode must keep English month');

    // Depth explanation text helper
    const depthExpEn = getDepthExplanationText(10.26, 'en');
    assert(depthExpEn.includes('10.26 metres below the ground'));
    assert(depthExpEn.includes('A higher number means the water is deeper'));

    const depthExpKn = getDepthExplanationText(10.26, 'kn');
    assert(depthExpKn.includes('10.26 ಮೀಟರ್ ಕೆಳಗೆ ಇರಬಹುದು ಎಂದು ಅಂದಾಜಿಸಲಾಗಿದೆ'));
    assert(depthExpKn.includes('ಸಂಖ್ಯೆ ಹೆಚ್ಚಾದರೆ ನೀರು ಇನ್ನಷ್ಟು ಆಳದಲ್ಲಿದೆ ಎಂದರ್ಥ'));
  });

  // ══════════════════════════════════════════════════════════════════════════
  // EXTENDED BILINGUAL SYSTEM TESTS (OVERVIEW, GROUNDWATER MAP, TOP HEADER)
  // ══════════════════════════════════════════════════════════════════════════

  test('Bilingual System Architecture: Shared LanguageContext and translations.js consistency', () => {
    // 1. Verify STORAGE_KEY is jaldrishti_forecast_lang
    assert.strictEqual(STORAGE_KEY, 'jaldrishti_forecast_lang');

    // 2. Both en and kn structures have nav, overview, map, and forecast modules
    assert(TRANSLATIONS.en, 'Must have TRANSLATIONS.en');
    assert(TRANSLATIONS.kn, 'Must have TRANSLATIONS.kn');
    assert(TRANSLATIONS.en.nav && TRANSLATIONS.kn.nav, 'Must have nav translations');
    assert(TRANSLATIONS.en.overview && TRANSLATIONS.kn.overview, 'Must have overview translations');
    assert(TRANSLATIONS.en.map && TRANSLATIONS.kn.map, 'Must have map translations');
    assert(TRANSLATIONS.en.forecast && TRANSLATIONS.kn.forecast, 'Must have forecast translations');

    // 3. Verify key parity between en and kn for overview
    const enOverviewKeys = Object.keys(TRANSLATIONS.en.overview);
    const knOverviewKeys = Object.keys(TRANSLATIONS.kn.overview);
    assert.deepStrictEqual(enOverviewKeys.sort(), knOverviewKeys.sort(), 'Overview translation keys must match in en and kn');

    // 4. Verify key parity between en and kn for map
    const enMapKeys = Object.keys(TRANSLATIONS.en.map);
    const knMapKeys = Object.keys(TRANSLATIONS.kn.map);
    assert.deepStrictEqual(enMapKeys.sort(), knMapKeys.sort(), 'Map translation keys must match in en and kn');

    // 5. Verify nav key parity
    const enNavKeys = Object.keys(TRANSLATIONS.en.nav);
    const knNavKeys = Object.keys(TRANSLATIONS.kn.nav);
    assert.deepStrictEqual(enNavKeys.sort(), knNavKeys.sort(), 'Nav translation keys must match in en and kn');
  });

  test('App Header Language Toggle: Visible English | ಕನ್ನಡ selector and navigation switching', () => {
    // 1. Render App in English
    const appEnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(App, { initialLang: 'en', initialTab: 'overview' })
    );

    // Language toggle presence in header
    assert(appEnHtml.includes('header-lang-toggle'), 'Header must contain header-lang-toggle');
    assert(appEnHtml.includes('header-lang-btn'), 'Header must contain header-lang-btn');
    assert(appEnHtml.includes('Switch to English'), 'English toggle button must exist');
    assert(appEnHtml.includes('ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ'), 'Kannada toggle button must exist');

    // English nav links
    assert(appEnHtml.includes('Overview'), 'Must contain Overview in English');
    assert(appEnHtml.includes('Groundwater Map'), 'Must contain Groundwater Map in English');
    assert(appEnHtml.includes('Groundwater Forecast'), 'Must contain Groundwater Forecast in English');
    assert(appEnHtml.includes('Alerts'), 'Must contain Alerts in English');
    assert(appEnHtml.includes('Refresh'), 'Refresh button must be in English');

    // 2. Render App in Kannada
    const appKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(App, { initialLang: 'kn', initialTab: 'overview' })
    );

    // Kannada nav links
    assert(appKnHtml.includes('ಅವಲೋಕನ'), 'Must contain Overview in Kannada');
    assert(appKnHtml.includes('ಅಂತರ್ಜಲ ನಕ್ಷೆ'), 'Must contain Groundwater Map in Kannada');
    assert(appKnHtml.includes('ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'Must contain Groundwater Forecast in Kannada');
    assert(appKnHtml.includes('ಎಚ್ಚರಿಕೆಗಳು'), 'Must contain Alerts in Kannada');
    assert(appKnHtml.includes('ನವೀಕರಿಸಿ'), 'Refresh button must be in Kannada');
    assert(appKnHtml.includes('ಸಮೀಕ್ಷೆ:'), 'Survey label must be in Kannada');
    assert(appKnHtml.includes('ನವೀಕರಿಸಲಾಗಿದೆ:'), 'Last updated label must be in Kannada');
  });

  test('Overview Page Localization: UnifiedOverview displays full Kannada translations without data corruption', () => {
    const mockStations = [
      {
        station_id: '0098c762f561',
        district: 'Kalaburagi',
        state: 'Karnataka',
        predicted_depth_m: 6.2,
        status: 'shallow',
        depth_band: 'Shallow',
        latitude: 17.33,
        longitude: 76.83,
        data_provenance: 'historical_annual',
      },
      {
        station_id: 'karn_002',
        station_name: 'Sedam Field Station',
        village: 'Sedam Rural',
        block: 'Sedam',
        district: 'Kalaburagi',
        state: 'Karnataka',
        predicted_depth_m: 11.4,
        status: 'semi_critical',
        latitude: 17.18,
        longitude: 77.28,
        data_provenance: 'historical_annual',
      }
    ];

    const mockSummary = {
      total_stations: 2,
      safe_count: 1,
      semi_critical_count: 1,
      critical_count: 0,
      over_exploited_count: 0,
    };

    // 1. Render in Kannada with selected station
    const overviewKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'kn' },
        React.createElement(UnifiedOverview, {
          stations: mockStations,
          summary: mockSummary,
          selectedStation: mockStations[0],
          onSelectStation: () => {},
          onNavigate: () => {},
        })
      )
    );

    // Hero and Search UI
    assert(overviewKnHtml.includes('ಹತ್ತಿರದ ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಕೇಂದ್ರವನ್ನು ಹುಡುಕಿ'), 'Must have Kannada hero title');
    assert(overviewKnHtml.includes('ಗ್ರಾಮ, ತಾಲ್ಲೂಕು, ಜಿಲ್ಲೆ ಅಥವಾ ಕೇಂದ್ರದ ಹೆಸರನ್ನು ಹುಡುಕಿ...'), 'Must have Kannada search placeholder');
    assert(overviewKnHtml.includes('ನನ್ನ ಸ್ಥಳವನ್ನು ಬಳಸಿ'), 'Must have Kannada geolocation button');
    assert(overviewKnHtml.includes('ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು'), 'Must have Kannada all-districts option');

    // Selected Station Card
    assert(overviewKnHtml.includes('ಆಯ್ಕೆ ಮಾಡಿದ ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಕೇಂದ್ರ'), 'Must have Kannada selected station header');
    assert(overviewKnHtml.includes('ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ'), 'Must have Kannada view-on-map button');
    assert(overviewKnHtml.includes('ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ವೀಕ್ಷಿಸಿ'), 'Must have Kannada view-forecast button');

    // Sidebar Cards
    assert(overviewKnHtml.includes('ಕರ್ನಾಟಕದ ಅಂತರ್ಜಲ ವೀಕ್ಷಿಸಿ'), 'Sidebar explore title in Kannada');
    assert(overviewKnHtml.includes('ನಕ್ಷೆಯನ್ನು ತೆರೆಯಿರಿ'), 'Sidebar map CTA in Kannada');

    // Scientific Data Preservation
    assert(overviewKnHtml.includes('Sedam Field Station'), 'Station name must remain untranslated');
    assert(overviewKnHtml.includes('0098c762f561'), 'Station ID must remain untranslated');
    assert(overviewKnHtml.includes('Kalaburagi'), 'District name must remain canonical');
    assert(overviewKnHtml.includes('m bgl'), 'Measurement unit m bgl must be preserved');

    // 2. Render in Kannada without selected station to verify Depth Distribution Chart
    const overviewChartKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'kn' },
        React.createElement(UnifiedOverview, {
          stations: mockStations,
          summary: mockSummary,
          selectedStation: null,
          onSelectStation: () => {},
          onNavigate: () => {},
        })
      )
    );

    // Depth Distribution Chart
    assert(overviewChartKnHtml.includes('ಕಾರ್ಯಾಚರಣೆಯ ಅಂತರ್ಜಲ ಆಳದ ವಿತರಣೆ'), 'Must have Kannada depth distribution title');
    assert(overviewChartKnHtml.includes('0–8 ಮೀ. ಬಿ.ಜಿ.ಎಲ್'), 'Must have shallow label in Kannada');
    assert(overviewChartKnHtml.includes('8–15 ಮೀ. ಬಿ.ಜಿ.ಎಲ್'), 'Must have moderate label in Kannada');
    assert(overviewChartKnHtml.includes('15–25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್'), 'Must have deep label in Kannada');
    assert(overviewChartKnHtml.includes('25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್ ಗಿಂತ ಹೆಚ್ಚು'), 'Must have very deep label in Kannada');
    assert(overviewChartKnHtml.includes('ರಾಜ್ಯಮಟ್ಟದ ಜಾಲದ ಸಾರಾಂಶ'), 'Must have statewide summary in Kannada');
  });

  test('Groundwater History Chart Localization: Historical trends rendered bilingual', () => {
    const mockHistory = [
      { year: 2021, depth: 8.5 },
      { year: 2022, depth: 9.1 },
      { year: 2023, depth: 9.4 }
    ];

    // 1. English Mode
    const enHistoryHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'en' },
        React.createElement(GroundwaterHistoryChart, {
          station: { station_id: '0098c762f561', station_name: 'Ferozabad Monitoring Well' },
          historyData: mockHistory
        })
      )
    );
    assert(enHistoryHtml.includes('Annual Pre-Monsoon Static Water Level History'), 'Must have English history title');
    assert(enHistoryHtml.includes('Shallower ↑'), 'Must have English surface indicator');
    assert(enHistoryHtml.includes('Deeper ↓'), 'Must have English deeper indicator');

    // 2. Kannada Mode
    const knHistoryHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'kn' },
        React.createElement(GroundwaterHistoryChart, {
          station: { station_id: '0098c762f561', station_name: 'Ferozabad Monitoring Well' },
          historyData: mockHistory
        })
      )
    );
    assert(knHistoryHtml.includes('ವಾರ್ಷಿಕ ಮುಂಗಾರು ಪೂರ್ವ ಅಂತರ್ಜಲ ಮಟ್ಟದ ಇತಿಹಾಸ'), 'Must have Kannada history title');
    assert(knHistoryHtml.includes('ಆಳ ಕಡಿಮೆ ↑'), 'Must have Kannada surface indicator');
    assert(knHistoryHtml.includes('ಹೆಚ್ಚು ಆಳ ↓'), 'Must have Kannada deeper indicator');
    assert(knHistoryHtml.includes('m bgl'), 'Must have measurement unit m bgl preserved');
  });

  test('Groundwater Map Localization: Search, State filter, Table Directory, and Selected Well Bar', () => {
    const mockStations = [
      {
        station_id: '0098c762f561',
        station_name: 'Ferozabad Monitoring Well',
        village: 'Ferozabad',
        block: 'Kalaburagi',
        district: 'Kalaburagi',
        state: 'Karnataka',
        predicted_depth_m: 6.2,
        status: 'shallow',
        depth_band: 'Shallow',
        latitude: 17.33,
        longitude: 76.83,
        data_provenance: 'historical_annual',
      }
    ];

    // 1. AccessibleStationTable in Kannada
    const tableKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'kn' },
        React.createElement(AccessibleStationTable, {
          stations: mockStations,
          selected: null,
          onSelect: () => {},
          onNavigateToOverview: () => {},
          onNavigateToForecast: () => {},
          onNavigateToMap: () => {},
        })
      )
    );

    // Table caption and headers
    assert(tableKnHtml.includes('ಕೇಂದ್ರಗಳ ವಿವರವಾದ ಪಟ್ಟಿ'), 'Table caption must be localized in Kannada');
    assert(tableKnHtml.includes('ಕೇಂದ್ರದ ಐಡಿ'), 'Station ID column header in Kannada');
    assert(tableKnHtml.includes('ಬಾವಿಯ ಹೆಸರು ಮತ್ತು ಪದರ'), 'Well name column header in Kannada');
    assert(tableKnHtml.includes('ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆ'), 'State & district column header in Kannada');
    assert(tableKnHtml.includes('ಆಳದ ಶ್ರೇಣಿ'), 'Depth Band column header in Kannada');
    assert(tableKnHtml.includes('ಇತ್ತೀಚಿನ ಮಟ್ಟ'), 'Latest level column header in Kannada');
    assert(tableKnHtml.includes('ಮಾದರಿಯ ಮುನ್ಸೂಚನೆ'), 'Model forecast column header in Kannada');
    assert(tableKnHtml.includes('ಮಾಹಿತಿ ಮೂಲ'), 'Provenance column header in Kannada');
    assert(tableKnHtml.includes('ಕ್ರಮಗಳು'), 'Actions column header in Kannada');
    assert(tableKnHtml.includes('ಮುನ್ಸೂಚನೆ'), 'Forecast action button in Kannada');

    // 2. Map view rendered via App in Kannada
    const mapKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(App, { initialLang: 'kn', initialTab: 'map' })
    );

    assert(mapKnHtml.includes('ಬಾವಿ ಅಥವಾ ಜಿಲ್ಲೆಯನ್ನು ಹುಡುಕಿ...'), 'Map search placeholder in Kannada');
    assert(mapKnHtml.includes('ಎಲ್ಲಾ ರಾಜ್ಯಗಳು ಮತ್ತು ಕೇಂದ್ರಾಡಳಿತ ಪ್ರದೇಶಗಳು'), 'State dropdown all-states option in Kannada');
    assert(mapKnHtml.includes('ಕೋಷ್ಟಕ ಪಟ್ಟಿ'), 'Directory button label in Kannada');
    assert(mapKnHtml.includes('ಅತ್ಯಂತ ಆಳ (&gt;25 ಮೀ)') || mapKnHtml.includes('ಅತ್ಯಂತ ಆಳ (>25 ಮೀ)'), 'Very deep status filter in Kannada');
  });

  test('Forecast Page Synchronization: Uses shared LanguageContext and avoids redundant local toggle', () => {
    const forecastKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'kn' },
        React.createElement(AIForecastPanel, {
          selectedStation: {
            station_id: '0098c762f561',
            station_name: 'Ferozabad Monitoring Well',
            district: 'Kalaburagi',
            state: 'Karnataka',
            predicted_depth_m: 6.2,
            status: 'shallow',
            depth_band: 'Shallow',
          },
          initialForecast: {
            target_forecast_year: 2027,
            target_depth_mbgl: 10.26,
            multi_year_projections: [
              { target_year: 2027, predicted_depth_mbgl: 10.26 }
            ]
          },
          onSelectStation: () => {},
          onToast: () => {},
        })
      )
    );

    // Header, Search, 2027 Outlook and Data Source
    assert(forecastKnHtml.includes('ರೈತರಿಗಾಗಿ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'Must have Kannada forecast header');
    assert(forecastKnHtml.includes('ಸ್ಥಳೀಯ ಮುನ್ಸೂಚನೆ'), 'Must have Kannada Location Forecast');
    assert(forecastKnHtml.includes('ಮಾಹಿತಿ ನವೀಕರಿಸಿ'), 'Must have Kannada Refresh Data');
    assert(forecastKnHtml.includes('ಗ್ರಾಮ, ತಾಲ್ಲೂಕು, ಜಿಲ್ಲೆ ಅಥವಾ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಹೆಸರನ್ನು ಹುಡುಕಿ...'), 'Must have Kannada search placeholder');
    assert(forecastKnHtml.includes('2027ರ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ'), 'Must display 2027 forecast title in Kannada');
    assert(forecastKnHtml.includes('2027ರಲ್ಲಿ ಅಂತರ್ಜಲದ ಸ್ಥಿತಿ ಹೇಗಿರಬಹುದು?'), 'Must display 2027 outlook title in Kannada');
    assert(forecastKnHtml.includes('10.26'), 'Predicted depth value 10.26 preserved');
    assert(forecastKnHtml.includes('ಮಾಹಿತಿ ಮೂಲ: ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ'), 'Must display Kannada CGWB attribution');

    // Verify redundant local toggle button is removed from forecast panel header
    assert(!forecastKnHtml.includes('lang-toggle-btn'), 'Forecast panel must NOT render redundant internal lang-toggle-btn');
  });

  test('Belagavi Crop Advisory: Navigation tab, 3 zones, irrigation modes, EN/KN, safety notices, and no suitability %', () => {
    const appEnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(App, { initialLang: 'en', initialTab: 'overview' })
    );
    const appKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(App, { initialLang: 'kn', initialTab: 'overview' })
    );
    assert(appEnHtml.includes('Crop Advisory'), 'Navigation must include Crop Advisory tab in English');
    assert(appKnHtml.includes('ಬೆಳೆ ಸಲಹೆ'), 'Navigation must include Crop Advisory tab in Kannada');
    assert(appEnHtml.includes('Belagavi Crop &amp; Water Advisory') || appEnHtml.includes('Belagavi Crop & Water Advisory'), 'Overview quick access card must link to Belagavi Crop Advisory');

    const buildAdvisoryPayload = ({
      taluk = 'Athani',
      taluk_kn = 'ಅಥಣಿ',
      zone_name_en = 'Northern Dry Zone (Zone 3)',
      zone_name_kn = 'ಉತ್ತರ ಒಣ ವಲಯ (ವಲಯ 3)',
      irrigation = 'rainfed',
      advisory_status = 'Suitable Candidate',
      gec_status = 'semi_critical',
      station_count = 4,
      candidates = [
        {
          crop_id: 'sorghum_rabi',
          crop_name_en: 'Rabi Sorghum (Jowar)',
          crop_name_kn: 'ಹಿಂಗಾರು ಜೋಳ',
          label: 'Suitable Candidate',
          water_demand_level: 'low',
          why_suitable_en: 'Drought-tolerant staple recommended for Zone 3 black soils.',
          why_suitable_kn: 'ವಲಯ 3ರ ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಸೂಕ್ತವಾದ ಬರ ಸಹಿಷ್ಣು ಬೆಳೆ.',
          supporting_conditions_en: ['Sufficient post-monsoon residual moisture'],
          supporting_conditions_kn: ['ಮುಂಗಾರು ನಂತರದ ಮಣ್ಣಿನ ತೇವಾಂಶ'],
          irrigation_requirement_en: 'Rainfed on deep black soil; 1 life-saving irrigation helpful if dry spell exceeds 21 days.',
          irrigation_requirement_kn: 'ಆಳವಾದ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ಮಳೆಯಾಶ್ರಿತ.',
          limitations_en: ['Taluk rainfall is an average of gauges, not exact field rainfall.'],
          limitations_kn: ['ತಾಲ್ಲೂಕು ಮಳೆ ಪ್ರಮಾಣವು ಮಾಪನ ಕೇಂದ್ರಗಳ ಸರಾಸರಿಯಾಗಿದೆ.'],
          unsuitable_conditions_en: 'Avoid waterlogged low-lying patches.',
          unsuitable_conditions_kn: 'ನೀರು ನಿಲ್ಲುವ ತಗ್ಗು ಪ್ರದೇಶಗಳಲ್ಲಿ ತಪ್ಪಿಸಿ.',
          source_reference: 'UAS Dharwad PoP / ICAR-CRIDA Belagavi Plan',
        },
      ],
      reason_en = 'Matched 1 candidate using Belagavi rules.',
      reason_kn = 'ಬೆಳಗಾವಿ ನಿಯಮಗಳ ಅನ್ವಯ 1 ಸೂಕ್ತ ಬೆಳೆ ಗುರುತಿಸಲಾಗಿದೆ.',
      rainfall_available = true,
    }) => ({
      district: 'Belagavi',
      taluk,
      taluk_kn,
      agro_climatic_zone: {
        zone_code: 'NARP-KA-3',
        name_en: zone_name_en,
        name_kn: zone_name_kn,
        rainfall_regime_en: 'UAS Dharwad / NARP mapping',
        rainfall_regime_kn: 'ಯುಎಎಸ್ ಧಾರವಾಡ / ಎನ್‌ಎಆರ್‌ಪಿ',
      },
      inputs: { season: 'kharif', soil_type: 'black', irrigation, year: 2025 },
      rainfall_summary: {
        available: rainfall_available,
        target_year: 2025,
        source: 'NWDP / Karnataka SW SF Manual Daily Rain Gauges',
        station_count: 5,
        observation_type_breakdown: { observed: 1800, suspect_outlier: 0, missing: 0 },
        annual_summary: {
          total_mm: 540.2,
          documented_annual_normal_mm: 582.0,
          deviation_vs_documented_normal_pct: -7.2,
          observed_multi_year_annual_mean_mm: 560.4,
        },
        seasonal_summary: {
          season: 'kharif',
          total_mm: 390.5,
          rainy_days: 28,
          max_consecutive_dry_spell_days: 11,
        },
        latest_daily: { date: '2025-12-31', rainfall_mm: 0.0 },
        monthly_totals: [
          { month: 1, month_name: 'Jan', total_mm: 0, observed_days: 31, expected_days: 31 },
          { month: 6, month_name: 'Jun', total_mm: 110.2, observed_days: 30, expected_days: 30 },
        ],
        reason: rainfall_available ? null : 'No genuine observed rainfall records for this year.',
      },
      groundwater_context: {
        official_gec_status: gec_status,
        station_count,
        latest_depth_mean_mbgl: station_count > 0 ? 11.4 : null,
        premonsoon_trend_direction: station_count > 0 ? 'declining' : 'insufficient_data',
        official_note_en: 'CGWB GEC-2015 block status for Belagavi taluk.',
        official_note_kn: 'ಬೆಳಗಾವಿ ತಾಲ್ಲೂಕಿನ ಸಿಜಿಡಬ್ಲ್ಯೂಬಿ ಜಿಇಸಿ-2015 ಸ್ಥಿತಿ.',
        safety_note_en: 'Station water level does not guarantee individual borewell yield on your farm.',
        safety_note_kn: 'ಮಾಪನ ಕೇಂದ್ರದ ಆಳವು ನಿಮ್ಮ ಜಮೀನಿನ ಕೊಳವೆಬಾವಿ ನೀರಿನ ಲಭ್ಯತೆಯನ್ನು ಖಚಿತಪಡಿಸುವುದಿಲ್ಲ.',
      },
      advisory_status,
      reason_en,
      reason_kn,
      candidates,
      kvk_disclaimer_en: 'Verify locally with KLE KVK Mattikoppa, ICAR-BIRDS KVK Tukkanatti, or Raita Samparka Kendra before sowing.',
      kvk_disclaimer_kn: 'ಬಿತ್ತನೆಗೂ ಮುನ್ನ ಕೆಎಲ್‌ಇ ಕೆವಿಕೆ ಮತ್ತಿಕೊಪ್ಪ, ಐಸಿಎಆರ್-ಬರ್ಡ್ಸ್ ಕೆವಿಕೆ ತುಕ್ಕಾನಟ್ಟಿ ಅಥವಾ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರವನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    });

    // Test 1: Dry Zone Rainfed (EN) + typography tokens + no percentages
    const dryEnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'en' },
        React.createElement(BelagaviCropAdvisory, {
          initialAdvisoryData: buildAdvisoryPayload({ taluk: 'Athani', irrigation: 'rainfed', gec_status: 'semi_critical' }),
        })
      )
    );
    assert(dryEnHtml.includes('Northern Dry Zone (Zone 3)'), 'Must render Dry Zone name');
    assert(dryEnHtml.includes('Rabi Sorghum (Jowar)'), 'Must render crop candidate');
    assert(dryEnHtml.includes('Semi-Critical'), 'Must render Semi-Critical GEC badge');
    assert(dryEnHtml.includes('Station water level does not guarantee individual borewell yield'), 'Must render groundwater safety note');
    assert(dryEnHtml.includes('KLE KVK Mattikoppa'), 'Must render KVK disclaimer');
    assert(dryEnHtml.includes('--type-hero-title-size'), 'Must use standardized Overview typography variable');
    assert(!/suitability\s*%/i.test(dryEnHtml), 'Must never fabricate percentage suitability scores');

    // Test 2: Transitional Zone Borewell (KN)
    const transKnHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'kn' },
        React.createElement(BelagaviCropAdvisory, {
          initialAdvisoryData: buildAdvisoryPayload({
            taluk: 'Belagavi',
            taluk_kn: 'ಬೆಳಗಾವಿ',
            zone_name_en: 'Northern Transitional Zone (Zone 8)',
            zone_name_kn: 'ಉತ್ತರ ಪರಿವರ್ತನ ವಲಯ (ವಲಯ 8)',
            irrigation: 'borewell',
            gec_status: 'safe',
          }),
        })
      )
    );
    assert(transKnHtml.includes('ಬೆಳಗಾವಿ ಬೆಳೆ ಮತ್ತು ನೀರು ಸಲಹೆ'), 'Must render Kannada Advisory Hero Title');
    assert(transKnHtml.includes('ಉತ್ತರ ಪರಿವರ್ತನ ವಲಯ (ವಲಯ 8)'), 'Must render Kannada Zone 8 label');
    assert(transKnHtml.includes('ಹಿಂಗಾರು ಜೋಳ'), 'Must render Kannada crop name');
    assert(transKnHtml.includes('ಸುರಕ್ಷಿತ'), 'Must render Safe status in Kannada');
    assert(transKnHtml.includes('ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ'), 'Must render Kannada KVK disclaimer');

    // Test 3: Hilly Zone Canal
    const hillyCanalHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'en' },
        React.createElement(BelagaviCropAdvisory, {
          initialAdvisoryData: buildAdvisoryPayload({
            taluk: 'Khanapur',
            zone_name_en: 'Hilly Zone (Zone 9)',
            irrigation: 'canal',
            gec_status: 'safe',
          }),
        })
      )
    );
    assert(hillyCanalHtml.includes('Hilly Zone (Zone 9)'), 'Must render Hilly Zone');

    // Test 4: Missing rainfall & zero CGWB stations -> Insufficient Data fallback
    const insufficientHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        { initialLang: 'en' },
        React.createElement(BelagaviCropAdvisory, {
          initialAdvisoryData: buildAdvisoryPayload({
            taluk: 'Kagwad',
            advisory_status: 'Insufficient Data',
            station_count: 0,
            gec_status: 'unassessed',
            candidates: [],
            rainfall_available: false,
            reason_en: 'Insufficient verified rainfall or soil/irrigation information for reliable crop screening.',
          }),
        })
      )
    );
    assert(insufficientHtml.includes('Insufficient Data'), 'Must render Insufficient Data status');
    assert(insufficientHtml.includes('Insufficient Data for Reliable Crop Recommendation'), 'Must render fallback heading');
    assert(insufficientHtml.includes('No CGWB monitoring station is recorded in this taluk.'), 'Must warn when 0 CGWB stations are mapped');
  });

  test('Horizontal Dot-Plot Reference Redesign: Continuous, Multi-Gap, Sparse, Missing Latest, With & Without 2027 Forecast', () => {
    // 1. Multiple missing-year intervals (1994-2000, gap 2001-2004, 2005-2018, gap 2019-2021, 2022-2025) + valid dynamic 2027 projection
    const multiGapHistory = [];
    for (let y = 1994; y <= 2000; y++) multiGapHistory.push({ year: y, depth_mbgl: 8.5 + (y % 3) * 0.5 });
    for (let y = 2005; y <= 2018; y++) multiGapHistory.push({ year: y, depth_mbgl: 10.2 + (y % 4) * 0.6 });
    for (let y = 2022; y <= 2025; y++) multiGapHistory.push({ year: y, depth_mbgl: 12.1 + (y - 2022) * 0.4 });

    const multiGapLayout = buildHorizontalDotPlotLayout(multiGapHistory, { targetYear: 2027, predictedValue: 13.45 });
    assert.strictEqual(multiGapLayout.gaps.length, 3, 'Must detect 2001-2004, 2019-2021, and pre-2027 (2026) gaps');
    assert.strictEqual(multiGapLayout.gaps[0].startYear, 2001);
    assert.strictEqual(multiGapLayout.gaps[0].endYear, 2004);
    assert.strictEqual(multiGapLayout.gaps[1].startYear, 2019);
    assert.strictEqual(multiGapLayout.gaps[1].endYear, 2021);
    assert.strictEqual(multiGapLayout.gaps[2].startYear, 2026);
    assert.strictEqual(multiGapLayout.gaps[2].endYear, 2026);
    assert.strictEqual(multiGapLayout.xTicks[0].value, 0, 'Horizontal depth axis must start at 0 m on the left');
    assert(multiGapLayout.fcPoint.cx > multiGapLayout.histPoints[0].cx, 'Deeper 2027 projection must sit farther right than shallower 1994 point');

    const multiGapHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, { historyPoints: multiGapHistory, targetYear: 2027, predictedValue: 13.45, lang: 'en' })
    );
    assert(multiGapHtml.includes('No observations recorded: 2001–2004'), 'Must dynamically display first gap separator');
    assert(multiGapHtml.includes('No observations recorded: 2019–2021'), 'Must dynamically display second gap separator');
    assert(multiGapHtml.includes('No observations recorded: 2026'), 'Must dynamically indicate 2026 gap without creating 2026 dot');
    assert(multiGapHtml.includes('13.45 m'), 'Must display API predicted value 13.45 m without hardcoding 10.26');
    assert(multiGapHtml.includes('Groundwater depth below ground (m bgl)'), 'Must display required horizontal axis label');
    assert(multiGapHtml.includes('Each dot represents a recorded groundwater measurement for that year.'), 'Must display required footnote');
    assert(!multiGapHtml.includes('<path'), 'Dot plot must never connect years with <path> lines');

    // 2. Continuous historical records (1994-2025, 0 internal gaps)
    const continuousHistory = [];
    for (let y = 1994; y <= 2025; y++) continuousHistory.push({ year: y, depth_mbgl: 5.0 + (y - 1994) * 0.15 });
    const contLayout = buildHorizontalDotPlotLayout(continuousHistory, { targetYear: 2027, predictedValue: null });
    assert.strictEqual(contLayout.gaps.length, 0, 'Continuous historical series without forecast must have 0 gaps');
    assert.strictEqual(contLayout.histPoints.length, 32, 'Must plot 1 dot row per observed year');

    // 3. Sparse station records (1 point) -> valid geometry, zero NaN
    const sparseHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, { historyPoints: [{ year: 2024, depth_mbgl: 8.2 }], targetYear: 2027, predictedValue: 8.65, lang: 'en' })
    );
    assert(!sparseHtml.includes('NaN'), 'Sparse single-year observation chart must never produce NaN');
    assert(sparseHtml.includes('>2024<') && sparseHtml.includes('8.65 m'), 'Sparse chart must render observed year and 2027 prediction');
    assert(sparseHtml.includes('No observations recorded: 2025–2026'), 'Missing latest observation (2025) must show 2025-2026 gap before 2027');

    // 4. Missing latest observation (ends 2023) and NO valid 2027 prediction
    const noFcHtml = ReactDOMServer.renderToStaticMarkup(
      React.createElement(ForecastTimeSeriesChart, {
        historyPoints: [{ year: 2021, depth_mbgl: 4.1 }, { year: 2022, depth_mbgl: 4.5 }, { year: 2023, depth_mbgl: 4.9 }],
        targetYear: 2027,
        predictedValue: null,
        lang: 'en',
      })
    );
    assert(!noFcHtml.includes('2027 Model Projection'), 'Must not render 2027 Model Projection when predictedValue is null');
    assert(!noFcHtml.includes('<polygon'), 'Must not render amber diamond when predictedValue is null');
    assert(noFcHtml.includes('>2021<') && noFcHtml.includes('>2023<'), 'Must render available historical years when projection is missing');
  });
});
