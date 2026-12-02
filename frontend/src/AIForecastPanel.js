import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  IconRotateCcw,
  IconSearch,
  IconAlert,
  IconInfo,
  IconChart,
  IconMap,
  StatusSymbol
} from './icons';
import { useLanguage } from './LanguageContext';

const AI_BASE = (process.env.REACT_APP_AI_URL || 'http://localhost:8010').replace(/\/$/, '');
const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const BACKEND_AI = `${API_BASE}/api/ai`;

/**
 * Robust fetch helper that attempts the dedicated AI service first,
 * falling back to the backend gateway if unreachable.
 */
const fetchWithFallback = async (path) => {
  try {
    const res = await fetch(`${AI_BASE}${path}`);
    if (res.ok) return res;
    if (res.status !== 404) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    // Service offline or connection refused -> fallback to main backend gateway
  }
  return fetch(`${BACKEND_AI}${path.replace(/^\/api\/ai/, '')}`);
};

/**
 * Complete, natural Kannada & English translation dictionary for the farmer forecast experience.
 * UI labels, explanations, guidelines, statuses, charts, and error states switch between languages.
 * Proper station names, dates, IDs, and numerical measurements are preserved intact.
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
    chartSubtitle: 'Recorded annual groundwater depth observations by year alongside the 2027 model estimate.',
    chartEmptyTitle: 'Historical readings are not available for this station.',
    chartEmptyDesc: 'The 2027 predicted groundwater depth is displayed separately above. A historical trend chart cannot be established without multi-year monitoring records.',
    legendMeasured: 'Measured',
    legendGap: 'Observation gap',
    legendProjected: '{year} Model Projection',
    projectedLabel: '{year} Model Projection',
    noObservationsGap: 'No observations recorded: {range}',
    axisYear: 'Year',
    axisDepth: 'Groundwater depth below ground (m bgl)',
    chartDepthNote: 'Each dot represents a recorded groundwater measurement for that year. Gaps indicate years without recorded observations. The 2027 diamond represents a model estimate, not a measured reading. Higher values mean groundwater is farther below the ground surface.',
    tooltipMeasured: 'Measured',
    tooltipProjected: 'Model Estimate (not a measured reading)',
    tooltipYearLabel: 'Year',
    tooltipDepthLabel: 'Groundwater depth',
    tooltipStatusLabel: 'Status',
    measuredTick: 'Measured',
    projectedBadge: '{year} Model Projection',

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
    chartSubtitle: 'ಪ್ರತಿ ವರ್ಷದ ದಾಖಲಾದ ಅಂತರ್ಜಲ ಆಳ ಮತ್ತು 2027ರ ಮಾದರಿ ಅಂದಾಜು.',
    chartEmptyTitle: 'ಈ ಕೇಂದ್ರಕ್ಕೆ ಐತಿಹಾಸಿಕ ವೀಕ್ಷಣೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',
    chartEmptyDesc: '2027 ರ ಅಂದಾಜು ಅಂತರ್ಜಲದ ಆಳವನ್ನು ಮೇಲಿನ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಪ್ರತ್ಯೇಕವಾಗಿ ಪ್ರದರ್ಶಿಸಲಾಗಿದೆ. ಐತಿಹಾಸಿಕ ದಾಖಲೆಗಳ ಕೊರತೆಯಿಂದಾಗಿ ಟ್ರೆಂಡ್ ಗ್ರಾಫ್ ಲಭ್ಯವಿಲ್ಲ.',
    legendMeasured: 'ದಾಖಲಾದ ಅಳತೆ',
    legendGap: 'ದಾಖಲೆ ರಹಿತ ಅವಧಿ',
    legendProjected: '{year} ಮಾದರಿ ಅಂದಾಜು',
    projectedLabel: '{year} ಮಾದರಿ ಅಂದಾಜು',
    noObservationsGap: 'ದಾಖಲಾದ ವೀಕ್ಷಣೆಗಳಿಲ್ಲ: {range}',
    axisYear: 'ವರ್ಷ',
    axisDepth: 'ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ ಅಂತರ್ಜಲ ಆಳ (ಮೀ. ಬಿ.ಜಿ.ಎಲ್)',
    chartDepthNote: 'ಪ್ರತಿ ಚುಕ್ಕೆಯು ಆ ವರ್ಷದ ದಾಖಲಾದ ಅಂತರ್ಜಲ ಅಳತೆಯನ್ನು ಪ್ರತಿನಿಧಿಸುತ್ತದೆ. ನಡುವಿನ ಬಿಡುವುಗಳು ದಾಖಲಾದ ವೀಕ್ಷಣೆಗಳಿಲ್ಲದ ವರ್ಷಗಳನ್ನು ಸೂಚಿಸುತ್ತವೆ. 2027ರ ವಜ್ರಾಕೃತಿ ಚಿಹ್ನೆಯು ಮಾದರಿ ಅಂದಾಜು ಮಾತ್ರ, ಅಳತೆ ಮಾಡಿದ ದಾಖಲೆಯಲ್ಲ. ಹೆಚ್ಚಿನ ಮೌಲ್ಯಗಳು ಅಂತರ್ಜಲವು ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ ಇನ್ನಷ್ಟು ಆಳದಲ್ಲಿದೆ ಎಂದು ಸೂಚಿಸುತ್ತವೆ.',
    tooltipMeasured: 'ದಾಖಲಾದ ಅಳತೆ',
    tooltipProjected: 'ಮಾದರಿ ಅಂದಾಜು (ಅಳತೆಯಲ್ಲ)',
    tooltipYearLabel: 'ವರ್ಷ',
    tooltipDepthLabel: 'ಅಂತರ್ಜಲ ಆಳ',
    tooltipStatusLabel: 'ಸ್ಥಿತಿ',
    measuredTick: 'ದಾಖಲಾದ ಅಳತೆ',
    projectedBadge: '{year} ಮಾದರಿ ಅಂದಾಜು',

    // Regional Observation Disclaimer
    disclaimerTitle: 'ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಉಲ್ಲೇಖ',
    disclaimerText: 'ಈ ವೀಕ್ಷಣಾ ಕೇಂದ್ರವು ಸರ್ಕಾರಿ ಸಂಸ್ಥೆಗಳಿಂದ (ಸಿ.ಜಿ.ಡಬ್ಲ್ಯೂ.ಬಿ) ನಿರ್ವಹಿಸಲ್ಪಡುವ ಪ್ರಾದೇಶಿಕ ವೀಕ್ಷಣಾ ಬಾವಿಯಾಗಿದೆ. ಇದು ವಿಶಾಲ ಪ್ರದೇಶದ ಅಂತರ್ಜಲ ಪ್ರವೃತ್ತಿಯನ್ನು ನೀಡುತ್ತದೆ ಹೊರತು ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಕೊಳವೆಬಾವಿಯ ನಿಖರ ಮಟ್ಟವಲ್ಲ. ವೈಯಕ್ತಿಕ ಕೊಳವೆಬಾವಿಯ ನೀರಿನ ಮಟ್ಟವು ಸ್ಥಳೀಯ ಎತ್ತರ, ಶಿಲಾ ಬಿರುಕುಗಳು ಮತ್ತು ಮಳೆಯ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿರುತ್ತದೆ.',
    assessmentNotice: 'ಈ ಆಳದ ಮಾಪನಗಳು ವೀಕ್ಷಣಾ ಬಾವಿಯ ಭೌತಿಕ ಸೂಚಕಗಳಾಗಿದ್ದು, ಇವು ಅಧಿಕೃತ ಜಿ.ಇ.ಸಿ-2015 ತಾಲ್ಲೂಕು ಮಟ್ಟದ ವರ್ಗೀಕರಣಗಳಲ್ಲ (ಸುರಕ್ಷಿತ, ಅರೆ-ನಿರ್ಣಾಯಕ, ನಿರ್ಣಾಯಕ, ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ).',
  },
};

/**
 * Localizes observation dates and month names when Kannada mode is active.
 * Converts 'May 2025' -> 'ಮೇ 2025', '2025-05' -> 'ಮೇ 2025', etc.
 */
