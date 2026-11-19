/**
 * JalDrishti Shared Bilingual Localization Dictionary (English & Kannada)
 * Provides centralized translations for Header, Navigation, Overview,
 * Groundwater Map, and Groundwater Forecast.
 * 
 * Rules:
 * - Proper nouns (station names, villages, districts, states) remain untranslated.
 * - Numerical metrics, coordinates, station IDs, and units (m bgl, m) are preserved intact.
 * - Kannada typography uses natural farmer-first phrasing without clipped conjuncts.
 */

export const NAV_TRANSLATIONS = {
  en: {
    overview: 'Overview',
    groundwaterMap: 'Groundwater Map',
    groundwaterForecast: 'Groundwater Forecast',
    alerts: 'Alerts',
    survey: 'Survey:',
    updated: 'Updated:',
    refresh: 'Refresh',
    syncing: 'Syncing...',
    refreshTooltip: 'Refresh telemetry and station observations',
    refreshAria: 'Refresh telemetry data',
    surveyTooltip: 'Latest field observation baseline',
    updatedTooltip: 'Last telemetry pipeline synchronization',
    brandTitle: 'JalDrishti',
    brandAria: 'JalDrishti Home — Return to Overview',
    langEn: 'English',
    langKn: 'ಕನ್ನಡ',
    languageSelector: 'Language Selector',
    openNavMenu: 'Open navigation menu',
    closeNavMenu: 'Close navigation menu',
    closeDrawer: 'Close navigation drawer',
    mobileBaseline: 'Baseline:',
  },
  kn: {
    overview: 'ಅವಲೋಕನ',
    groundwaterMap: 'ಅಂತರ್ಜಲ ನಕ್ಷೆ',
    groundwaterForecast: 'ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ',
    alerts: 'ಎಚ್ಚರಿಕೆಗಳು',
    survey: 'ಸಮೀಕ್ಷೆ:',
    updated: 'ನವೀಕರಿಸಲಾಗಿದೆ:',
    refresh: 'ನವೀಕರಿಸಿ',
    syncing: 'ನವೀಕರಿಸಲಾಗುತ್ತಿದೆ...',
    refreshTooltip: 'ಅಂತರ್ಜಲ ಮಾಹಿತಿ ಮತ್ತು ವೀಕ್ಷಣೆಗಳನ್ನು ನವೀಕರಿಸಿ',
    refreshAria: 'ಅಂತರ್ಜಲ ಮಾಹಿತಿಯನ್ನು ನವೀಕರಿಸಿ',
    surveyTooltip: 'ಇತ್ತೀಚಿನ ಕ್ಷೇತ್ರ ಸಮೀಕ್ಷೆಯ ಆಧಾರ',
    updatedTooltip: 'ಇತ್ತೀಚಿನ ಮಾಹಿತಿ ಸಿಂಕ್ರೊನೈಸೇಶನ್',
    brandTitle: 'JalDrishti',
    brandAria: 'ಜಲದೃಷ್ಟಿ ಮುಖಪುಟ — ಅವಲೋಕನಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    langEn: 'English',
    langKn: 'ಕನ್ನಡ',
    languageSelector: 'ಭಾಷೆ ಆಯ್ಕೆ',
    openNavMenu: 'ಮೆನು ತೆರೆಯಿರಿ',
    closeNavMenu: 'ಮೆನು ಮುಚ್ಚಿ',
    closeDrawer: 'ಮೆನು ಮುಚ್ಚಿ',
    mobileBaseline: 'ಮೂಲ ಸಮೀಕ್ಷೆ:',
  }
};