export function formatLocalizedDate(dateStr, lang = 'en') {
  if (!dateStr) return '';
  if (lang !== 'kn') return String(dateStr);

  const monthMap = {
    January: 'ಜನವರಿ', Jan: 'ಜನವರಿ',
    February: 'ಫೆಬ್ರವರಿ', Feb: 'ಫೆಬ್ರವರಿ',
    March: 'ಮಾರ್ಚ್', Mar: 'ಮಾರ್ಚ್',
    April: 'ಏಪ್ರಿಲ್', Apr: 'ಏಪ್ರಿಲ್',
    May: 'ಮೇ',
    June: 'ಜೂನ್', Jun: 'ಜೂನ್',
    July: 'ಜುಲೈ', Jul: 'ಜುಲೈ',
    August: 'ಆಗಸ್ಟ್', Aug: 'ಆಗಸ್ಟ್',
    September: 'ಸೆಪ್ಟೆಂಬರ್', Sep: 'ಸೆಪ್ಟೆಂಬರ್',
    October: 'ಅಕ್ಟೋಬರ್', Oct: 'ಅಕ್ಟೋಬರ್',
    November: 'ನವೆಂಬರ್', Nov: 'ನವೆಂಬರ್',
    December: 'ಡಿಸೆಂಬರ್', Dec: 'ಡಿಸೆಂಬರ್'
  };

  let result = String(dateStr);
  Object.keys(monthMap).forEach(m => {
    result = result.replace(new RegExp(`\\b${m}\\b`, 'g'), monthMap[m]);
  });

  const isoMatch = result.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (isoMatch) {
    const yr = isoMatch[1];
    const mo = parseInt(isoMatch[2], 10);
    const months = ['', 'ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'];
    if (mo >= 1 && mo <= 12) {
      return `${months[mo]} ${yr}`;
    }
  }
  return result;
}

/**
 * Returns plain-language depth explanation using actual predicted value.
 * English: "Water is predicted to be about 10.26 metres below the ground at this monitoring station. A higher number means the water is deeper below the surface."
 * Kannada: "ಈ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದಲ್ಲಿ ನೀರು ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ ಸುಮಾರು 10.26 ಮೀಟರ್ ಕೆಳಗೆ ಇರಬಹುದು ಎಂದು ಅಂದಾಜಿಸಲಾಗಿದೆ. ಸಂಖ್ಯೆ ಹೆಚ್ಚಾದರೆ ನೀರು ಇನ್ನಷ್ಟು ಆಳದಲ್ಲಿದೆ ಎಂದರ್ಥ."
 */
export function getDepthExplanationText(depth, lang = 'en') {
  if (depth == null) {
    return lang === 'kn'
      ? 'ಈ ಕೇಂದ್ರಕ್ಕೆ ಮಾದರಿ ಅಂದಾಜು ಲಭ್ಯವಿಲ್ಲ.'
      : 'Forecast depth is currently unavailable for this station.';
  }
  const dStr = Number(depth).toFixed(2);
  if (lang === 'kn') {
    return `ಈ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದಲ್ಲಿ ನೀರು ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ ಸುಮಾರು ${dStr} ಮೀಟರ್ ಕೆಳಗೆ ಇರಬಹುದು ಎಂದು ಅಂದಾಜಿಸಲಾಗಿದೆ. ಸಂಖ್ಯೆ ಹೆಚ್ಚಾದರೆ ನೀರು ಇನ್ನಷ್ಟು ಆಳದಲ್ಲಿದೆ ಎಂದರ್ಥ.`;
  }
  return `Water is predicted to be about ${dStr} metres below the ground at this monitoring station. A higher number means the water is deeper below the surface.`;
}

/**
 * Computes the 2027 Groundwater Outlook comparing predicted depth with valid historical baseline.
 * Handles: possible_decline, possible_recovery, no_clear_change, insufficient_data.
 */
export function computeGroundwaterOutlook(predDepth, baselineDepth, baselineDate = 'May 2025', lang = 'en') {
  const t = FORECAST_TRANSLATIONS[lang] || FORECAST_TRANSLATIONS.en;
  const locDate = formatLocalizedDate(baselineDate, lang);

  if (predDepth == null || baselineDepth == null || !Number.isFinite(Number(predDepth)) || !Number.isFinite(Number(baselineDepth))) {
    return {
      statusKey: 'insufficient_data',
      title: t.outlookInsufficient,
      badgeColor: '#6b7280',
      badgeClass: 'badge-unassessed',
      description: t.outlookInsufficientText,
      guidance: t.insufficientGuidance,
      isPointEstimate: true,
      delta: null,
    };
  }

  const p = Number(predDepth);
  const b = Number(baselineDepth);
  const delta = Number((p - b).toFixed(2));
  const absDelta = Math.abs(delta).toFixed(2);

  if (delta > 0.15) {
    // Water table deepening (dropping farther underground)
    return {
      statusKey: 'possible_decline',
      title: t.outlookDecline,
      badgeColor: '#f59e0b',
      badgeClass: 'badge-decline',
      description: lang === 'kn'
        ? `ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ನೀರಿನ ಮಟ್ಟ ಇನ್ನಷ್ಟು ಆಳಕ್ಕೆ ಇಳಿಯುವ ಸಾಧ್ಯತೆಯಿದೆ (${locDate} ಕ್ಕಿಂತ ಸುಮಾರು ${absDelta} ಮೀ ಆಳ). ನೀರಿನ ಬಳಕೆಯ ಬಗ್ಗೆ ಗಮನವಿರಲಿ ಮತ್ತು ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸಿ.`
        : `The predicted water level may be deeper than the previous observation (${absDelta} m deeper than ${baselineDate}). Pay attention to water use and continue monitoring.`,
      guidance: t.declineGuidance,
      isPointEstimate: true,
      delta,
    };
  } else if (delta < -0.15) {
    // Water table becoming shallower (closer to surface)
    return {
      statusKey: 'possible_recovery',
      title: t.outlookRecovery,
      badgeColor: '#22c55e',
      badgeClass: 'badge-recovery',
      description: lang === 'kn'
        ? `ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ನೀರಿನ ಮಟ್ಟ ನೆಲದ ಮೇಲ್ಮೈಗೆ ಹತ್ತಿರವಾಗುವ ಸಾಧ್ಯತೆಯಿದೆ (${locDate} ಕ್ಕಿಂತ ಸುಮಾರು ${absDelta} ಮೀ ಮೇಲ್ಮಟ್ಟ). ಆದರೂ ನೀರಿನ ಲಭ್ಯತೆ ಖಚಿತವಲ್ಲ; ಮಟ್ಟವನ್ನು ಗಮನಿಸುತ್ತಿರಿ.`
        : `The predicted water level may be closer to the ground surface than the previous observation (${absDelta} m shallower than ${baselineDate}). Continue monitoring; this does not guarantee water availability.`,
      guidance: t.recoveryGuidance,
      isPointEstimate: true,
      delta,
    };
  } else {
    // Stable within 0.15m
    return {
      statusKey: 'no_clear_change',
      title: t.outlookStable,
      badgeColor: '#3b82f6',
      badgeClass: 'badge-stable',
      description: lang === 'kn'
        ? `ಹಿಂದಿನ ಅಳತೆಯೊಂದಿಗೆ ಹೋಲಿಸಿದರೆ ಸ್ಪಷ್ಟವಾದ ಬದಲಾವಣೆ ಕಾಣುತ್ತಿಲ್ಲ (${locDate} ರ ಮಟ್ಟಕ್ಕೆ ಸುಮಾರು ${absDelta} ಮೀ ಒಳಗೆ). ನೀರಿನ ಮಟ್ಟವನ್ನು ನಿಯಮಿತವಾಗಿ ಗಮನಿಸುತ್ತಿರಿ.`
        : `The prediction does not show a clear change compared with the previous observation (within ${absDelta} m of ${baselineDate}). Continue monitoring.`,
      guidance: t.stableGuidance,
      isPointEstimate: true,
      delta,
    };
  }
}

/**
 * Normalizes official CGWB GEC-2015 category strings across case, separators, and provenance variations.
 */
export function normalizeGecCategory(category) {
  if (!category) return 'unassessed';
  const norm = String(category).trim().toLowerCase().replace(/[\s_-]+/g, '_');
  if (norm === 'safe') return 'safe';
  if (norm === 'semi_critical') return 'semi_critical';
  if (norm === 'critical') return 'critical';
  if (norm === 'over_exploited') return 'over_exploited';
  return 'unassessed';
}

/**
 * Returns consistent visual status mapping, title-cased labels, and explanations.
 * Safe -> Green (#22c55e, rgba(34, 197, 94, 0.15))
 * Semi-Critical -> Amber (#f59e0b, rgba(245, 158, 11, 0.15))
 * Critical -> Orange (#f97316, rgba(249, 115, 22, 0.15))
 * Over-Exploited -> Red (#ef4444, rgba(239, 68, 68, 0.15))
 * Unassessed -> Neutral Grey (#9ca3af, rgba(156, 163, 175, 0.15))
 */