export const OVERVIEW_TRANSLATIONS = {
  en: {
    // Hero & Search Header
    heroEyebrow: 'Farmer Groundwater Assistance',
    heroTitle: 'Find a Groundwater Station Near Me',
    heroDesc: 'Search by village, taluk, district, or monitoring station to inspect recorded water table levels and view your seasonal AI forecast.',
    searchPlaceholder: 'Search by village, taluk, district, or station name...',
    clearSearch: 'Clear search',
    
    // Geolocation
    useMyLocation: 'Use My Location',
    locating: 'Locating...',
    locationActive: 'Location Active',
    resetLocation: 'Reset',
    locationNotSupported: 'Geolocation is not supported by your browser.',
    locationPermissionDenied: 'Location permission denied. You can search manually by village or district.',
    locationUnavailable: 'Location unavailable. You can search manually by village or district.',
    locationTimeout: 'Location request timed out. You can search manually by village or district.',
    locationPermissionNotGranted: 'Location permission not granted. You can still search manually by village or district.',
    locationDetectedToast: 'Your location detected. Showing nearest stations.',
    resetLocationSort: 'Reset location sort',

    // District Filter & Counts
    allDistricts: 'All Districts ({count})',
    filterByDistrict: 'Filter by district',
    wellsCountSuffix: 'wells',
    showingStations: 'Showing {shown} of {total} matching stations',

    // Prominent Selected Station Action Card
    selectedStationEyebrow: 'Selected Groundwater Station',
    activeSelection: 'Active Selection',
    monitoringStationFallback: 'Monitoring Station',
    talukSuffix: 'Taluk',
    districtSuffix: 'District',
    latestRecordedWaterLevel: 'Latest recorded water level:',
    depthBelowSurface: 'Depth below surface',
    locateOnMap: 'Locate on Map',
    viewGroundwaterForecast: 'View Groundwater Forecast',
    selectedToast: 'Selected {name} in {district}. Click View Forecast to see predictions.',

    // Station Result Cards Grid
    inspectSpecificWell: 'Inspect Specific Monitoring Well',
    resetSearch: 'Reset Search',
    resetFilters: 'Reset Filters',
    selectedBadge: 'Selected',
    distanceFromYou: '{dist} km from you',
    levelLabel: 'Level:',
    showMoreStations: 'Show More Stations ({remaining} remaining)',
    loadingTelemetry: 'Loading monitoring station telemetry...',
    noWellsFound: 'No monitoring wells found',
    noMatchQuery: 'No stations match "{query}". Check village spelling or reset filters.',
    noMatchDistrict: 'No stations match the selected district filter.',

    // Plain Status Mapping
    depthUnavailable: 'Depth: Unavailable',
    unavailable: 'Unavailable',
    noHistoricalObs: 'No historical observation reading recorded for this station.',
    measuredDepthNotAvail: 'Measured groundwater depth is not available in current records.',
    shallowSummary: 'Groundwater table measured within 8 metres of ground surface.',
    moderateSummary: 'Groundwater table measured between 8 and 15 metres below ground surface.',
    deepSummary: 'Groundwater table measured between 15 and 25 metres below ground surface.',
    criticalSummary: 'Groundwater table measured deeper than 25 metres below ground surface.',

    // Operational Depth Distribution Chart
    depthScreeningEyebrow: 'Groundwater Depth Screening',
    depthDistributionTitle: 'Operational Groundwater Depth Distribution',
    depthDistributionSubtitle: 'Distribution of observation wells across operational water-table depth screening thresholds.',
    monitoredWellsCount: '{count} Monitored Observation Wells',
    band0_8Label: '0–8 m bgl',
    band0_8Category: 'Shallow Depth',
    band0_8Desc: 'Water table within 8m bgl. Standard operational envelope.',
    band8_15Label: '8–15 m bgl',
    band8_15Category: 'Moderate Depth',
    band8_15Desc: 'Water table 8–15m deep. Monitored seasonal extraction.',
    band15_25Label: '15–25 m bgl',
    band15_25Category: 'Deep Water Table',
    band15_25Desc: 'Water table 15–25m deep. Elevated multi-year drawdown.',
    bandGt25Label: 'Greater than 25 m bgl',
    bandGt25Category: 'Critical Depth Threshold',
    bandGt25Desc: 'Water table deeper than 25m. High seasonal drying vulnerability.',

    // Right Sidebar Panels
    selectedStationSummary: 'Selected Station Summary',
    depthRangeLabel: 'Depth Range:',
    currentDepthLabel: 'Current Depth:',
    screeningMetricEyebrow: 'Screening Metric',
    statewideSummaryTitle: 'Statewide Network Summary',
    statewideSummaryDesc: 'Based on {total} active monitoring stations in Karnataka with historical observation records.',
    meanDepth: 'Mean Depth',
    shallowBandSummary: '{count} stations in shallow band (0–8m)',
    gisMapEyebrow: 'Interactive GIS Map',
    exploreAquifersTitle: 'Explore Karnataka Aquifers',
    exploreAquifersDesc: 'Inspect station coordinates, regional water tables, and spatial groundwater trends across districts.',
    openInteractiveMap: 'Open Interactive Map',

    // History Chart
    historyEyebrow: '5-Year Historical Groundwater Telemetry',
    historyTitle: 'Annual Pre-Monsoon Static Water Level History',
    readingLabel: '{year} Reading:',
    shallower: 'Shallower ↑',
    deeper: 'Deeper ↓',
    loadingHistory: 'Loading historical observations from database...',
    historyUnavailable: 'Historical Annual Series Unavailable',
    historyUnavailableDesc: 'Continuous multi-year pre-monsoon observations (1994–2025) are recorded for 390 verified Central Ground Water Board (CGWB) observation wells across Karnataka.',
    benchmarkNodeNote: ' This station is a national calibration benchmark reference node.',
    gapNote: '(Dashed segment indicates years with no recorded field survey).',
    trendIncreased: 'Groundwater depth increased by {delta} m between {startYear} and {endYear} (water table declined farther underground).',
    trendDecreased: 'Groundwater depth decreased by {delta} m between {startYear} and {endYear} (water table recovered closer to surface).',
    trendStable: 'Groundwater depth remained stable at {depth} m bgl between {startYear} and {endYear}.',
  },
  kn: {
    // Hero & Search Header
    heroEyebrow: 'ರೈತರ ಅಂತರ್ಜಲ ಸಹಾಯವಾಣಿ',
    heroTitle: 'ಹತ್ತಿರದ ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಕೇಂದ್ರವನ್ನು ಹುಡುಕಿ',
    heroDesc: 'ದಾಖಲಾದ ಅಂತರ್ಜಲ ಮಟ್ಟವನ್ನು ಪರಿಶೀಲಿಸಲು ಮತ್ತು ನಿಮ್ಮ ಕಾಲೋಚಿತ AI ಮುನ್ಸೂಚನೆಯನ್ನು ವೀಕ್ಷಿಸಲು ಗ್ರಾಮ, ತಾಲ್ಲೂಕು, ಜಿಲ್ಲೆ ಅಥವಾ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಮೂಲಕ ಹುಡುಕಿ.',
    searchPlaceholder: 'ಗ್ರಾಮ, ತಾಲ್ಲೂಕು, ಜಿಲ್ಲೆ ಅಥವಾ ಕೇಂದ್ರದ ಹೆಸರನ್ನು ಹುಡುಕಿ...',
    clearSearch: 'ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ',
    
    // Geolocation
    useMyLocation: 'ನನ್ನ ಸ್ಥಳವನ್ನು ಬಳಸಿ',
    locating: 'ಸ್ಥಳ ಹುಡುಕಲಾಗುತ್ತಿದೆ...',
    locationActive: 'ಸ್ಥಳ ಸಕ್ರಿಯವಾಗಿದೆ',
    resetLocation: 'ಮರುಹೊಂದಿಸಿ',
    locationNotSupported: 'ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ ಪತ್ತೆ ಮಾಡುವ ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ.',
    locationPermissionDenied: 'ಸ್ಥಳದ ಅನುಮತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationUnavailable: 'ನಿಮ್ಮ ಸ್ಥಳದ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationTimeout: 'ಸ್ಥಳದ ವಿನಂತಿಯ ಸಮಯ ಮೀರಿದೆ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationPermissionNotGranted: 'ಸ್ಥಳದ ಅನುಮತಿ ದೊರೆತಿಲ್ಲ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationDetectedToast: 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಪತ್ತೆಮಾಡಲಾಗಿದೆ. ಹತ್ತಿರದ ಕೇಂದ್ರಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
    resetLocationSort: 'ಸ್ಥಳ ಮರುಹೊಂದಿಸಿ',

    // District Filter & Counts
    allDistricts: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು ({count})',
    filterByDistrict: 'ಜಿಲ್ಲೆಯ ಮೂಲಕ ಫಿಲ್ಟರ್ ಮಾಡಿ',
    wellsCountSuffix: 'ಬಾವಿಗಳು',
    showingStations: '{total} ಹೊಂದಾಣಿಕೆಯ ಕೇಂದ್ರಗಳಲ್ಲಿ {shown} ಕೇಂದ್ರಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ',

    // Prominent Selected Station Action Card
    selectedStationEyebrow: 'ಆಯ್ಕೆ ಮಾಡಿದ ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಕೇಂದ್ರ',
    activeSelection: 'ಸಕ್ರಿಯ ಆಯ್ಕೆ',
    monitoringStationFallback: 'ವೀಕ್ಷಣಾ ಕೇಂದ್ರ',
    talukSuffix: 'ತಾಲ್ಲೂಕು',
    districtSuffix: 'ಜಿಲ್ಲೆ',
    latestRecordedWaterLevel: 'ಇತ್ತೀಚಿನ ದಾಖಲಾದ ನೀರಿನ ಮಟ್ಟ:',
    depthBelowSurface: 'ನೆಲದ ಮಟ್ಟದಿಂದ ಆಳ',
    locateOnMap: 'ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ',
    viewGroundwaterForecast: 'ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ವೀಕ್ಷಿಸಿ',
    selectedToast: '{district} ಜಿಲ್ಲೆಯ {name} ಕೇಂದ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ. ಮುನ್ಸೂಚನೆಗಳನ್ನು ನೋಡಲು ಮುನ್ಸೂಚನೆ ವೀಕ್ಷಿಸಿ ಕ್ಲಿಕ್ ಮಾಡಿ.',

    // Station Result Cards Grid
    inspectSpecificWell: 'ನಿರ್ದಿಷ್ಟ ವೀಕ್ಷಣಾ ಬಾವಿಯನ್ನು ಪರಿಶೀಲಿಸಿ',
    resetSearch: 'ಹುಡುಕಾಟ ಮರುಹೊಂದಿಸಿ',
    resetFilters: 'ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಮರುಹೊಂದಿಸಿ',
    selectedBadge: 'ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ',
    distanceFromYou: 'ನಿಮ್ಮಿಂದ {dist} ಕಿ.ಮೀ',
    levelLabel: 'ಮಟ್ಟ:',
    showMoreStations: 'ಇನ್ನಷ್ಟು ಕೇಂದ್ರಗಳನ್ನು ತೋರಿಸಿ (ಇನ್ನೂ {remaining} ಉಳಿದಿವೆ)',
    loadingTelemetry: 'ಅಂತರ್ಜಲ ಕೇಂದ್ರದ ಮಾಹಿತಿಯನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...',
    noWellsFound: 'ಯಾವುದೇ ವೀಕ್ಷಣಾ ಕೇಂದ್ರಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    noMatchQuery: '"{query}" ಗೆ ಹೊಂದಾಣಿಕೆಯಾಗುವ ಯಾವುದೇ ಕೇಂದ್ರಗಳಿಲ್ಲ. ಗ್ರಾಮದ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ.',
    noMatchDistrict: 'ಆಯ್ಕೆ ಮಾಡಿದ ಜಿಲ್ಲೆಯ ಫಿಲ್ಟರ್‌ಗೆ ಯಾವುದೇ ಕೇಂದ್ರಗಳು ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ.',

    // Plain Status Mapping
    depthUnavailable: 'ಆಳ: ಲಭ್ಯವಿಲ್ಲ',
    unavailable: 'ಲಭ್ಯವಿಲ್ಲ',
    noHistoricalObs: 'ಈ ಕೇಂದ್ರಕ್ಕೆ ಯಾವುದೇ ಐತಿಹಾಸಿಕ ವೀಕ್ಷಣಾ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',
    measuredDepthNotAvail: 'ಪ್ರಸ್ತುತ ದಾಖಲೆಗಳಲ್ಲಿ ಅಳತೆ ಮಾಡಿದ ಅಂತರ್ಜಲದ ಆಳ ಲಭ್ಯವಿಲ್ಲ.',
    shallowSummary: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 8 ಮೀಟರ್ ಒಳಗಿದೆ.',
    moderateSummary: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 8 ರಿಂದ 15 ಮೀಟರ್ ಆಳದಲ್ಲಿದೆ.',
    deepSummary: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 15 ರಿಂದ 25 ಮೀಟರ್ ಆಳದಲ್ಲಿದೆ.',
    criticalSummary: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 25 ಮೀಟರ್‌ಗಿಂತ ಹೆಚ್ಚು ಆಳದಲ್ಲಿದೆ.',

    // Operational Depth Distribution Chart
    depthScreeningEyebrow: 'ಅಂತರ್ಜಲ ಆಳದ ವರ್ಗೀಕರಣ',
    depthDistributionTitle: 'ಕಾರ್ಯಾಚರಣೆಯ ಅಂತರ್ಜಲ ಆಳದ ವಿತರಣೆ',
    depthDistributionSubtitle: 'ಕಾರ್ಯಾಚರಣೆಯ ಅಂತರ್ಜಲ ಆಳದ ಮಿತಿಗಳ ಆಧಾರದ ಮೇಲೆ ವೀಕ್ಷಣಾ ಬಾವಿಗಳ ವಿತರಣೆ.',
    monitoredWellsCount: '{count} ವೀಕ್ಷಣಾ ಬಾವಿಗಳು',
    band0_8Label: '0–8 ಮೀ. ಬಿ.ಜಿ.ಎಲ್',
    band0_8Category: 'ಆಳವಿಲ್ಲದ ಮಟ್ಟ',
    band0_8Desc: 'ಅಂತರ್ಜಲ ಮಟ್ಟ 8 ಮೀಟರ್ ಒಳಗಿದೆ. ಸಾಮಾನ್ಯ ಮಟ್ಟ.',
    band8_15Label: '8–15 ಮೀ. ಬಿ.ಜಿ.ಎಲ್',
    band8_15Category: 'ಮಧ್ಯಮ ಆಳ',
    band8_15Desc: 'ಅಂತರ್ಜಲ ಮಟ್ಟ 8-15 ಮೀಟರ್ ಆಳದಲ್ಲಿದೆ. ಕಾಲೋಚಿತ ನೀರಿನ ಬಳಕೆ.',
    band15_25Label: '15–25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್',
    band15_25Category: 'ಆಳದ ಅಂತರ್ಜಲ',
    band15_25Desc: 'ಅಂತರ್ಜಲ ಮಟ್ಟ 15-25 ಮೀಟರ್ ಆಳದಲ್ಲಿದೆ. ನೀರಿನ ಮಟ್ಟ ಕುಸಿಯುತ್ತಿದೆ.',
    bandGt25Label: '25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್ ಗಿಂತ ಹೆಚ್ಚು',
    bandGt25Category: 'ನಿರ್ಣಾಯಕ ಆಳದ ಮಿತಿ',
    bandGt25Desc: 'ಅಂತರ್ಜಲ ಮಟ್ಟ 25 ಮೀಟರ್‌ಗಿಂತ ಹೆಚ್ಚು ಆಳದಲ್ಲಿದೆ. ತೀವ್ರ ನೀರಿನ ಕೊರತೆ ಸಾಧ್ಯತೆ.',

    // Right Sidebar Panels
    selectedStationSummary: 'ಆಯ್ಕೆ ಮಾಡಿದ ಕೇಂದ್ರದ ಸಾರಾಂಶ',
    depthRangeLabel: 'ಆಳದ ವ್ಯಾಪ್ತಿ:',
    currentDepthLabel: 'ಪ್ರಸ್ತುತ ಆಳ:',
    screeningMetricEyebrow: 'ಅಂತರ್ಜಲ ಮಾಪನ',
    statewideSummaryTitle: 'ರಾಜ್ಯಮಟ್ಟದ ಜಾಲದ ಸಾರಾಂಶ',
    statewideSummaryDesc: 'ಕರ್ನಾಟಕದಲ್ಲಿ ಐತಿಹಾಸಿಕ ದಾಖಲೆಗಳನ್ನು ಹೊಂದಿರುವ {total} ಸಕ್ರಿಯ ವೀಕ್ಷಣಾ ಕೇಂದ್ರಗಳ ಆಧಾರದ ಮೇಲೆ.',
    meanDepth: 'ಸರಾಸರಿ ಆಳ',
    shallowBandSummary: '{count} ಕೇಂದ್ರಗಳು ಆಳವಿಲ್ಲದ ಮಟ್ಟದಲ್ಲಿವೆ (0–8 ಮೀ)',
    gisMapEyebrow: 'ಸಂವಾದಾತ್ಮಕ ನಕ್ಷೆ',
    exploreAquifersTitle: 'ಕರ್ನಾಟಕದ ಅಂತರ್ಜಲ ವೀಕ್ಷಿಸಿ',
    exploreAquifersDesc: 'ಜಿಲ್ಲಾವಾರು ಅಂತರ್ಜಲ ಮಟ್ಟ, ಸ್ಥಳೀಯ ಪ್ರವೃತ್ತಿಗಳು ಮತ್ತು ಕೇಂದ್ರಗಳನ್ನು ನಕ್ಷೆಯಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.',
    openInteractiveMap: 'ನಕ್ಷೆಯನ್ನು ತೆರೆಯಿರಿ',

    // History Chart
    historyEyebrow: '5 ವರ್ಷಗಳ ಐತಿಹಾಸಿಕ ಅಂತರ್ಜಲ ದಾಖಲೆಗಳು',
    historyTitle: 'ವಾರ್ಷಿಕ ಮುಂಗಾರು ಪೂರ್ವ ಅಂತರ್ಜಲ ಮಟ್ಟದ ಇತಿಹಾಸ',
    readingLabel: '{year} ರ ದಾಖಲೆ:',
    shallower: 'ಆಳ ಕಡಿಮೆ ↑',
    deeper: 'ಹೆಚ್ಚು ಆಳ ↓',
    loadingHistory: 'ಡೇಟಾಬೇಸ್‌ನಿಂದ ಐತಿಹಾಸಿಕ ದಾಖಲೆಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...',
    historyUnavailable: 'ಐತಿಹಾಸಿಕ ವಾರ್ಷಿಕ ಸರಣಿ ಲಭ್ಯವಿಲ್ಲ',
    historyUnavailableDesc: 'ಕರ್ನಾಟಕದಾದ್ಯಂತ 390 ಪರಿಶೀಲಿಸಿದ ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ವೀಕ್ಷಣಾ ಬಾವಿಗಳಿಗೆ ಬಹು-ವರ್ಷಗಳ ಮುಂಗಾರು ಪೂರ್ವ ವೀಕ್ಷಣೆಗಳನ್ನು (1994-2025) ದಾಖಲಿಸಲಾಗಿದೆ.',
    benchmarkNodeNote: ' ಈ ಕೇಂದ್ರವು ರಾಷ್ಟ್ರೀಯ ಮಾಪನಾಂಕ ಉಲ್ಲೇಖ ಕೇಂದ್ರವಾಗಿದೆ.',
    gapNote: '(ಚುಕ್ಕಿ ರೇಖೆಯು ಸಮೀಕ್ಷೆ ದಾಖಲಾಗದ ವರ್ಷಗಳನ್ನು ಸೂಚಿಸುತ್ತದೆ).',
    trendIncreased: '{startYear} ಮತ್ತು {endYear} ನಡುವೆ ಅಂತರ್ಜಲದ ಆಳವು {delta} ಮೀಟರ್ ಹೆಚ್ಚಾಗಿದೆ (ನೀರಿನ ಮಟ್ಟ ಇನ್ನಷ್ಟು ಆಳಕ್ಕೆ ಇಳಿದಿದೆ).',
    trendDecreased: '{startYear} ಮತ್ತು {endYear} ನಡುವೆ ಅಂತರ್ಜಲದ ಆಳವು {delta} ಮೀಟರ್ ಕಡಿಮೆಯಾಗಿದೆ (ನೀರಿನ ಮಟ್ಟ ಮೇಲ್ಮೈಗೆ ಹತ್ತಿರವಾಗಿದೆ).',
    trendStable: '{startYear} ಮತ್ತು {endYear} ನಡುವೆ ಅಂತರ್ಜಲ ಮಟ್ಟವು {depth} ಮೀ. ಬಿ.ಜಿ.ಎಲ್ ನಲ್ಲಿ ಸ್ಥಿರವಾಗಿದೆ.',
  }
};