export function getGecStatusMetadata(category, lang = 'en') {
  const key = normalizeGecCategory(category);
  switch (key) {
    case 'safe':
      return {
        key: 'safe',
        labelEn: 'Safe',
        labelKn: 'ಸುರಕ್ಷಿತ',
        displayLabel: lang === 'kn' ? 'ಸುರಕ್ಷಿತ' : 'Safe',
        color: '#22c55e',
        background: 'rgba(34, 197, 94, 0.15)',
        border: '1px solid rgba(34, 197, 94, 0.35)',
        badgeClass: 'badge-safe',
        descriptionEn: 'The official assessment classifies this taluk as Safe based on its groundwater resource assessment.',
        descriptionKn: 'ಅಧಿಕೃತ ಮೌಲ್ಯಮಾಪನದ ಪ್ರಕಾರ, ಈ ತಾಲ್ಲೂಕನ್ನು ಸುರಕ್ಷಿತ ವರ್ಗದಲ್ಲಿ ಗುರುತಿಸಲಾಗಿದೆ.',
      };
    case 'semi_critical':
      return {
        key: 'semi_critical',
        labelEn: 'Semi-Critical',
        labelKn: 'ಅರೆ-ನಿರ್ಣಾಯಕ',
        displayLabel: lang === 'kn' ? 'ಅರೆ-ನಿರ್ಣಾಯಕ' : 'Semi-Critical',
        color: '#f59e0b',
        background: 'rgba(245, 158, 11, 0.15)',
        border: '1px solid rgba(245, 158, 11, 0.35)',
        badgeClass: 'badge-semi',
        descriptionEn: 'The official assessment classifies this taluk as Semi-Critical based on its groundwater resource assessment.',
        descriptionKn: 'ಅಧಿಕೃತ ಮೌಲ್ಯಮಾಪನದ ಪ್ರಕಾರ, ಈ ತಾಲ್ಲೂಕನ್ನು ಅರೆ-ನಿರ್ಣಾಯಕ ವರ್ಗದಲ್ಲಿ ಗುರುತಿಸಲಾಗಿದೆ.',
      };
    case 'critical':
      return {
        key: 'critical',
        labelEn: 'Critical',
        labelKn: 'ನಿರ್ಣಾಯಕ',
        displayLabel: lang === 'kn' ? 'ನಿರ್ಣಾಯಕ' : 'Critical',
        color: '#f97316',
        background: 'rgba(249, 115, 22, 0.15)',
        border: '1px solid rgba(249, 115, 22, 0.35)',
        badgeClass: 'badge-crit',
        descriptionEn: 'The official assessment classifies this taluk as Critical based on its groundwater resource assessment.',
        descriptionKn: 'ಅಧಿಕೃತ ಮೌಲ್ಯಮಾಪನದ ಪ್ರಕಾರ, ಈ ತಾಲ್ಲೂಕನ್ನು ನಿರ್ಣಾಯಕ ವರ್ಗದಲ್ಲಿ ಗುರುತಿಸಲಾಗಿದೆ.',
      };
    case 'over_exploited':
      return {
        key: 'over_exploited',
        labelEn: 'Over-Exploited',
        labelKn: 'ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ',
        displayLabel: lang === 'kn' ? 'ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ' : 'Over-Exploited',
        color: '#ef4444',
        background: 'rgba(239, 68, 68, 0.15)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        badgeClass: 'badge-over',
        descriptionEn: 'The official assessment classifies this taluk as Over-Exploited based on its groundwater resource assessment.',
        descriptionKn: 'ಅಧಿಕೃತ ಮೌಲ್ಯಮಾಪನದ ಪ್ರಕಾರ, ಈ ತಾಲ್ಲೂಕನ್ನು ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ ವರ್ಗದಲ್ಲಿ ಗುರುತಿಸಲಾಗಿದೆ.',
      };
    case 'unassessed':
    default:
      return {
        key: 'unassessed',
        labelEn: 'Not Assessed',
        labelKn: 'ಮೌಲ್ಯಮಾಪನ ಮಾಡಿಲ್ಲ',
        displayLabel: lang === 'kn' ? 'ಮೌಲ್ಯಮಾಪನ ಮಾಡಿಲ್ಲ' : 'Not Assessed',
        color: '#9ca3af',
        background: 'rgba(156, 163, 175, 0.15)',
        border: '1px solid rgba(156, 163, 175, 0.35)',
        badgeClass: 'badge-unassessed',
        descriptionEn: 'No official statutory GEC-2015 assessment record is verified for this administrative unit.',
        descriptionKn: 'ಈ ಆಡಳಿತ ಘಟಕಕ್ಕೆ ಪರಿಶೀಲಿಸಿದ ಅಧಿಕೃತ CGWB ಜಿ.ಇ.ಸಿ-2015 ದಾಖಲೆ ಲಭ್ಯವಿಲ್ಲ.',
      };
  }
}

/**
 * Robust extraction of the field baseline and displacement calculation over the actual interval.
 * Never fabricates dates or global fallbacks.
 */
export function getBaselineAndDisplacement(historyPoints = [], forecastDepth = null, targetYear = 2027) {
  if (!Array.isArray(historyPoints) || historyPoints.length === 0) {
    return {
      baselineValue: null,
      baselineYear: null,
      baselineDate: null,
      displacement: null,
      intervalYears: null,
      status: 'unavailable',
      reason: 'No historical observation records available for this well'
    };
  }

  const extractNum = (val) => {
    if (val == null) return null;
    const n = Number(val);
    return Number.isFinite(n) && !isNaN(n) ? Number(n.toFixed(2)) : null;
  };

  // 1. Look for pre-monsoon reading specifically in year 2025
  const p2025 = historyPoints.find(p => {
    const yr = p.year || (p.date ? parseInt(String(p.date).slice(0, 4), 10) : null);
    return yr === 2025;
  });

  if (p2025) {
    const rawVal = p2025.depth_mbgl ?? p2025.avg_level_m ?? p2025.water_level_m ?? p2025.depth ?? p2025.water_level_mbgl;
    const val = extractNum(rawVal);
    if (val !== null) {
      const predNum = extractNum(forecastDepth);
      const disp = predNum !== null ? Number((predNum - val).toFixed(2)) : null;
      const interval = targetYear - 2025;
      return {
        baselineValue: val,
        baselineYear: 2025,
        baselineDate: p2025.date || 'May 2025',
        displacement: disp,
        intervalYears: interval,
        status: 'valid_2025',
        reason: 'Pre-monsoon May 2025 field observation'
      };
    }
  }

  // 2. Fallback: find latest prior observation recorded before 2026
  const validPoints = historyPoints
    .map(p => {
      const yr = p.year || (p.date ? parseInt(String(p.date).slice(0, 4), 10) : null);
      const rawVal = p.depth_mbgl ?? p.avg_level_m ?? p.water_level_m ?? p.depth ?? p.water_level_mbgl;
      const val = extractNum(rawVal);
      return { ...p, year: yr, val };
    })
    .filter(p => p.year != null && p.year <= 2025 && p.val != null)
    .sort((a, b) => a.year - b.year);

  if (validPoints.length > 0) {
    const latest = validPoints[validPoints.length - 1];
    const interval = targetYear - latest.year;
    return {
      baselineValue: latest.val,
      baselineYear: latest.year,
      baselineDate: latest.date || `May ${latest.year}`,
      displacement: null,
      intervalYears: interval,
      status: 'prior_year',
      reason: `2025 observation not recorded; latest field reading is from ${latest.year}`
    };
  }

  return {
    baselineValue: null,
    baselineYear: null,
    baselineDate: null,
    displacement: null,
    intervalYears: null,
    status: 'unavailable',
    reason: 'No valid historical pre-monsoon field observations found'
  };
}

/**
 * Backward compatibility stub for existing screening metrics tests.
 */
export function getOperationalDepthBand(depth) {
  if (depth == null) return { band: 'Unavailable', label: 'Unavailable' };
  const d = Number(depth);
  if (d < 8.0) return { band: '0–8 m bgl', label: '0–8 m bgl' };
  if (d < 15.0) return { band: '8–15 m bgl', label: '8–15 m bgl' };
  if (d <= 25.0) return { band: '15–25 m bgl', label: '15–25 m bgl' };
  return { band: 'Greater than 25 m bgl', label: 'Greater than 25 m bgl' };
}

/**
 * Large, Responsive SVG Groundwater History & Forecast Time-Series Chart.
 * Fully translated in English and Kannada.
 * Reference-style Horizontal Dot Plot for Groundwater History & 2027 Model Projection.
 * Layout matches a clean Cleveland / dot-plot hierarchy adapted to JalDrishti's dark editorial theme:
 *  - Vertical axis: individual observed calendar years (ordered chronologically top-to-bottom),
 *    dynamically omitting missing years and inserting compact "No observations recorded: YYYY–YYYY"
 *    separators across gaps.
 *  - Horizontal axis: groundwater depth below ground (m bgl), starting at 0 m on the left and
 *    increasing rightward with subtle vertical gridlines and consistent scale across measured & projected data.
 *  - Never connects year rows with lines and never fabricates missing years or a 2026 observation.
 */
export function buildHorizontalDotPlotLayout(
  historyPoints = [],
  {
    targetYear = 2027,
    predictedValue = null,
    chartWidth = 820,
    padding = { top: 18, right: 32, bottom: 56, left: 74 },
  } = {}
) {
  const deduped = new Map();
  if (Array.isArray(historyPoints)) {
    historyPoints.forEach((p) => {
      const yr = p?.year || (p?.date ? parseInt(String(p.date).slice(0, 4), 10) : null);
      const rawVal = p?.depth_mbgl ?? p?.avg_level_m ?? p?.water_level_m ?? p?.depth ?? p?.water_level_mbgl;
      if (yr != null && Number.isFinite(yr) && yr <= 2025 && rawVal != null && Number.isFinite(Number(rawVal))) {
        deduped.set(yr, {
          year: yr,
          depth: Number(Number(rawVal).toFixed(2)),
          isForecast: false,
          date: p.date || `${yr}-05`,
        });
      }
    });
  }

  const histPoints = Array.from(deduped.values()).sort((a, b) => a.year - b.year);
  const fcPoint = (predictedValue != null && Number.isFinite(Number(predictedValue)))
    ? {
        year: targetYear,
        depth: Number(Number(predictedValue).toFixed(2)),
        isForecast: true,
      }
    : null;

  if (histPoints.length === 0) {
    return {
      empty: true,
      histPoints: [],
      fcPoint,
      rows: [],
      gaps: [],
      xTicks: [],
      maxDepth: 20,
      chartWidth,
      chartHeight: 200,
      padding,
      plotX0: padding.left,
      plotX1: chartWidth - padding.right,
      plotW: chartWidth - padding.left - padding.right,
      plotTop: padding.top,
      plotBottom: padding.top,
    };
  }

  const plotX0 = padding.left;
  const plotX1 = chartWidth - padding.right;
  const plotW = Math.max(120, plotX1 - plotX0);

  // Horizontal axis: 0 m on left, increasing depth rightward using clean intervals.
  const allDepths = histPoints.map((p) => p.depth);
  if (fcPoint) allDepths.push(fcPoint.depth);
  const maxObsDepth = Math.max(...allDepths, 5);
  const step = maxObsDepth > 120 ? 25 : (maxObsDepth > 50 ? 10 : 5);
  const maxDepth = Math.max(15, Math.ceil((maxObsDepth + step * 0.35) / step) * step);
  const scaleX = (depth) => plotX0 + (Math.max(0, depth) / maxDepth) * plotW;

  const xTicks = [];
  for (let d = 0; d <= maxDepth; d += step) {
    xTicks.push({ value: d, x: scaleX(d) });
  }

  const obsRowH = 23;
  const gapRowH = 26;
  const fcRowH = 30;

  const rows = [];
  const gaps = [];
  let cursorY = padding.top;

  histPoints.forEach((pt, idx) => {
    if (idx > 0) {
      const prev = histPoints[idx - 1];
      if (pt.year - prev.year - 1 >= 1) {
        const gapObj = {
          type: 'gap',
          startYear: prev.year + 1,
          endYear: pt.year - 1,
          isPreForecast: false,
          y: cursorY,
          height: gapRowH,
          cy: cursorY + gapRowH / 2,
        };
        rows.push(gapObj);
        gaps.push(gapObj);
        cursorY += gapRowH;
      }
    }
    rows.push({
      type: 'obs',
      year: pt.year,
      depth: pt.depth,
      date: pt.date,
      isLatest: idx === histPoints.length - 1,
      isForecast: false,
      y: cursorY,
      height: obsRowH,
      cy: cursorY + obsRowH / 2,
      cx: scaleX(pt.depth),
    });
    cursorY += obsRowH;
  });

  const lastObs = histPoints[histPoints.length - 1];
  let plottedFcRow = null;
  if (fcPoint) {
    if (targetYear - lastObs.year - 1 >= 1) {
      const preGap = {
        type: 'gap',
        startYear: lastObs.year + 1,
        endYear: targetYear - 1,
        isPreForecast: true,
        y: cursorY,
        height: gapRowH,
        cy: cursorY + gapRowH / 2,
      };
      rows.push(preGap);
      gaps.push(preGap);
      cursorY += gapRowH;
    }
    plottedFcRow = {
      type: 'forecast',
      year: targetYear,
      depth: fcPoint.depth,
      isForecast: true,
      y: cursorY,
      height: fcRowH,
      cy: cursorY + fcRowH / 2,
      cx: scaleX(fcPoint.depth),
    };
    rows.push(plottedFcRow);
    cursorY += fcRowH;
  }

  const plotBottom = cursorY + 6;
  const chartHeight = plotBottom + padding.bottom;

  return {
    empty: false,
    histPoints: rows.filter((r) => r.type === 'obs'),
    fcPoint: plottedFcRow,
    rows,
    gaps,
    xTicks,
    maxDepth,
    chartWidth,
    chartHeight,
    padding,
    plotX0,
    plotX1,
    plotW,
    plotTop: padding.top,
    plotBottom,
  };
}

/**
 * Horizontal Dot-Plot Water Level History & 2027 Model Projection Chart.
 */