export const MAP_TRANSLATIONS = {
  en: {
    // Toolbar
    searchMapPlaceholder: 'Search well or district...',
    allStates: 'All States & UTs',
    all: 'All',
    stationsDisplayed: '{count} Stations Displayed',
    tableDirectory: 'Table Directory',
    clearFilter: 'Clear',
    filterActive: 'Filter:',
    loadingWells: 'Loading observation wells...',
    
    // Depth Status Filter Pills & Legend
    statusFilterSafe: '0–8 m bgl',
    statusFilterSemi: '8–15 m bgl',
    statusFilterCrit: '15–25 m bgl',
    statusFilterOver: 'Greater than 25 m bgl',
    statusFilterGt25Short: '> 25 m bgl',

    // Selected Station Drawer / Bar
    selectedMonitoringWell: 'Selected Monitoring Well',
    statusLabel: 'Status',
    currentDepth: 'Current Depth',
    modelForecast: 'Model Forecast',
    aquiferType: 'Aquifer Type',
    copyId: 'Copy ID',
    copyIdTitle: 'Copy Station ID',
    copiedIdToast: 'Copied well ID {id} to clipboard.',
    wellIdToast: 'Well ID: {id}',
    inspectInHydrograph: 'Inspect in Hydrograph',
    hydrographTitle: 'View 5-Year Groundwater Hydrograph on Overview',
    aiForecast: 'AI Forecast',
    aiForecastTitle: 'View AI Groundwater Forecast',
    deselectWell: 'Deselect Well',
    defaultAquifer: 'Unconfined Hard Rock',

    // Map Tooltip
    tooltipDepth: 'Depth:',
    tooltipForecast: 'Forecast:',

    // Table Directory Registry View
    registryEyebrow: 'National Telemetry Registry',
    registryTitle: 'Monitoring Wells Directory',
    registryDesc: 'Filterable registry of groundwater observation wells across India. Search by name, block, or ID to inspect hydrological telemetry.',
    viewOnMap: 'View on Map',
    exportCsv: 'Export CSV',
    csvExportToast: 'CSV telemetry export initiated: Downloading national summary.',
    searchDirectoryPlaceholder: 'Search well name, district, state, ID...',
    allStatesCount: 'All States & UTs ({count})',
    allStatuses: 'All Statuses',
    allSources: 'All Sources',
    cgwbSeries: 'CGWB Series (390)',
    benchmarkNodes: 'Benchmark Nodes (78)',
    tableCaptionTitle: 'Station Directory Registry',
    tableCaptionCount: '{count} stations found · Page {page} of {total}',

    // Table Columns
    colStationId: 'Station ID',
    colWellName: 'Well Name & Aquifer',
    colStateDistrict: 'State & District',
    colCgwbRisk: 'CGWB Risk',
    colLatestLevel: 'Latest Level',
    colModelForecast: 'Model Forecast',
    colProvenance: 'Provenance',
    colActions: 'Actions',

    // Table Row Elements
    provCgwb: 'CGWB Pre-Monsoon',
    provBenchmark: 'Benchmark Series',
    unclassifiedAquifer: 'Unclassified Aquifer',
    actionHydrograph: 'Hydrograph',
    actionForecast: 'Forecast',
    actionMap: 'Map',
    noStationsMatch: 'No groundwater stations match search criteria.',
    prevPage: 'Previous',
    nextPage: 'Next',
    pageOf: 'Page {page} of {total}',
  },
  kn: {
    // Toolbar
    searchMapPlaceholder: 'ಬಾವಿ ಅಥವಾ ಜಿಲ್ಲೆಯನ್ನು ಹುಡುಕಿ...',
    allStates: 'ಎಲ್ಲಾ ರಾಜ್ಯಗಳು ಮತ್ತು ಕೇಂದ್ರಾಡಳಿತ ಪ್ರದೇಶಗಳು',
    all: 'ಎಲ್ಲಾ',
    stationsDisplayed: '{count} ಕೇಂದ್ರಗಳನ್ನು ತೋರಿಸಲಾಗಿದೆ',
    tableDirectory: 'ಕೋಷ್ಟಕ ಪಟ್ಟಿ',
    clearFilter: 'ತೆರವುಗೊಳಿಸಿ',
    filterActive: 'ಫಿಲ್ಟರ್:',
    loadingWells: 'ವೀಕ್ಷಣಾ ಬಾವಿಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...',

    // Depth Status Filter Pills & Legend
    statusFilterSafe: '0–8 ಮೀ. ಬಿ.ಜಿ.ಎಲ್',
    statusFilterSemi: '8–15 ಮೀ. ಬಿ.ಜಿ.ಎಲ್',
    statusFilterCrit: '15–25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್',
    statusFilterOver: '25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್ ಗಿಂತ ಹೆಚ್ಚು',
    statusFilterGt25Short: '> 25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್',

    // Selected Station Drawer / Bar
    selectedMonitoringWell: 'ಆಯ್ಕೆ ಮಾಡಿದ ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಬಾವಿ',
    statusLabel: 'ಸ್ಥಿತಿ',
    currentDepth: 'ಪ್ರಸ್ತುತ ಆಳ',
    modelForecast: 'ಮಾದರಿಯ ಮುನ್ಸೂಚನೆ',
    aquiferType: 'ಅಂತರ್ಜಲಧಾರಕ ಪದರದ ವಿಧ',
    copyId: 'ಐಡಿ ನಕಲಿಸಿ',
    copyIdTitle: 'ಕೇಂದ್ರದ ಐಡಿ ನಕಲಿಸಿ',
    copiedIdToast: 'ಬಾವಿಯ ಐಡಿ {id} ಅನ್ನು ನಕಲಿಸಲಾಗಿದೆ.',
    wellIdToast: 'ಬಾವಿ ಐಡಿ: {id}',
    inspectInHydrograph: 'ಹೈಡ್ರೋಗ್ರಾಫ್‌ನಲ್ಲಿ ನೋಡಿ',
    hydrographTitle: 'ಅವಲೋಕನದಲ್ಲಿ 5 ವರ್ಷಗಳ ಹೈಡ್ರೋಗ್ರಾಫ್ ವೀಕ್ಷಿಸಿ',
    aiForecast: 'AI ಮುನ್ಸೂಚನೆ',
    aiForecastTitle: 'AI ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ವೀಕ್ಷಿಸಿ',
    deselectWell: 'ಆಯ್ಕೆ ರದ್ದುಗೊಳಿಸಿ',
    defaultAquifer: 'ಅನ್‌ಕನ್‌ಫೈನ್ಡ್ ಗಟ್ಟಿ ಶಿಲಾ ಪದರ',

    // Map Tooltip
    tooltipDepth: 'ಆಳ:',
    tooltipForecast: 'ಮುನ್ಸೂಚನೆ:',

    // Table Directory Registry View
    registryEyebrow: 'ರಾಷ್ಟ್ರೀಯ ಅಂತರ್ಜಲ ದಾಖಲಾತಿ',
    registryTitle: 'ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಬಾವಿಗಳ ಪಟ್ಟಿ',
    registryDesc: 'ಭಾರತದಾದ್ಯಂತ ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಬಾವಿಗಳ ಪಟ್ಟಿ. ಮಾಹಿತಿಯನ್ನು ವೀಕ್ಷಿಸಲು ಹೆಸರು, ತಾಲ್ಲೂಕು ಅಥವಾ ಐಡಿ ಮೂಲಕ ಹುಡುಕಿ.',
    viewOnMap: 'ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ',
    exportCsv: 'CSV ಡೌನ್‌ಲೋಡ್',
    csvExportToast: 'CSV ಡೌನ್‌ಲೋಡ್ ಆರಂಭವಾಗಿದೆ: ರಾಷ್ಟ್ರೀಯ ಸಾರಾಂಶವನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ.',
    searchDirectoryPlaceholder: 'ಬಾವಿಯ ಹೆಸರು, ಜಿಲ್ಲೆ, ರಾಜ್ಯ, ಐಡಿ ಹುಡುಕಿ...',
    allStatesCount: 'ಎಲ್ಲಾ ರಾಜ್ಯಗಳು ಮತ್ತು ಕೇಂದ್ರಾಡಳಿತ ಪ್ರದೇಶಗಳು ({count})',
    allStatuses: 'ಎಲ್ಲಾ ಸ್ಥಿತಿಗಳು',
    allSources: 'ಎಲ್ಲಾ ಮೂಲಗಳು',
    cgwbSeries: 'ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ ಸರಣಿ (390)',
    benchmarkNodes: 'ಮಾನದಂಡ ಕೇಂದ್ರಗಳು (78)',
    tableCaptionTitle: 'ಕೇಂದ್ರಗಳ ವಿವರವಾದ ಪಟ್ಟಿ',
    tableCaptionCount: '{count} ಕೇಂದ್ರಗಳು ಕಂಡುಬಂದಿವೆ · ಪುಟ {page} / {total}',

    // Table Columns
    colStationId: 'ಕೇಂದ್ರದ ಐಡಿ',
    colWellName: 'ಬಾವಿಯ ಹೆಸರು ಮತ್ತು ಪದರ',
    colStateDistrict: 'ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆ',
    colCgwbRisk: 'CGWB ವರ್ಗೀಕರಣ',
    colLatestLevel: 'ಇತ್ತೀಚಿನ ಮಟ್ಟ',
    colModelForecast: 'ಮಾದರಿಯ ಮುನ್ಸೂಚನೆ',
    colProvenance: 'ಮಾಹಿತಿ ಮೂಲ',
    colActions: 'ಕ್ರಮಗಳು',

    // Table Row Elements
    provCgwb: 'ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ ಮುಂಗಾರು ಪೂರ್ವ',
    provBenchmark: 'ಮಾನದಂಡ ಸರಣಿ',
    unclassifiedAquifer: 'ವರ್ಗೀಕರಿಸದ ಅಂತರ್ಜಲ ಪದರ',
    actionHydrograph: 'ಹೈಡ್ರೋಗ್ರಾಫ್',
    actionForecast: 'ಮುನ್ಸೂಚನೆ',
    actionMap: 'ನಕ್ಷೆ',
    noStationsMatch: 'ಯಾವುದೇ ಅಂತರ್ಜಲ ಕೇಂದ್ರಗಳು ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ.',
    prevPage: 'ಹಿಂದಿನ ಪುಟ',
    nextPage: 'ಮುಂದಿನ ಪುಟ',
    pageOf: 'ಪುಟ {page} / {total}',
  }
};