export function ForecastTimeSeriesChart({
  historyPoints = [],
  targetYear = 2027,
  predictedValue = null,
  lang = 'en',
}) {
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const t = FORECAST_TRANSLATIONS[lang] || FORECAST_TRANSLATIONS.en;

  const padding = useMemo(
    () => ({ top: 18, right: 32, bottom: 56, left: 74 }),
    []
  );

  const layout = useMemo(
    () =>
      buildHorizontalDotPlotLayout(historyPoints, {
        targetYear,
        predictedValue,
        chartWidth: 820,
        padding,
      }),
    [historyPoints, targetYear, predictedValue, padding]
  );

  if (layout.empty) {
    return (
      <div className="as-card" style={{ padding: '28px 24px', textAlign: 'center', background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
        <IconChart size={24} style={{ color: 'var(--text-subtle)', marginBottom: '8px' }} />
        <h3 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 600, color: 'var(--color-neutral)', margin: '0 0 6px 0' }}>
          {t.chartEmptyTitle}
        </h3>
        <p style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-muted)', margin: 0, maxWidth: '520px', marginInline: 'auto', lineHeight: 1.5 }}>
          {t.chartEmptyDesc}
        </p>
      </div>
    );
  }

  const {
    rows,
    gaps,
    fcPoint,
    xTicks,
    chartWidth,
    chartHeight,
    plotX0,
    plotX1,
    plotW,
    plotTop,
    plotBottom,
  } = layout;

  const hasAnyGap = gaps.length > 0;
  const formatGapRange = (startYr, endYr) => (startYr === endYr ? `${startYr}` : `${startYr}–${endYr}`);
  const projectedHeading = (t.projectedLabel || '{year} Model Projection').replace('{year}', String(targetYear));

  // Position 2027 inline amber value callout safely without clipping right edge
  const fcInlineLabel = fcPoint
    ? (() => {
        const text = `${fcPoint.depth.toFixed(2)} ${t.meterShort}`;
        const badgeW = 66;
        const badgeH = 20;
        const fitsRight = fcPoint.cx + 14 + badgeW <= plotX1;
        const x = fitsRight ? fcPoint.cx + 12 : Math.max(plotX0 + 4, fcPoint.cx - badgeW - 12);
        const y = fcPoint.cy - badgeH / 2;
        return { x, y, w: badgeW, h: badgeH, text };
      })()
    : null;

  // Non-clipping interactive tooltip showing Year, Depth, and Status
  const tooltipGeom = hoveredPoint
    ? (() => {
        const yearLine = `${t.tooltipYearLabel || 'Year'}: ${hoveredPoint.year}`;
        const depthLine = `${t.tooltipDepthLabel || 'Groundwater depth'}: ${hoveredPoint.depth.toFixed(2)} ${t.depthUnit}`;
        const statusVal = hoveredPoint.isForecast ? t.tooltipProjected : t.tooltipMeasured;
        const statusLine = `${t.tooltipStatusLabel || 'Status'}: ${statusVal}`;
        const maxChars = Math.max(yearLine.length, depthLine.length, statusLine.length);
        const boxW = Math.max(200, Math.min(320, maxChars * 6.8 + 24));
        const boxH = 58;
        const rawX = hoveredPoint.cx - boxW / 2;
        const x = Math.max(plotX0 + 4, Math.min(chartWidth - boxW - 8, rawX));
        const aboveY = hoveredPoint.cy - boxH - 12;
        const y = aboveY >= 6 ? aboveY : Math.min(chartHeight - boxH - 6, hoveredPoint.cy + 14);
        return { x, y, w: boxW, h: boxH, yearLine, depthLine, statusLine };
      })()
    : null;

  return (
    <div style={{ position: 'relative', width: '100%', display: 'flex', flexDirection: 'column', gap: '12px', fontFamily: 'var(--font-farmer)' }}>
      {/* Editorial Title & Subtitle */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
        <span style={{ fontSize: 'var(--type-eyebrow-size)', fontWeight: 'var(--type-eyebrow-weight)', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: 'var(--type-eyebrow-spacing)', fontFamily: 'var(--font-sans)' }}>
          {t.chartHistoricalTrend}
        </span>
        <h2 style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 'var(--type-section-title-weight)', color: 'var(--color-neutral)', margin: '4px 0 0 0', letterSpacing: '0', fontFamily: 'var(--font-serif)' }}>
          {lang === 'kn' ? `ಅಂತರ್ಜಲ ಮಟ್ಟದ ಇತಿಹಾಸ ಮತ್ತು ${targetYear} ಮುನ್ಸೂಚನೆ` : `Water Level History & ${targetYear} Projection`}
        </h2>
        <p style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-muted)', margin: '4px 0 0 0', lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>
          {t.chartSubtitle}
        </p>
      </div>

      {/* Inline Reference-Style Legend */}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '18px', fontSize: 'var(--type-sub-size)', color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
          <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#ffffff', border: '1px solid #3f3f46', display: 'inline-block' }} />
          <span>{t.legendMeasured}</span>
        </span>
        {hasAnyGap && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--text-muted)' }}>
            <span style={{ width: '14px', height: '10px', borderRadius: '2px', border: '1px dashed #52525b', display: 'inline-block' }} />
            <span>{t.legendGap}</span>
          </span>
        )}
        {fcPoint && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
            <span style={{ width: '9px', height: '9px', background: '#f59e0b', transform: 'rotate(45deg)', display: 'inline-block' }} />
            <span style={{ color: '#fbbf24' }}>{projectedHeading}</span>
          </span>
        )}
      </div>

      {/* Horizontal Dot-Plot SVG Surface */}
      <div className="forecast-chart-canvas-wrap">
        <svg
          className="forecast-chart-svg"
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          preserveAspectRatio="xMidYMid meet"
          aria-label={t.chartTitle}
        >
          {/* Subtle Vertical Depth Gridlines & Bottom Depth Axis Ticks (0 m on Left -> Increasing Right) */}
          {xTicks.map((tk) => (
            <g key={`xt-${tk.value}`}>
              <line
                x1={tk.x}
                y1={plotTop}
                x2={tk.x}
                y2={plotBottom}
                stroke={tk.value === 0 ? '#3f424a' : '#2c2e34'}
                strokeWidth={tk.value === 0 ? 1.1 : 0.85}
              />
              <text
                x={tk.x}
                y={plotBottom + 18}
                fill="#a1a1aa"
                fontSize="11.5"
                textAnchor="middle"
                fontFamily="var(--font-mono)"
              >
                {tk.value}{lang === 'kn' ? ' ಮೀ' : ' m'}
              </text>
            </g>
          ))}

          {/* Centered Horizontal Axis Title */}
          <text
            x={(plotX0 + plotX1) / 2}
            y={plotBottom + 42}
            fill="#d4d4d8"
            fontSize="12"
            fontWeight="500"
            textAnchor="middle"
            fontFamily="var(--font-sans)"
          >
            {t.axisDepth}
          </text>

          {/* Individual Year Rows, Dynamic Gap Separators, and 2027 Projection Row */}
          {rows.map((row) => {
            if (row.type === 'gap') {
              const rangeStr = formatGapRange(row.startYear, row.endYear);
              const gapLabel = (t.noObservationsGap || 'No observations recorded: {range}').replace('{range}', rangeStr);
              return (
                <g key={`gap-${row.startYear}-${row.endYear}`} aria-label={gapLabel}>
                  <rect
                    x={plotX0 + 1}
                    y={row.cy - 10}
                    width={plotW - 2}
                    height={20}
                    rx="4"
                    fill="#a1a1aa"
                    fillOpacity="0.04"
                    stroke="#3f424a"
                    strokeWidth="0.9"
                    strokeDasharray="3,3"
                  />
                  <text
                    x={(plotX0 + plotX1) / 2}
                    y={row.cy + 3.5}
                    fill="#9ca3af"
                    fontSize="11"
                    fontWeight="500"
                    textAnchor="middle"
                    fontFamily="var(--font-sans)"
                  >
                    {gapLabel}
                  </text>
                </g>
              );
            }

            if (row.type === 'forecast') {
              const trackW = Math.max(4, row.cx - plotX0);
              return (
                <g key={`fc-${row.year}`}>
                  <rect
                    x={plotX0 + 1}
                    y={row.cy - 12}
                    width={plotW - 2}
                    height={24}
                    rx="4"
                    fill="#f59e0b"
                    fillOpacity="0.06"
                  />
                  <text
                    x={plotX0 - 12}
                    y={row.cy + 4}
                    fill="#f59e0b"
                    fontSize="12"
                    fontWeight="700"
                    textAnchor="end"
                    fontFamily="var(--font-mono)"
                  >
                    {row.year}
                  </text>
                  <rect
                    x={plotX0}
                    y={row.cy - 4}
                    width={trackW}
                    height={8}
                    rx="4"
                    fill="#f59e0b"
                    fillOpacity="0.22"
                  />
                  <polygon
                    points={`${row.cx},${row.cy - 7} ${row.cx + 7},${row.cy} ${row.cx},${row.cy + 7} ${row.cx - 7},${row.cy}`}
                    fill="#f59e0b"
                    stroke="#18191d"
                    strokeWidth="1.8"
                  />
                  <circle
                    cx={row.cx}
                    cy={row.cy}
                    r="11"
                    fill="transparent"
                    tabIndex={0}
                    style={{ cursor: 'pointer' }}
                    aria-label={`${row.year}: ${row.depth} ${t.depthUnit} (${t.tooltipProjected})`}
                    onMouseEnter={() => setHoveredPoint(row)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    onFocus={() => setHoveredPoint(row)}
                    onBlur={() => setHoveredPoint(null)}
                    onClick={() => setHoveredPoint((prev) => (prev?.isForecast ? null : row))}
                  />
                  {fcInlineLabel && (
                    <g transform={`translate(${fcInlineLabel.x}, ${fcInlineLabel.y})`} style={{ pointerEvents: 'none' }}>
                      <rect
                        x="0"
                        y="0"
                        width={fcInlineLabel.w}
                        height={fcInlineLabel.h}
                        rx="4"
                        fill="#18191d"
                        stroke="#f59e0b"
                        strokeWidth="1"
                      />
                      <text
                        x={fcInlineLabel.w / 2}
                        y="13.5"
                        fill="#fbbf24"
                        fontSize="11"
                        fontWeight="700"
                        textAnchor="middle"
                        fontFamily="var(--font-mono)"
                      >
                        {fcInlineLabel.text}
                      </text>
                    </g>
                  )}
                </g>
              );
            }

            // Measured observation row (dot only; no connecting lines across years)
            const trackW = Math.max(4, row.cx - plotX0);
            const isHovered = hoveredPoint && !hoveredPoint.isForecast && hoveredPoint.year === row.year;
            return (
              <g key={`obs-${row.year}`}>
                <text
                  x={plotX0 - 12}
                  y={row.cy + 4}
                  fill={row.isLatest || isHovered ? '#ffffff' : '#c4c7d0'}
                  fontSize="11.5"
                  fontWeight={row.isLatest || isHovered ? '600' : '400'}
                  textAnchor="end"
                  fontFamily="var(--font-mono)"
                >
                  {row.year}
                </text>
                <rect
                  x={plotX0}
                  y={row.cy - 4}
                  width={trackW}
                  height={8}
                  rx="4"
                  fill={isHovered ? '#3a3d46' : '#2b2d34'}
                />
                <circle
                  cx={row.cx}
                  cy={row.cy}
                  r={row.isLatest || isHovered ? 5.2 : 4.5}
                  fill="#ffffff"
                  stroke="#18191d"
                  strokeWidth="1.4"
                />
                <circle
                  cx={row.cx}
                  cy={row.cy}
                  r="10"
                  fill="transparent"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  aria-label={`${row.year}: ${row.depth} ${t.depthUnit} (${t.tooltipMeasured})`}
                  onMouseEnter={() => setHoveredPoint(row)}
                  onMouseLeave={() => setHoveredPoint(null)}
                  onFocus={() => setHoveredPoint(row)}
                  onBlur={() => setHoveredPoint(null)}
                  onClick={() => setHoveredPoint((prev) => (!prev?.isForecast && prev?.year === row.year ? null : row))}
                />
              </g>
            );
          })}

          {/* Hover / Tap Interactive Tooltip */}
          {tooltipGeom && (
            <g transform={`translate(${tooltipGeom.x}, ${tooltipGeom.y})`} style={{ pointerEvents: 'none' }}>
              <rect
                x="0"
                y="0"
                width={tooltipGeom.w}
                height={tooltipGeom.h}
                rx="4"
                fill="#141518"
                stroke={hoveredPoint.isForecast ? '#f59e0b' : '#52525b'}
                strokeWidth="1"
              />
              <text
                x="11"
                y="16"
                fill={hoveredPoint.isForecast ? '#fbbf24' : '#ffffff'}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {tooltipGeom.yearLine}
              </text>
              <text
                x="11"
                y="32"
                fill="#e4e4e7"
                fontSize="11"
                fontWeight="500"
                fontFamily="var(--font-mono)"
              >
                {tooltipGeom.depthLine}
              </text>
              <text
                x="11"
                y="47"
                fill={hoveredPoint.isForecast ? '#fbbf24' : '#a1a1aa'}
                fontSize="10.5"
                fontWeight="500"
                fontFamily="var(--font-sans)"
              >
                {tooltipGeom.statusLine}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Clear Plain-Language Explanation Below Chart */}
      <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-secondary)', background: 'var(--bg-card-alt)', padding: '12px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', lineHeight: 1.5, fontFamily: 'var(--font-farmer)' }}>
        {t.chartDepthNote}
      </div>
    </div>
  );
}

export default function AIForecastPanel({
  selectedStation = null,
  onSelectStation = null,
  onToast = null,
  initialForecast = null,
  initialHistory = null,
  initialGec = null,
  initialLang = null,
}) {
  const { lang: contextLang, setLang: contextSetLang } = useLanguage();
  const lang = initialLang || contextLang || 'en';
  const handleSetLang = contextSetLang;

  const t = FORECAST_TRANSLATIONS[lang] || FORECAST_TRANSLATIONS.en;

  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState(selectedStation?.station_id || '');
  const [forecast, setForecast] = useState(initialForecast);
  const [historyObservations, setHistoryObservations] = useState(initialHistory || []);
  const [gecAssessment, setGecAssessment] = useState(initialGec);
  const [loadingStations, setLoadingStations] = useState(!initialForecast);
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Geolocation states
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  // Sync stationId when parent selectedStation changes
  useEffect(() => {
    if (selectedStation?.station_id && selectedStation.station_id !== stationId) {
      setStationId(selectedStation.station_id);
    }
  }, [selectedStation]);

  const fetchStations = async () => {
    setLoadingStations(true);
    try {
      const res = await fetchWithFallback('/api/ai/stations?limit=500');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.value || data.stations || []);
      setStations(list);
      setError(null);

      // Auto-select initial station if none is currently selected
      if (!stationId && list.length > 0) {
        const defaultStation = list.find(s => s.station_id === '0098c762f561') || list[0];
        setStationId(defaultStation.station_id);
        if (onSelectStation) onSelectStation(defaultStation);
      }
    } catch (err) {
      console.warn('Could not load AI stations:', err);
      setError(t.serviceOffline);
    } finally {
      setLoadingStations(false);
    }
  };

  useEffect(() => {
    if (!initialForecast) {
      fetchStations();
    }
  }, [initialForecast]);

  // Fetch forecast and historical observations for selected station
  // Immediately resets previous station state to prevent stale data leakage
  useEffect(() => {
    if (!stationId) {
      setForecast(initialForecast || null);
      setHistoryObservations(initialHistory || []);
      setGecAssessment(initialGec || null);
      return;
    }

    if (initialForecast && (!stationId || stationId === selectedStation?.station_id)) {
      return; // Pre-provided test fixtures
    }

    let isMounted = true;
    setLoadingForecast(true);
    // IMMEDIATE RESET to guarantee no stale data from previous station
    setForecast(null);
    setHistoryObservations([]);
    setGecAssessment(null);
    setError(null);

    const stn = stations.find(s => s.station_id === stationId) || selectedStation;
    const block = stn?.block;
    const district = stn?.district;
    const canonicalId = (district && block)
      ? `KA:${district.toUpperCase().replace(/\s+/g, '_')}:${block.toUpperCase().replace(/\s+/g, '_')}`
      : null;

    const forecastPromise = fetchWithFallback(`/api/ai/forecast/${encodeURIComponent(stationId)}`)
      .then(r => r.ok ? r.json() : null)
      .catch(() => null);

    const gecPromise = block
      ? fetch(`${API_BASE}/api/gec/assessment-unit/${encodeURIComponent(block)}${canonicalId ? `?canonical_id=${encodeURIComponent(canonicalId)}` : ''}`)
          .then(r => r.ok ? r.json() : null)
          .catch(() => null)
      : Promise.resolve(null);

    Promise.all([forecastPromise, gecPromise]).then(([fcData, gecData]) => {
      if (!isMounted) return;

      if (fcData) {
        setForecast(fcData);
        if (fcData.historical_observations && Array.isArray(fcData.historical_observations)) {
          setHistoryObservations(fcData.historical_observations);
        } else {
          setHistoryObservations([]);
        }
        console.log(`[JalDrishti Forecast] Station ID: ${stationId} | Target Year: ${fcData.target_forecast_year} | 2027 Pred: ${fcData.target_depth_mbgl} m bgl | Baseline:`, fcData.baseline_observation);
      } else {
        setForecast(null);
        setHistoryObservations([]);
        console.log(`[JalDrishti Forecast] Station ID: ${stationId} | Forecast Unavailable`);
      }

      if (gecData && gecData.category && gecData.category !== 'unassessed') {
        setGecAssessment(gecData);
      } else {
        setGecAssessment(null);
      }

      setLoadingForecast(false);
    }).catch(() => {
      if (isMounted) setLoadingForecast(false);
    });

    return () => { isMounted = false; };
  }, [stationId, selectedStation, stations, initialForecast, initialHistory, initialGec]);

  const handleStationChange = (id) => {
    setStationId(id);
    if (onSelectStation) {
      const found = stations.find(s => s.station_id === id);
      if (found) onSelectStation(found);
    }
  };

  // Handle GPS location to find nearest station
  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(t.locationNotSupported);
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const userLat = pos.coords.latitude;
        const userLon = pos.coords.longitude;
        setUserLocation({ lat: userLat, lon: userLon });
        setLocationError(null);

        if (stations.length > 0) {
          let nearest = null;
          let minDist = Infinity;
          stations.forEach(s => {
            if (s.latitude != null && s.longitude != null) {
              const dLat = s.latitude - userLat;
              const dLon = s.longitude - userLon;
              const dist = Math.sqrt(dLat * dLat + dLon * dLon);
              if (dist < minDist) {
                minDist = dist;
                nearest = s;
              }
            }
          });
          if (nearest) {
            handleStationChange(nearest.station_id);
            if (onToast) onToast(t.locationFoundNearest.replace('{station}', nearest.station_name || nearest.village || nearest.station_id), 'success');
          }
        }
      },
      (err) => {
        setLocating(false);
        let msg = t.locationPermissionNotGranted;
        if (err.code === 1) {
          msg = t.locationPermissionDenied;
        } else if (err.code === 2) {
          msg = t.locationUnavailable;
        } else if (err.code === 3) {
          msg = t.locationTimeout;
        }
        setLocationError(msg);
      },
      { timeout: 8000, enableHighAccuracy: false }
    );
  };

  const filteredStations = useMemo(() => {
    if (!searchQuery.trim()) return stations;
    const q = searchQuery.toLowerCase().trim();
    return stations.filter(s =>
      (s.village && s.village.toLowerCase().includes(q)) ||
      (s.block && s.block.toLowerCase().includes(q)) ||
      (s.district && s.district.toLowerCase().includes(q)) ||
      (s.station_name && s.station_name.toLowerCase().includes(q)) ||
      (s.station_id && s.station_id.toLowerCase().includes(q))
    );
  }, [stations, searchQuery]);

  // Current active station metadata
  const currentStation = useMemo(() => {
    const fromList = stations.find(s => s.station_id === stationId);
    if (fromList) return fromList;
    if (selectedStation?.station_id === stationId) return selectedStation;
    return null;
  }, [stations, stationId, selectedStation]);

  // Authoritative target projection for farmers: Pre-Monsoon 2027
  const targetProjection = useMemo(() => {
    if (!forecast) return null;

    // Check authoritative 2027 projection
    if (forecast.multi_year_projections && Array.isArray(forecast.multi_year_projections)) {
      const proj2027 = forecast.multi_year_projections.find(h => h.target_year === 2027);
      if (proj2027 && proj2027.predicted_depth_mbgl != null) {
        return {
          targetYear: 2027,
          isFuture: true,
          label: t.targetSummer,
          predictedDepth: Number(Number(proj2027.predicted_depth_mbgl).toFixed(2)),
          isAvailable: true,
        };
      }
    }

    // Direct target_depth_mbgl from AI service
    if (forecast.target_forecast_year === 2027 && forecast.target_depth_mbgl != null) {
      return {
        targetYear: 2027,
        isFuture: true,
        label: t.targetSummer,
        predictedDepth: Number(Number(forecast.target_depth_mbgl).toFixed(2)),
        isAvailable: true,
      };
    }

    // If 2027 is NOT available, do NOT relabel an older year as 2027!
    return {
      targetYear: 2027,
      isFuture: true,
      label: t.targetSummer,
      predictedDepth: null,
      isAvailable: false,
      reason: t.forecastUnavailableReason.replace('{year}', String(forecast.data_end_year || 'prior years')),
    };
  }, [forecast, t]);

  const predValue = targetProjection?.predictedDepth ?? null;

  // Baseline observation extraction
  const baselineInfo = useMemo(() => {
    // If AI service provided baseline_observation, use it directly
    if (forecast?.baseline_observation && forecast.baseline_observation.depth_mbgl != null) {
      const b = forecast.baseline_observation;
      const val = Number(b.depth_mbgl);
      const yr = b.year || 2025;
      const dateStr = b.date || `May ${yr}`;
      const disp = predValue != null ? Number((predValue - val).toFixed(2)) : null;
      return {
        baselineValue: val,
        baselineYear: yr,
        baselineDate: dateStr,
        displacement: disp,
        intervalYears: 2027 - yr,
        status: yr === 2025 ? 'valid_2025' : 'prior_year',
        reason: `${t.recordedDateLabel} ${dateStr}`,
      };
    }

    return getBaselineAndDisplacement(historyObservations, predValue, 2027);
  }, [forecast, historyObservations, predValue, t]);

  // 2027 Groundwater Outlook Computation
  const groundwaterOutlook = useMemo(() => {
    return computeGroundwaterOutlook(
      predValue,
      baselineInfo.baselineValue,
      baselineInfo.baselineDate || 'May 2025',
      lang
    );
  }, [predValue, baselineInfo, lang]);

  // Official CGWB GEC-2015 Assessment Metadata
  const rawGecCat = gecAssessment?.official_category || gecAssessment?.category || gecAssessment?.category_label || null;
  const gecMeta = useMemo(() => {
    return getGecStatusMetadata(rawGecCat, lang);
  }, [rawGecCat, lang]);

  // Sync handler
  const handleSyncModel = async () => {
    setIsSyncing(true);
    try {
      await fetchStations();
      if (onToast) onToast(t.toastSyncSuccess, 'success');
    } catch (e) {
      if (onToast) onToast(t.toastSyncError, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div
      className={`as-section font-sans farmer-forecast-root ${lang === 'kn' ? 'lang-kn' : 'lang-en'}`}
      lang={lang}
      style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}
    >

      {/* ═════════════════════════════════════════════════════════════════════
          1. HEADER: LANGUAGE TOGGLE & LOCATION TITLE
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="as-card" style={{ padding: '28px 32px', background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', boxShadow: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
          <div>
            <span style={{ fontSize: 'var(--type-eyebrow-size)', fontWeight: 'var(--type-eyebrow-weight)', color: 'var(--color-tertiary)', textTransform: 'uppercase', letterSpacing: 'var(--type-eyebrow-spacing)', fontFamily: 'var(--font-sans)' }}>
              {t.locationForecast}
            </span>
            <h1 style={{ fontSize: 'var(--type-hero-title-size)', fontWeight: 'var(--type-hero-title-weight)', lineHeight: 'var(--type-hero-title-lh)', color: 'var(--color-neutral)', margin: '6px 0 0 0', letterSpacing: '0', fontFamily: 'var(--font-serif)' }}>
              {t.pageTitle}
            </h1>
            <p style={{ fontSize: 'var(--type-hero-desc-size)', color: 'var(--text-muted)', margin: '8px 0 0 0', lineHeight: 'var(--type-hero-desc-lh)', fontFamily: 'var(--font-sans)' }}>
              {t.pageSubtitle}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={handleSyncModel}
              disabled={isSyncing}
              title={t.refreshData}
              style={{ fontSize: 'var(--type-button-size)', padding: '6px 14px', fontFamily: 'var(--font-sans)' }}
            >
              <IconRotateCcw size={14} className={isSyncing ? 'spinner-icon' : ''} style={{ marginRight: '6px' }} />
              {isSyncing ? t.refreshing : t.refreshData}
            </button>
          </div>
        </div>

        {/* Location Search, Station Selection & Geolocation */}
        <div className="forecast-selector-grid">
          <div className="search-input-wrap">
            <IconSearch size={15} className="search-icon" style={{ color: 'var(--color-muted)' }} />
            <input
              type="text"
              className="form-input form-input-sm"
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              disabled={loadingStations}
              style={{ fontSize: '15px', background: 'var(--color-surface)', color: 'var(--color-on-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', fontFamily: 'var(--font-sans)' }}
            />
            {searchQuery && (
              <button className="clear-btn" onClick={() => setSearchQuery('')} aria-label={t.clearSearch}>×</button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <select
              className="form-select form-select-sm"
              value={stationId}
              onChange={e => handleStationChange(e.target.value)}
              disabled={loadingStations || filteredStations.length === 0}
              style={{ fontSize: '15px', flex: 1, background: 'var(--color-surface)', color: 'var(--color-on-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', fontFamily: 'var(--font-sans)' }}
              aria-label={t.selectStationAria}
            >
              {loadingStations ? (
                <option>{t.connectingStations}</option>
              ) : filteredStations.length === 0 ? (
                <option value="">{t.noMatches}</option>
              ) : (
                <>
                  {!stationId && <option value="">{t.selectPrompt}</option>}
                  {filteredStations.map(s => {
                    const parts = [];
                    if (s.village) parts.push(s.village);
                    if (s.block) parts.push(`${s.block} ${t.talukSuffix}`);
                    if (s.district) parts.push(`${s.district} ${t.districtSuffix}`);
                    return (
                      <option key={s.station_id} value={s.station_id}>
                        {parts.join(' · ')} ({s.station_name || s.village || s.station_id})
                      </option>
                    );
                  })}
                </>
              )}
            </select>

            <button
              type="button"
              className={`btn ${userLocation ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={handleUseLocation}
              disabled={locating || loadingStations}
              title={t.useMyLocation}
              style={{
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                fontSize: '14px',
                fontFamily: 'var(--font-sans)',
              }}
            >
              <IconMap size={14} className={locating ? 'spinner-icon' : ''} />
              <span>{locating ? t.locating : (userLocation ? t.locationActive : t.useMyLocation)}</span>
            </button>
          </div>
        </div>

        {/* Location Permission / Geolocation Notice */}
        {locationError && (
          <div style={{
            marginTop: '10px',
            background: 'var(--bg-card-alt)',
            border: '1px solid var(--color-tertiary)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '14px',
            color: 'var(--color-tertiary)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <IconAlert size={14} />
              <span>{locationError}</span>
            </div>
            <button
              onClick={() => setLocationError(null)}
              style={{ background: 'transparent', border: 'none', color: 'var(--color-tertiary)', cursor: 'pointer', fontSize: '16px', lineHeight: 1 }}
              aria-label={t.dismissNotice}
            >
              ×
            </button>
          </div>
        )}

        {/* Location Summary Strip with Explicit Station ID */}
        {currentStation && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--color-border)', fontSize: 'var(--type-item-title-size)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)', marginRight: '6px', fontSize: 'var(--type-sub-size)' }}>{t.selectedLocation}</span>
                <strong style={{ color: 'var(--color-neutral)', fontFamily: 'var(--font-serif)', fontSize: 'var(--type-section-title-size)', fontWeight: 'var(--type-section-title-weight)' }}>
                  {currentStation.station_name || currentStation.village || t.monitoringStationFallback}, {currentStation.block ? `${currentStation.block} ${t.talukSuffix}, ` : ''}{currentStation.district} {t.districtSuffix}
                </strong>
              </div>
              <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-full)', padding: '3px 10px', fontSize: 'var(--type-sub-size)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{t.selectedStationId}</span> <code className="font-mono" style={{ color: 'var(--color-neutral)' }}>{currentStation.station_id}</code>
              </div>
            </div>
            <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--color-muted)' }}>
              {t.dataSource}
            </div>
          </div>
        )}
      </div>

      {/* Error Notice */}
      {error && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--color-error)', borderRadius: 'var(--radius-md)', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--color-error)', fontSize: '15px' }}>
            <IconAlert size={16} />
            <span>{error}</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={fetchStations} style={{ fontSize: '14px' }}>{t.retry}</button>
        </div>
      )}

      {/* Loading Spinner */}
      {loadingForecast && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '32px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div className="spinner-ring" />
          <span style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
            {t.loadingForecast}
          </span>
        </div>
      )}

      {/* Clean Unavailability Notice when 2027 Forecast is Missing (Zero Fake Data) */}
      {!loadingForecast && (!forecast || (targetProjection && !targetProjection.isAvailable)) && (
        <div className="as-card" style={{ padding: '32px 24px', textAlign: 'center', background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
          <IconAlert size={28} style={{ color: '#f59e0b', marginBottom: '10px' }} />
          <h3 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 'var(--type-card-title-weight)', color: 'var(--color-neutral)', margin: '0 0 8px 0' }}>
            {t.noForecastAvailable}
          </h3>
          <p style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', margin: 0, maxWidth: '640px', marginInline: 'auto', lineHeight: 1.5 }}>
            {targetProjection?.reason || t.noForecastSubtext}
          </p>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════
          2. MAIN RESULT: 2027 PREDICTED DEPTH & SIMPLE OUTLOOK
          ═════════════════════════════════════════════════════════════════════ */}
      {forecast && targetProjection && targetProjection.isAvailable && !loadingForecast && (
        <>
          {/* Main Forecast Depth Summary Card */}
          <div className="as-card" style={{ padding: '22px 24px', background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
            <div className="forecast-depth-grid">

              {/* Left Column: Predicted Groundwater Depth */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 'var(--type-caption-size)', fontWeight: 600, margin: 0, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {t.forecastTargetLabel}
                  </span>
                  <span style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', fontSize: 'var(--type-caption-size)', padding: '3px 10px', borderRadius: '4px', fontWeight: 600 }}>
                    {targetProjection.label}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', margin: '8px 0' }}>
                  <span style={{ fontSize: '38px', fontWeight: 800, color: 'var(--color-neutral)', letterSpacing: '-0.02em', lineHeight: 1 }} className="font-mono">
                    {predValue != null ? predValue : '—'}
                  </span>
                  <span style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-secondary)' }} className="font-mono">
                    {t.depthUnit}
                  </span>
                </div>

                <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-secondary)' }}>
                  {t.depthUnitFull}
                </div>
              </div>

              {/* Right Column: Direct Explanation of the Number */}
              <div className="forecast-depth-explanation">
                <h3 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 'var(--type-card-title-weight)', color: 'var(--color-neutral)', margin: '0 0 8px 0' }}>
                  {t.depthMeaningHeading}
                </h3>
                <p style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                  {getDepthExplanationText(predValue, lang)}
                </p>
                {baselineInfo.baselineValue != null && (
                  <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)', marginTop: '10px', lineHeight: 1.4 }}>
                    {t.latestObsNote.replace('{depth}', String(baselineInfo.baselineValue)).replace('{date}', formatLocalizedDate(baselineInfo.baselineDate, lang))}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              3. 2027 GROUNDWATER OUTLOOK CARD (PRIMARY FARMER RESULT)
              ═════════════════════════════════════════════════════════════════ */}
          <div className="as-card" style={{ padding: '24px', background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <IconInfo size={20} style={{ color: 'var(--color-neutral)' }} />
                <h2 style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 'var(--type-section-title-weight)', color: 'var(--color-neutral)', margin: 0, fontFamily: 'var(--font-serif)' }}>
                  {t.outlookCardTitle}
                </h2>
              </div>
              <span
                className={`farmer-status-badge ${groundwaterOutlook.badgeClass || ''}`}
                style={{
                  background: groundwaterOutlook.badgeColor === '#22c55e' ? 'rgba(34, 197, 94, 0.15)' :
                              groundwaterOutlook.badgeColor === '#f59e0b' ? 'rgba(245, 158, 11, 0.15)' :
                              groundwaterOutlook.badgeColor === '#3b82f6' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(156, 163, 175, 0.15)',
                  color: groundwaterOutlook.badgeColor,
                  border: `1px solid ${groundwaterOutlook.badgeColor}55`,
                  fontSize: 'var(--type-sub-size)',
                  fontWeight: 600,
                  padding: '6px 16px',
                  borderRadius: '6px',
                }}
              >
                {groundwaterOutlook.title}
              </span>
            </div>

            {/* A. AI Groundwater Outlook Result */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '20px 24px', marginBottom: '16px', boxShadow: 'none' }}>
              <p style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 8px 0', fontWeight: 400, fontFamily: 'var(--font-sans)' }}>
                {groundwaterOutlook.description}
              </p>
              <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--color-muted)', fontFamily: 'var(--font-sans)' }}>
                {t.pointEstimateNote}
              </div>
            </div>

            {/* B. Official Groundwater Assessment Status (Separately evaluated administrative unit) */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '24px 26px', marginBottom: '16px', boxShadow: 'none' }}>
              {/* Header: Title, Taluk & Assessment Year, and Large Status Badge */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 'var(--type-section-title-weight)', color: 'var(--color-neutral)', margin: 0, textTransform: 'capitalize', fontFamily: 'var(--font-serif)' }}>
                    {t.officialStatusHeading}
                  </h3>
                  {currentStation?.block && (
                    <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--color-muted)', marginTop: '4px', fontFamily: 'var(--font-sans)' }}>
                      {currentStation.block} {t.talukSuffix}
                      {gecAssessment && gecMeta.key !== 'unassessed' && gecAssessment.assessment_year && (
                        <span> · {t.assessmentYearLabel} {gecAssessment.assessment_year}</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Large Readable Status Badge */}
                <span
                  className={`farmer-status-badge ${gecMeta.badgeClass}`}
                  style={{
                    background: gecMeta.background,
                    color: gecMeta.color,
                    border: gecMeta.border,
                    fontSize: 'var(--type-sub-size)',
                    fontWeight: 600,
                    padding: '8px 18px',
                    borderRadius: 'var(--radius-md)',
                    letterSpacing: '0.02em',
                    fontFamily: 'var(--font-sans)',
                  }}
                >
                  {gecMeta.displayLabel}
                </span>
              </div>

              {/* Status Details */}
              {gecAssessment && gecMeta.key !== 'unassessed' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '14px' }}>
                  {/* Stage of Groundwater Extraction (SOE) */}
                  {gecAssessment.stage_of_extraction_pct != null && (
                    <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <span style={{ fontSize: 'var(--type-body-size)', fontWeight: 500, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                        {t.stageOfExtractionLabel}
                      </span>
                      <span className="font-mono" style={{ fontSize: 'var(--type-stat-lg-size)', fontWeight: 'var(--type-stat-lg-weight)', color: 'var(--color-neutral)', lineHeight: 1 }}>
                        {gecAssessment.stage_of_extraction_pct}%
                      </span>
                    </div>
                  )}

                  {/* What does this mean? */}
                  <div>
                    <h4 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 'var(--type-card-title-weight)', color: 'var(--color-neutral)', margin: '0 0 8px 0', fontFamily: 'var(--font-sans)' }}>
                      {t.whatDoesThisMean}
                    </h4>
                    <p style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 10px 0', fontFamily: 'var(--font-sans)' }}>
                      {lang === 'kn' ? gecMeta.descriptionKn : gecMeta.descriptionEn}
                    </p>
                    <p style={{ fontSize: 'var(--type-sub-size)', color: 'var(--color-muted)', lineHeight: 1.5, margin: 0, fontFamily: 'var(--font-sans)' }}>
                      {t.talukDisclaimer}
                    </p>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: '12px' }}>
                  <p style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 6px 0', fontFamily: 'var(--font-sans)' }}>
                    {t.officialStatusUnavailable}
                  </p>
                  <p style={{ fontSize: 'var(--type-sub-size)', color: 'var(--color-muted)', lineHeight: 1.5, margin: 0, fontFamily: 'var(--font-sans)' }}>
                    {t.unassessedDisclaimer}
                  </p>
                </div>
              )}
            </div>

            {/* C. What should the farmer do? (Short responsible advice) */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '22px 24px', boxShadow: 'none' }}>
              <h3 style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 'var(--type-section-title-weight)', color: 'var(--color-neutral)', margin: '0 0 12px 0', fontFamily: 'var(--font-serif)' }}>
                {t.whatShouldFarmerDo}
              </h3>
              <ul className="farmer-guidance-list" style={{ margin: 0, paddingLeft: '22px', fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '10px', fontFamily: 'var(--font-sans)' }}>
                {groundwaterOutlook.guidance.map((item, idx) => (
                  <li key={idx} style={{ lineHeight: 1.5 }}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              4. FULL-WIDTH GROUNDWATER FORECAST CHART
              ═════════════════════════════════════════════════════════════════ */}
          <div className="forecast-chart-card">
            <ForecastTimeSeriesChart
              historyPoints={historyObservations}
              targetYear={targetProjection.targetYear}
              predictedValue={predValue}
              lang={lang}
            />
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              5. REGIONAL MONITORING LIMITATIONS & DISCLAIMER
              ═════════════════════════════════════════════════════════════════ */}
          <div className="as-card" style={{ padding: '20px 24px', background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
            <h4 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 'var(--type-card-title-weight)', color: 'var(--color-neutral)', margin: '0 0 8px 0' }}>
              {t.disclaimerTitle}
            </h4>
            <p style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 10px 0' }}>
              {t.disclaimerText}
            </p>
            <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-subtle)', lineHeight: 1.5 }}>
              {t.assessmentNotice}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