/**
 * Re-export complete FORECAST_TRANSLATIONS for seamless backward compatibility.
 */
export const FORECAST_TRANSLATIONS = {
  en: {
    // Language Toggle
    langEn: 'English',
    langKn: 'ಕನ್ನಡ',
    languageSelector: 'Language Selector',

    // Page Header & Meta
    groundwaterForecast: 'Groundwater Forecast',
    locationForecast: 'Location Forecast',
    pageTitle: 'Groundwater Forecast for Farmers',
    pageSubtitle: 'Estimated groundwater depth for your selected location based on CGWB monitoring records.',
    refreshData: 'Refresh Data',
    refreshing: 'Refreshing...',
    dataSource: 'Data source: Central Ground Water Board (CGWB) records',

    // Station Search & Selection
    searchPlaceholder: 'Search village, taluk, district, or station name...',
    clearSearch: 'Clear search',
    selectPrompt: 'Select your village or taluk...',
    selectStationPrompt: 'Select your village or taluk...',
    selectStationAria: 'Select groundwater monitoring station',
    connectingStations: 'Connecting to monitoring stations...',
    noMatches: 'No matching villages or stations found',
    noStationsFound: 'No stations found',
    selectedLocation: 'Selected Location:',
    selectedStationId: 'Station ID:',
    regionalMonitoringNode: 'Regional Monitoring Node',
    monitoringStationFallback: 'Monitoring Station',
    villageLabel: 'Village',
    talukLabel: 'Taluk',
    districtLabel: 'District',
    talukSuffix: 'Taluk',
    districtSuffix: 'District',

    // Geolocation ("Use My Location")
    useMyLocation: 'Use My Location',
    locating: 'Locating...',
    locationActive: 'Location Active',
    locationNotSupported: 'Geolocation is not supported by your browser.',
    locationPermissionDenied: 'Location permission denied. You can search manually by village or district.',
    locationUnavailable: 'Location unavailable. You can search manually by village or district.',
    locationTimeout: 'Location request timed out. You can search manually by village or district.',
    locationPermissionNotGranted: 'Location permission not granted. You can still search manually by village or district.',
    locationFoundNearest: 'Your location detected. Showing nearest station: {station}',
    dismissNotice: 'Dismiss notice',

    // System, Loading & Error States
    serviceOffline: 'Groundwater forecasting service is currently offline or unreachable.',
    retry: 'Retry',
    loadingForecast: 'Retrieving groundwater forecast for your location...',
    noForecastAvailable: 'Groundwater forecast is currently not available for this station.',
    noForecastSubtext: 'The model requires continuous historical records to project into 2027. Please select an active observation station from the list above.',
    forecastUnavailableReason: 'Historical observation series ends in {year}. 2027 projection unavailable.',
    noHistoricalRecordsForWell: 'No historical observation records available for this well.',
    toastSyncSuccess: 'Groundwater forecast data updated.',
    toastSyncError: 'Unable to update forecast data.',
    unavailable: 'Unavailable',

    // Forecast Summary
    forecastTargetLabel: '2027 Groundwater Outlook',
    targetSummer: 'Pre-Monsoon 2027',
    targetTypeFuture: 'Future Projection',
    targetTypeRetro: 'Retrospective Estimate',
    predictedDepthLabel: 'Predicted Groundwater Depth',
    depthUnit: 'm bgl',
    depthUnitFull: 'metres below ground level',
    depthMeaningHeading: 'What does this number mean?',
    depthMeaningLabel: 'What does this number mean?',
    previousReadingLabel: 'Previous Measured Level',
    latestHistoricalObservation: 'Latest Historical Observation',
    recordedDateLabel: 'Recorded in',
    changeDirectionLabel: 'Expected Change (Over 2 Years)',
    latestObsNote: 'Latest historical observation for this station: {depth} m bgl recorded in {date}.',
    meterShort: 'm',

    // 2027 Groundwater Outlook Card (Primary Farmer Result)
    outlookCardTitle: 'What can I expect in 2027?',
    outlookDecline: 'Possible decline',
    outlookDeclineTitle: 'Possible Decline',
    outlookDeclineText: 'The predicted water level may be deeper than the previous observation. Pay attention to water use and continue monitoring.',
    outlookDeclineDetailed: 'The predicted water level may be deeper than the previous observation ({absDelta} m deeper than {baselineDate}). Pay attention to water use and continue monitoring.',
    outlookStable: 'No clear change',
    outlookStableTitle: 'No Clear Change',
    outlookStableText: 'The prediction does not show a clear change compared with the previous observation. Continue monitoring.',
    outlookStableDetailed: 'The prediction does not show a clear change compared with the previous observation (within {absDelta} m of {baselineDate}). Continue monitoring.',
    outlookRecovery: 'Possible recovery',
    outlookRecoveryTitle: 'Possible Recovery',
    outlookRecoveryText: 'The predicted water level may be closer to the ground surface than the previous observation. Continue monitoring; this does not guarantee water availability.',
    outlookRecoveryDetailed: 'The predicted water level may be closer to the ground surface than the previous observation ({absDelta} m shallower than {baselineDate}). Continue monitoring; this does not guarantee water availability.',
    outlookInsufficient: 'Insufficient data',
    outlookInsufficientTitle: 'Insufficient Data',
    outlookInsufficientText: 'There is not enough reliable information to determine whether the groundwater level will improve or decline.',
    pointEstimateNote: 'Point-estimate-based indication over a 2-year horizon without calibrated uncertainty bounds.',

    // Official Groundwater Assessment (GEC-2015)
    officialStatusHeading: 'Official groundwater status',
    officialStatusUnavailable: 'Official groundwater status is not available for this area.',
    assessmentYearLabel: 'Assessment year',
    stageOfExtractionLabel: 'Stage of Groundwater Extraction (SOE):',
    whatDoesThisMean: 'What does this mean?',
    talukDisclaimer: 'This status applies to the entire taluk. It does not guarantee that every individual borewell has water.',
    officialAssessmentDesc: 'This status applies to the entire taluk. It does not guarantee that every individual borewell has water.',
    unassessedDisclaimer: 'No official statutory GEC-2015 assessment record is verified for this administrative unit.',
    statusSafe: 'Safe',
    statusSemiCritical: 'Semi-Critical',
    statusCritical: 'Critical',
    statusOverExploited: 'Over-Exploited',
    statusUnassessed: 'Not Assessed',

    // Farmer Action Guidance
    whatShouldFarmerDo: 'What should the farmer do?',
    actionNeeded: 'Action needed',
    continueMonitoring: 'Continue monitoring',
    declineGuidance: [
      'Use groundwater carefully and prioritize essential crops.',
      "Check your own borewell's water level regularly.",
      'Follow local groundwater and water-conservation guidance.'
    ],
    stableGuidance: [
      'Continue monitoring your groundwater level regularly.',
      'Do not assume conditions will remain unchanged throughout the year.',
      'Practice efficient water management methods.'
    ],
    recoveryGuidance: [
      'The forecast indicates a possible improvement, but actual availability depends on local conditions.',
      'Continue monitoring and avoid over-extraction.',
      'Maintain rainwater harvesting and recharge structures.'
    ],
    insufficientGuidance: [
      'Do not make a major water-management decision based only on this prediction.',
      'Check local observations or consult the relevant groundwater office.',
      'Monitor local well conditions manually.'
    ],

    // Historical Chart & Projections
    chartHistoricalTrend: 'Historical Trend & Projections',
    chartTitle: 'Water Level History & 2027 Projection',
    chartSubtitle: 'Monitoring observations for this station and model projection for 2027.',
    chartEmptyTitle: 'Historical readings are not available for this station.',
    chartEmptyDesc: 'The 2027 predicted groundwater depth is displayed separately above. A historical trend chart cannot be established without multi-year monitoring records.',
    legendMeasured: 'Measured',
    legendProjected: 'Projected ({year})',
    axisYear: 'Year',
    axisDepth: 'Groundwater depth (m bgl)',
    chartDepthNote: 'Depth is measured downwards from ground level (0 m at top). Higher m bgl values mean water is farther below the surface. Discontinuous line segments indicate unrecorded monitoring years.',
    tickMeasured: '(Measured)',
    tickProjected: '(Projection)',
    tooltipMeasured: 'Measured',
    tooltipProjected: '2027 Forecast',
    measuredTick: 'Measured',
    projectedBadge: '2027 Projection',

    // Regional Observation Disclaimer
    disclaimerTitle: 'Regional Observation Reference',
    disclaimerText: 'This monitoring station is a regional observation well operated by government agencies (CGWB). It provides water table trends for the broader surrounding area and does not represent an exact measurement of your individual farm borewell. Private borewell depth and water availability depend on local bedrock fractures, surface elevation, and seasonal monsoon rainfall.',
    assessmentNotice: 'Point-level depth values are physical screening observations for this well, not official administrative GEC-2015 block classifications (Safe, Semi-Critical, Critical, Over-Exploited).',
  },

  kn: {
    // Language Toggle
    langEn: 'English',
    langKn: 'ಕನ್ನಡ',
    languageSelector: 'ಭಾಷೆ ಆಯ್ಕೆ',

    // Page Header & Meta
    groundwaterForecast: 'ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ',
    locationForecast: 'ಸ್ಥಳೀಯ ಮುನ್ಸೂಚನೆ',
    pageTitle: 'ರೈತರಿಗಾಗಿ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ',
    pageSubtitle: 'ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ವೀಕ್ಷಣಾ ದಾಖಲೆಗಳ ಆಧಾರದ ಮೇಲೆ ನಿಮ್ಮ ಸ್ಥಳದ ಅಂದಾಜು ಅಂತರ್ಜಲ ಆಳ.',
    refreshData: 'ಮಾಹಿತಿ ನವೀಕರಿಸಿ',
    refreshing: 'ನವೀಕರಿಸಲಾಗುತ್ತಿದೆ...',
    dataSource: 'ಮಾಹಿತಿ ಮೂಲ: ಕೇಂದ್ರ ಅಂತರ್ಜಲ ಮಂಡಳಿ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ದಾಖಲೆಗಳು',

    // Station Search & Selection
    searchPlaceholder: 'ಗ್ರಾಮ, ತಾಲ್ಲೂಕು, ಜಿಲ್ಲೆ ಅಥವಾ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಹೆಸರನ್ನು ಹುಡುಕಿ...',
    clearSearch: 'ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ',
    selectPrompt: 'ನಿಮ್ಮ ಗ್ರಾಮ ಅಥವಾ ತಾಲೂಕನ್ನು ಆಯ್ಕೆಮಾಡಿ...',
    selectStationPrompt: 'ನಿಮ್ಮ ಗ್ರಾಮ ಅಥವಾ ತಾಲ್ಲೂಕನ್ನು ಆಯ್ಕೆಮಾಡಿ...',
    selectStationAria: 'ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಕೇಂದ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    connectingStations: 'ಅಂತರ್ಜಲ ಕೇಂದ್ರಗಳಿಗೆ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ...',
    noMatches: 'ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಯಾಗುವ ಗ್ರಾಮ ಅಥವಾ ಕೇಂದ್ರಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    noStationsFound: 'ಯಾವುದೇ ವೀಕ್ಷಣಾ ಕೇಂದ್ರಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    selectedLocation: 'ಆಯ್ಕೆ ಮಾಡಿದ ಸ್ಥಳ:',
    selectedStationId: 'ಕೇಂದ್ರದ ಐಡಿ:',
    regionalMonitoringNode: 'ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಕೇಂದ್ರ',
    monitoringStationFallback: 'ವೀಕ್ಷಣಾ ಕೇಂದ್ರ',
    villageLabel: 'ಗ್ರಾಮ',
    talukLabel: 'ತಾಲ್ಲೂಕು',
    districtLabel: 'ಜಿಲ್ಲೆ',
    talukSuffix: 'ತಾಲ್ಲೂಕು',
    districtSuffix: 'ಜಿಲ್ಲೆ',

    // Geolocation ("Use My Location")
    useMyLocation: 'ನನ್ನ ಸ್ಥಳವನ್ನು ಬಳಸಿ',
    locating: 'ಸ್ಥಳ ಪತ್ತೆಮಾಡಲಾಗುತ್ತಿದೆ...',
    locationActive: 'ಸ್ಥಳ ಸಕ್ರಿಯವಾಗಿದೆ',
    locationNotSupported: 'ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಸ್ಥಳ ಪತ್ತೆ ಮಾಡುವ ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ.',
    locationPermissionDenied: 'ಸ್ಥಳದ ಅನುಮತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationUnavailable: 'ನಿಮ್ಮ ಸ್ಥಳದ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationTimeout: 'ಸ್ಥಳದ ವಿನಂತಿಯ ಸಮಯ ಮೀರಿದೆ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationPermissionNotGranted: 'ಸ್ಥಳದ ಅನುಮತಿ ದೊರೆತಿಲ್ಲ. ನೀವು ಗ್ರಾಮ ಅಥವಾ ಜಿಲ್ಲೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಹುಡುಕಬಹುದು.',
    locationFoundNearest: 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಪತ್ತೆಮಾಡಲಾಗಿದೆ. ಹತ್ತಿರದ ಕೇಂದ್ರವನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ: {station}',
    dismissNotice: 'ಸೂಚನೆ ಮುಚ್ಚಿ',

    // System, Loading & Error States
    serviceOffline: 'ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ಸೇವೆ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ ಅಥವಾ ಸಂಪರ್ಕ ಕಡಿತಗೊಂಡಿದೆ.',
    retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    loadingForecast: 'ನಿಮ್ಮ ಸ್ಥಳದ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆಯನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ...',
    noForecastAvailable: 'ಈ ಕೇಂದ್ರಕ್ಕೆ 2027 ರ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ.',
    noForecastSubtext: '2027 ರ ಮುನ್ಸೂಚನೆಯನ್ನು ನೀಡಲು ನಿರಂತರ ಐತಿಹಾಸಿಕ ದಾಖಲೆಗಳು ಅಗತ್ಯವಿದೆ. ದಯವಿಟ್ಟು ಮೇಲಿನ ಪಟ್ಟಿಯಿಂದ ಸಕ್ರಿಯ ವೀಕ್ಷಣಾ ಕೇಂದ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    forecastUnavailableReason: 'ಐತಿಹಾಸಿಕ ವೀಕ್ಷಣಾ ಸರಣಿಯು {year} ರಲ್ಲಿ ಕೊನೆಗೊಳ್ಳುತ್ತದೆ. 2027 ರ ಮುನ್ಸೂಚನೆ ಲಭ್ಯವಿಲ್ಲ.',
    noHistoricalRecordsForWell: 'ಈ ಬಾವಿಗೆ ಯಾವುದೇ ಐತಿಹಾಸಿಕ ವೀಕ್ಷಣಾ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',
    toastSyncSuccess: 'ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ ಮಾಹಿತಿಯನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ.',
    toastSyncError: 'ಮುನ್ಸೂಚನೆ ಮಾಹಿತಿಯನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಿಲ್ಲ.',
    unavailable: 'ಲಭ್ಯವಿಲ್ಲ',

    // Forecast Summary
    forecastTargetLabel: '2027ರ ಅಂತರ್ಜಲ ಮುನ್ಸೂಚನೆ',
    targetSummer: 'ಮುಂಗಾರು ಪೂರ್ವ 2027',
    targetTypeFuture: 'ಮುನ್ಸೂಚನೆ',
    targetTypeRetro: 'ಹಿನ್ನೋಟದ ಅಂದಾಜು',
    predictedDepthLabel: 'ಅಂದಾಜು ಅಂತರ್ಜಲದ ಆಳ',
    depthUnit: 'ಮೀ. ಬಿ.ಜಿ.ಎಲ್',
    depthUnitFull: 'ನೆಲದ ಮಟ್ಟದಿಂದ ಮೀಟರ್ ಆಳದಲ್ಲಿ',
    depthMeaningHeading: 'ಈ ಸಂಖ್ಯೆಯ ಅರ್ಥವೇನು?',
    depthMeaningLabel: 'ಈ ಸಂಖ್ಯೆಯ ಅರ್ಥವೇನು?',
    previousReadingLabel: 'ಹಿಂದಿನ ದಾಖಲಾದ ಮಟ್ಟ',
    latestHistoricalObservation: 'ಇತ್ತೀಚಿನ ಐತಿಹಾಸಿಕ ವೀಕ್ಷಣೆ',
    recordedDateLabel: 'ದಾಖಲಾದ ಸಮಯ',
    changeDirectionLabel: 'ನಿರೀಕ್ಷಿತ ಬದಲಾವಣೆ (2 ವರ್ಷಗಳ ಅವಧಿಯಲ್ಲಿ)',
    latestObsNote: 'ಈ ಕೇಂದ್ರದ ಇತ್ತೀಚಿನ ಐತಿಹಾಸಿಕ ದಾಖಲೆ: {date} ರಂದು {depth} ಮೀ. ಬಿ.ಜಿ.ಎಲ್.',
    meterShort: 'ಮೀ',

    // 2027 Groundwater Outlook Card (Primary Farmer Result)
    outlookCardTitle: '2027ರಲ್ಲಿ ಅಂತರ್ಜಲದ ಸ್ಥಿತಿ ಹೇಗಿರಬಹುದು?',
    outlookDecline: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಕುಸಿಯುವ ಸಾಧ್ಯತೆ ಇದೆ',
    outlookDeclineTitle: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಕುಸಿಯುವ ಸಾಧ್ಯತೆ',
    outlookDeclineText: 'ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ನೀರಿನ ಮಟ್ಟ ಇನ್ನಷ್ಟು ಆಳಕ್ಕೆ ಇಳಿಯುವ ಸಾಧ್ಯತೆಯಿದೆ. ನೀರಿನ ಬಳಕೆಯ ಬಗ್ಗೆ ಗಮನವಿರಲಿ ಮತ್ತು ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸಿ.',
    outlookDeclineDetailed: 'ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ನೀರಿನ ಮಟ್ಟ ಇನ್ನಷ್ಟು ಆಳಕ್ಕೆ ಇಳಿಯುವ ಸಾಧ್ಯತೆಯಿದೆ ({baselineDate} ಕ್ಕಿಂತ ಸುಮಾರು {absDelta} ಮೀ ಆಳ). ನೀರಿನ ಬಳಕೆಯ ಬಗ್ಗೆ ಗಮನವಿರಲಿ ಮತ್ತು ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸಿ.',
    outlookStable: 'ಗಮನಾರ್ಹ ಬದಲಾವಣೆ ಇರಲಾರದು',
    outlookStableTitle: 'ಸ್ಪಷ್ಟವಾದ ಬದಲಾವಣೆ ಇಲ್ಲ',
    outlookStableText: 'ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ಸ್ಪಷ್ಟವಾದ ಬದಲಾವಣೆ ಕಾಣುತ್ತಿಲ್ಲ. ನೀರಿನ ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಗಮನಿಸುತ್ತಿರಿ.',
    outlookStableDetailed: 'ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ಸ್ಪಷ್ಟವಾದ ಬದಲಾವಣೆ ಕಾಣುತ್ತಿಲ್ಲ ({baselineDate} ರ ಮಟ್ಟಕ್ಕೆ ಸುಮಾರು {absDelta} ಮೀ ಒಳಗೆ). ನೀರಿನ ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಗಮನಿಸುತ್ತಿರಿ.',
    outlookRecovery: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಸುಧಾರಿಸುವ ಸಾಧ್ಯತೆ ಇದೆ',
    outlookRecoveryTitle: 'ಅಂತರ್ಜಲ ಮಟ್ಟ ಸುಧಾರಿಸುವ ಸಾಧ್ಯತೆ',
    outlookRecoveryText: 'ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ನೀರಿನ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಗೆ ಹತ್ತಿರವಾಗುವ ಸಾಧ್ಯತೆಯಿದೆ. ಆದರೂ ನೀರಿನ ಲಭ್ಯತೆ ಖಚಿತವಲ್ಲ; ಮಟ್ಟವನ್ನು ಗಮನಿಸುತ್ತಿರಿ.',
    outlookRecoveryDetailed: 'ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ನೀರಿನ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಗೆ ಹತ್ತಿರವಾಗುವ ಸಾಧ್ಯತೆಯಿದೆ ({baselineDate} ಕ್ಕಿಂತ ಸುಮಾರು {absDelta} ಮೀ ಮೇಲ್ಮಟ್ಟ). ಆದರೂ ನೀರಿನ ಲಭ್ಯತೆ ಖಚಿತವಲ್ಲ; ಮಟ್ಟವನ್ನು ಗಮನಿಸುತ್ತಿರಿ.',
    outlookInsufficient: 'ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ',
    outlookInsufficientTitle: 'ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ',
    outlookInsufficientText: 'ಅಂತರ್ಜಲದ ಮಟ್ಟ ಸುಧಾರಿಸುತ್ತದೆಯೇ ಅಥವಾ ಕುಸಿಯುತ್ತದೆಯೇ ಎಂದು ತಿಳಿಯಲು ಸಾಕಷ್ಟು ವಿಶ್ವಾಸಾರ್ಹ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ.',
    pointEstimateNote: 'ಕ್ಯಾಲಿಬ್ರೇಟ್ ಮಾಡಲಾದ ಅಂದಾಜು ವ್ಯಾಪ್ತಿಯಿಲ್ಲದ 2-ವರ್ಷದ ಬಿಂದು-ಅಂದಾಜು ಸೂಚನೆ.',

    // Official Groundwater Assessment (GEC-2015)
    officialStatusHeading: 'ಅಧಿಕೃತ ಅಂತರ್ಜಲ ಸ್ಥಿತಿ',
    officialStatusUnavailable: 'ಈ ಪ್ರದೇಶಕ್ಕೆ ಅಧಿಕೃತ ಅಂತರ್ಜಲ ಸ್ಥಿತಿ ಲಭ್ಯವಿಲ್ಲ.',
    assessmentYearLabel: 'ಮೌಲ್ಯಮಾಪನ ವರ್ಷ',
    stageOfExtractionLabel: 'ಅಂತರ್ಜಲ ಬಳಕೆಯ ಪ್ರಮಾಣ (SOE):',
    whatDoesThisMean: 'ಇದರ ಅರ್ಥವೇನು?',
    talukDisclaimer: 'ಈ ಸ್ಥಿತಿಯು ಸಂಪೂರ್ಣ ತಾಲ್ಲೂಕಿಗೆ ಅನ್ವಯಿಸುತ್ತದೆ. ಪ್ರತಿಯೊಂದು ಬೋರ್ವೆಲ್ನಲ್ಲೂ ನೀರು ಲಭ್ಯವಿರುತ್ತದೆ ಎಂಬ ಖಾತರಿ ಇದಲ್ಲ.',
    officialAssessmentDesc: 'ಈ ಸ್ಥಿತಿಯು ಸಂಪೂರ್ಣ ತಾಲ್ಲೂಕಿಗೆ ಅನ್ವಯಿಸುತ್ತದೆ. ಪ್ರತಿಯೊಂದು ಬೋರ್ವೆಲ್ನಲ್ಲೂ ನೀರು ಲಭ್ಯವಿರುತ್ತದೆ ಎಂಬ ಖಾತರಿ ಇದಲ್ಲ.',
    unassessedDisclaimer: 'ಈ ಆಡಳಿತ ಘಟಕಕ್ಕೆ ಪರಿಶೀಲಿಸಿದ ಅಧಿಕೃತ CGWB ಜಿ.ಇ.ಸಿ-2015 ದಾಖಲೆ ಲಭ್ಯವಿಲ್ಲ.',
    statusSafe: 'ಸುರಕ್ಷಿತ',
    statusSemiCritical: 'ಅರೆ-ನಿರ್ಣಾಯಕ',
    statusCritical: 'ನಿರ್ಣಾಯಕ',
    statusOverExploited: 'ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ',
    statusUnassessed: 'ಮೌಲ್ಯಮಾಪನ ಮಾಡಿಲ್ಲ',

    // Farmer Action Guidance
    whatShouldFarmerDo: 'ರೈತರು ಏನು ಮಾಡಬಹುದು?',
    actionNeeded: 'ಕ್ರಮ ಅಗತ್ಯ',
    continueMonitoring: 'ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತಿರಿ',
    declineGuidance: [
      'ಅಂತರ್ಜಲವನ್ನು ಮಿತವಾಗಿ ಮತ್ತು ಜಾಗರೂಕತೆಯಿಂದ ಬಳಸಿ.',
      'ನಿಮ್ಮ ಕೊಳವೆಬಾವಿಯ ನೀರಿನ ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಪರೀಕ್ಷಿಸಿಕೊಳ್ಳಿ.',
      'ಸ್ಥಳೀಯ ಜಲಸಂರಕ್ಷಣಾ ಮಾರ್ಗಸೂಚಿಗಳನ್ನು ಪಾಲಿಸಿ.'
    ],
    stableGuidance: [
      'ನಿಮ್ಮ ಅಂತರ್ಜಲ ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತಿರಿ.',
      'ವರ್ಷಪೂರ್ತಿ ಪರಿಸ್ಥಿತಿಗಳು ಬದಲಾಗದೆ ಇರುತ್ತವೆ ಎಂದು ಭಾವಿಸಬೇಡಿ.',
      'ದಕ್ಷ ನೀರು ನಿರ್ವಹಣಾ ಪದ್ಧತಿಗಳನ್ನು ಮುಂದುವರಿಸಿ.'
    ],
    recoveryGuidance: [
      'ಮುನ್ಸೂಚನೆಯು ಸುಧಾರಣೆಯ ಸಾಧ್ಯತೆಯನ್ನು ಸೂಚಿಸುತ್ತದೆ, ಆದರೆ ನಿಜವಾದ ಲಭ್ಯತೆಯು ಸ್ಥಳೀಯ ಪರಿಸ್ಥಿತಿಗಳ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿರುತ್ತದೆ.',
      'ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತಿರಿ ಮತ್ತು ಮಿತಿಮೀರಿದ ಬಳಕೆಯನ್ನು ತಪ್ಪಿಸಿ.',
      'ಮಳೆನೀರು ಕೊಯ್ಲು ಮತ್ತು ಅಂತರ್ಜಲ ಮರುಪೂರಣವನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಿ.'
    ],
    insufficientGuidance: [
      'ಕೇವಲ ಈ ಅಂದಾಜಿನ ಮೇಲೆ ಪ್ರಮುಖ ನೀರಿನ ನಿರ್ಧಾರಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಬೇಡಿ.',
      'ಸ್ಥಳೀಯ ವೀಕ್ಷಣೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಸಂಬಂಧಿತ ಅಂತರ್ಜಲ ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      'ಸ್ಥಳೀಯ ಬಾವಿಗಳ ಸ್ಥಿತಿಯನ್ನು ನೇರವಾಗಿ ಗಮನಿಸಿ.'
    ],

    // Historical Chart & Projections
    chartHistoricalTrend: 'ಐತಿಹಾಸಿಕ ಪ್ರವೃತ್ತಿ ಮತ್ತು ಅಂದಾಜುಗಳು',
    chartTitle: 'ಅಂತರ್ಜಲ ಮಟ್ಟದ ಇತಿಹಾಸ ಮತ್ತು 2027 ಮುನ್ಸೂಚನೆ',
    chartSubtitle: 'ಈ ಕೇಂದ್ರದ ವೀಕ್ಷಣಾ ದಾಖಲೆಗಳು ಮತ್ತು 2027 ರ AI ಮುನ್ಸೂಚನೆ.',
    chartEmptyTitle: 'ಈ ಕೇಂದ್ರಕ್ಕೆ ಐತಿಹಾಸಿಕ ವೀಕ್ಷಣೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',
    chartEmptyDesc: '2027 ರ ಅಂದಾಜು ಅಂತರ್ಜಲದ ಆಳವನ್ನು ಮೇಲಿನ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಪ್ರತ್ಯೇಕವಾಗಿ ಪ್ರದರ್ಶಿಸಲಾಗಿದೆ. ಐತಿಹಾಸಿಕ ದಾಖಲೆಗಳ ಕೊರತೆಯಿಂದಾಗಿ ಟ್ರೆಂಡ್ ಗ್ರಾಫ್ ಲಭ್ಯವಿಲ್ಲ.',
    legendMeasured: 'ದಾಖಲಾದ ಮಾಹಿತಿ',
    legendProjected: 'ಮುನ್ಸೂಚನೆ ({year})',
    axisYear: 'ವರ್ಷ',
    axisDepth: 'ಅಂತರ್ಜಲದ ಆಳ (ಮೀ. ಬಿ.ಜಿ.ಎಲ್)',
    chartDepthNote: 'ಆಳವನ್ನು ನೆಲದ ಮಟ್ಟದಿಂದ ಕೆಳಕ್ಕೆ ಅಳೆಯಲಾಗುತ್ತದೆ (ಮೇಲ್ಭಾಗದಲ್ಲಿ 0 ಮೀ). ಮೀ. ಬಿ.ಜಿ.ಎಲ್ ಸಂಖ್ಯೆ ಹೆಚ್ಚಾದಂತೆ ಅಂತರ್ಜಲವು ನೆಲದಿಂದ ಇನ್ನಷ್ಟು ಆಳದಲ್ಲಿದೆ ಎಂದರ್ಥ. ರೇಖೆಯ ಬಿಡುವುಗಳು ದಾಖಲಾಗದ ವರ್ಷಗಳನ್ನು ಸೂಚಿಸುತ್ತವೆ.',
    tickMeasured: '(ದಾಖಲೆ)',
    tickProjected: '(ಮುನ್ಸೂಚನೆ)',
    tooltipMeasured: 'ದಾಖಲಾದ ಅಳತೆ',
    tooltipProjected: '2027 ಮುನ್ಸೂಚನೆ',
    measuredTick: 'ದಾಖಲಾದ ಮಾಹಿತಿ',
    projectedBadge: '2027 ಮುನ್ಸೂಚನೆ',

    // Regional Observation Disclaimer
    disclaimerTitle: 'ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಉಲ್ಲೇಖ',
    disclaimerText: 'ಈ ವೀಕ್ಷಣಾ ಕೇಂದ್ರವು ಸರ್ಕಾರಿ ಸಂಸ್ಥೆಗಳಿಂದ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ನಿರ್ವಹಿಸಲ್ಪಡುವ ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಬಾವಿಯಾಗಿದೆ. ಇದು ವಿಶಾಲ ಪ್ರದೇಶದ ಅಂತರ್ಜಲ ಪ್ರವೃತ್ತಿಯನ್ನು ನೀಡುತ್ತದೆ ಹೊರತು ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಕೊಳವೆಬಾವಿಯ ನಿಖರ ಮಟ್ಟವಲ್ಲ. ವೈಯಕ್ತಿಕ ಕೊಳವೆಬಾವಿಯ ನೀರಿನ ಮಟ್ಟವು ಸ್ಥಳೀಯ ಎತ್ತರ, ಶಿಲಾ ಬಿರುಕುಗಳು ಮತ್ತು ಮಳೆಯ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿರುತ್ತದೆ.',
    assessmentNotice: 'ಈ ಆಳದ ಮಾಪನಗಳು ವೀಕ್ಷಣಾ ಬಾವಿಯ ಭೌತಿಕ ಸೂಚಕಗಳಾಗಿದ್ದು, ಇವು ಅಧಿಕೃತ ಜಿ.ಇ.ಸಿ-2015 ತಾಲ್ಲೂಕು ಮಟ್ಟದ ವರ್ಗೀಕರಣಗಳಲ್ಲ (ಸುರಕ್ಷಿತ, ಅರೆ-ನಿರ್ಣಾಯಕ, ನಿರ್ಣಾಯಕ, ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ).',
  },
};

/**
 * Combined application translation root.
 */
export const TRANSLATIONS = {
  en: {
    nav: NAV_TRANSLATIONS.en,
    overview: OVERVIEW_TRANSLATIONS.en,
    map: MAP_TRANSLATIONS.en,
    forecast: FORECAST_TRANSLATIONS.en,
  },
  kn: {
    nav: NAV_TRANSLATIONS.kn,
    overview: OVERVIEW_TRANSLATIONS.kn,
    map: MAP_TRANSLATIONS.kn,
    forecast: FORECAST_TRANSLATIONS.kn,
  }
};
