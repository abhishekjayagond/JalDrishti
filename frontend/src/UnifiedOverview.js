import React, { useState, useMemo } from 'react';
import GroundwaterHistoryChart from './GroundwaterHistoryChart';
import { useLanguage } from './LanguageContext';
import {
  IconSearch,
  IconMap,
  IconChart,
  IconArrowRight,
  IconInfo,
  IconClose,
  IconCompass,
  IconRotateCcw,
  IconCheck,
  IconSprout,
  StatusSymbol
} from './icons';

/**
 * Calculates great-circle distance between two coordinates in kilometers using Haversine formula.
 * Returns null if any coordinate is missing or invalid.
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);
  if (!Number.isFinite(nLat1) || !Number.isFinite(nLon1) || !Number.isFinite(nLat2) || !Number.isFinite(nLon2)) return null;

  const R = 6371; // Earth's mean radius in km
  const dLat = (nLat2 - nLat1) * (Math.PI / 180);
  const dLon = (nLon2 - nLon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(nLat1 * (Math.PI / 180)) * Math.cos(nLat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const dist = R * c;
  return Number(dist.toFixed(1));
}

/**
 * Operational Groundwater Depth Distribution Chart
 * Renders the empirical point-level distribution of monitoring stations across operational screening bands:
 * - 0–8 m bgl (Shallow)
 * - 8–15 m bgl (Moderate)
 * - 15–25 m bgl (Deep)
 * - Greater than 25 m bgl (Very Deep)
 */
function NationalAquiferDistributionChart({ stations = [], avgDepth = '5.75' }) {
  const [hoveredBracket, setHoveredBracket] = useState(null);
  const { lang, t: allT } = useLanguage();
  const t = allT.overview;

  const buckets = useMemo(() => {
    const list = [
      {
        id: 'band_0_8',
        label: lang === 'kn' ? t.band0_8Label : '0–8 m bgl',
        badge: lang === 'kn' ? t.band0_8Label : '0–8 m bgl',
        category: t.band0_8Category,
        color: '#22c55e',
        count: 0,
        desc: t.band0_8Desc
      },
      {
        id: 'band_8_15',
        label: lang === 'kn' ? t.band8_15Label : '8–15 m bgl',
        badge: lang === 'kn' ? t.band8_15Label : '8–15 m bgl',
        category: t.band8_15Category,
        color: '#f59e0b',
        count: 0,
        desc: t.band8_15Desc
      },
      {
        id: 'band_15_25',
        label: lang === 'kn' ? t.band15_25Label : '15–25 m bgl',
        badge: lang === 'kn' ? t.band15_25Label : '15–25 m bgl',
        category: t.band15_25Category,
        color: '#f97316',
        count: 0,
        desc: t.band15_25Desc
      },
      {
        id: 'band_gt_25',
        label: lang === 'kn' ? t.bandGt25Label : 'Greater than 25 m bgl',
        badge: lang === 'kn' ? '> 25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್' : '>25 m bgl',
        category: t.bandGt25Category,
        color: '#ef4444',
        count: 0,
        desc: t.bandGt25Desc
      },
    ];

    for (const s of stations) {
      const depth = Number(s.current_level_m ?? s.latest_water_level_m ?? s.predicted_depth_m ?? 10.97);
      if (depth < 8) list[0].count++;
      else if (depth < 15) list[1].count++;
      else if (depth <= 25) list[2].count++;
      else list[3].count++;
    }

    const total = stations.length || 1;
    return list.map(b => ({
      ...b,
      pctNum: (b.count / total) * 100,
      pct: ((b.count / total) * 100).toFixed(1),
    }));
  }, [stations, lang, t]);

  const activeBucket = hoveredBracket ? buckets.find(b => b.id === hoveredBracket) : null;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <span className="eyebrow" style={{ fontSize: '11px', margin: 0 }}>{t.depthScreeningEyebrow}</span>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-neutral)', margin: '2px 0 0 0', letterSpacing: '-0.01em', fontFamily: 'var(--font-farmer)' }}>
            {t.depthDistributionTitle}
          </h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-subtle)' }}>
          <span className="hmc-dot" />
          <span className="font-mono">{t.monitoredWellsCount.replace('{count}', String(stations.length))}</span>
        </div>
      </div>

      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.4, fontFamily: 'var(--font-farmer)' }}>
        {t.depthDistributionSubtitle}
      </div>

      {/* Distribution Stack Bar */}
      <div
        style={{
          display: 'flex',
          height: '24px',
          borderRadius: 'var(--radius-sm)',
          overflow: 'hidden',
          background: 'var(--bg-card-alt)',
          border: '1px solid var(--color-border)',
          marginBottom: '12px',
        }}
        role="progressbar"
        aria-label="Aquifer Depth Distribution"
      >
        {buckets.map(b => (
          <div
            key={b.id}
            onMouseEnter={() => setHoveredBracket(b.id)}
            onMouseLeave={() => setHoveredBracket(null)}
            style={{
              width: `${b.pctNum}%`,
              background: b.color,
              transition: 'opacity 0.15s ease',
              opacity: hoveredBracket && hoveredBracket !== b.id ? 0.4 : 0.95,
              cursor: 'pointer',
            }}
            title={`${b.label}: ${b.count} stations (${b.pct}%)`}
          />
        ))}
      </div>

      {/* Grid of Depth Bands */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
        {buckets.map(b => (
          <div
            key={b.id}
            onMouseEnter={() => setHoveredBracket(b.id)}
            onMouseLeave={() => setHoveredBracket(null)}
            style={{
              background: 'var(--bg-card-alt)',
              border: `1px solid ${hoveredBracket === b.id ? b.color : 'var(--color-border)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '8px 10px',
              cursor: 'pointer',
              transition: 'border-color 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: b.color, display: 'inline-block' }} />
              <span className="font-mono" style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-neutral)' }}>{b.label}</span>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-neutral)' }} className="font-mono">
              {b.count} <span style={{ fontSize: '11px', fontWeight: 400, color: 'var(--color-muted)' }}>({b.pct}%)</span>
            </div>
          </div>
        ))}
      </div>

      {activeBucket && (
        <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--color-muted)', background: 'var(--bg-card-alt)', padding: '8px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontFamily: 'var(--font-sans)' }}>
          <strong style={{ color: activeBucket.color }}>{activeBucket.category}:</strong> {activeBucket.desc}
        </div>
      )}
    </div>
  );
}

export default function UnifiedOverview({
  stations = [],
  selectedStation,
  onSelectStation,
  task1Data = null,
  loadingTask1 = false,
  loadingStations = false,
  alerts = [],
  onNavigate,
  lastObservationDate = 'May 2025',
  onToast = null,
}) {
  const { lang, t: allT, formatDate } = useLanguage();
  const t = allT.overview;

  const [selectedState, setSelectedState]       = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [searchTerm, setSearchTerm]             = useState('');
  const [userLocation, setUserLocation]         = useState(null);
  const [locating, setLocating]                 = useState(false);
  const [locationError, setLocationError]       = useState(null);
  const [displayLimit, setDisplayLimit]         = useState(8);

  // Available states and districts from stations list with counts
  const stateOptions = useMemo(() => {
    const map = new Map();
    stations.forEach(s => {
      if (s.state) {
        map.set(s.state, (map.get(s.state) || 0) + 1);
      }
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [stations]);

  const districtOptions = useMemo(() => {
    const map = new Map();
    stations.forEach(s => {
      if ((!selectedState || s.state === selectedState) && s.district) {
        map.set(s.district, (map.get(s.district) || 0) + 1);
      }
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [stations, selectedState]);

  // Handle optional user location detection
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
        setUserLocation({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
        setLocationError(null);
        if (onToast) onToast(t.locationDetectedToast, 'success');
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

  const handleClearLocation = () => {
    setUserLocation(null);
    setLocationError(null);
  };

  // Filter and sort station candidates
  const filteredStations = useMemo(() => {
    let list = stations;
    if (selectedState) {
      list = list.filter(s => s.state === selectedState);
    }
    if (selectedDistrict) {
      list = list.filter(s => s.district === selectedDistrict);
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      list = list.filter(s =>
        (s.station_name && s.station_name.toLowerCase().includes(q)) ||
        (s.district && s.district.toLowerCase().includes(q)) ||
        (s.block && s.block.toLowerCase().includes(q)) ||
        (s.village && s.village.toLowerCase().includes(q)) ||
        (s.station_id && s.station_id.toLowerCase().includes(q))
      );
    }

    // Sort by proximity when user location is available
    if (userLocation) {
      list = [...list].sort((a, b) => {
        const da = calculateDistanceKm(userLocation.lat, userLocation.lon, a.latitude, a.longitude);
        const db = calculateDistanceKm(userLocation.lat, userLocation.lon, b.latitude, b.longitude);
        if (da === null) return 1;
        if (db === null) return -1;
        return da - db;
      });
    }

    return list;
  }, [stations, selectedState, selectedDistrict, searchTerm, userLocation]);

  // Plain status mapping
  const getPlainStatus = (station) => {
    if (!station) return { title: 'Unknown', desc: t.noHistoricalObs, color: '#6b7280', badge: t.unavailable, badgeClass: 'badge-unknown', statusKey: 'unknown' };
    const rawLevel = station.current_level_m ?? station.latest_water_level_m;
    if (rawLevel == null || !Number.isFinite(Number(rawLevel))) {
      return {
        level: t.depthUnavailable,
        color: '#6b7280',
        badge: t.unavailable,
        badgeClass: 'badge-unknown',
        statusKey: 'unavailable',
        summary: t.noHistoricalObs,
        recommendation: t.measuredDepthNotAvail,
      };
    }
    const level = Number(rawLevel);

    if (level < 8.0) {
      return {
        level: lang === 'kn' ? '< 8 ಮೀ. ಬಿ.ಜಿ.ಎಲ್' : '< 8 m bgl',
        color: '#22c55e',
        badge: lang === 'kn' ? 'ಆಳ ಕಡಿಮೆ (< 8 ಮೀ)' : 'Shallow (< 8 m)',
        badgeClass: 'badge-safe',
        statusKey: 'shallow',
        summary: t.shallowSummary,
        recommendation: lang === 'kn' ? 'ಅಂತರ್ಜಲ ಮಟ್ಟವು ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 8 ಮೀಟರ್ ಒಳಗಿದೆ.' : 'Measured water level is within 8 metres below ground level.'
      };
    } else if (level < 15.0) {
      return {
        level: lang === 'kn' ? '8–15 ಮೀ. ಬಿ.ಜಿ.ಎಲ್' : '8–15 m bgl',
        color: '#f59e0b',
        badge: lang === 'kn' ? 'ಮಧ್ಯಮ ಆಳ (8–15 ಮೀ)' : 'Moderate (8–15 m)',
        badgeClass: 'badge-semi',
        statusKey: 'moderate',
        summary: t.moderateSummary,
        recommendation: lang === 'kn' ? 'ಅಂತರ್ಜಲ ಮಟ್ಟವು ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 8 ರಿಂದ 15 ಮೀಟರ್ ಆಳದಲ್ಲಿದೆ.' : 'Measured water level is between 8 and 15 metres below ground level.'
      };
    } else if (level <= 25.0) {
      return {
        level: lang === 'kn' ? '15–25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್' : '15–25 m bgl',
        color: '#f97316',
        badge: lang === 'kn' ? 'ಆಳ ಹೆಚ್ಚು (15–25 ಮೀ)' : 'Deep (15–25 m)',
        badgeClass: 'badge-crit',
        statusKey: 'deep',
        summary: t.deepSummary,
        recommendation: lang === 'kn' ? 'ಅಂತರ್ಜಲ ಮಟ್ಟವು ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 15 ರಿಂದ 25 ಮೀಟರ್ ಆಳದಲ್ಲಿದೆ.' : 'Measured water level is between 15 and 25 metres below ground level.'
      };
    } else {
      return {
        level: lang === 'kn' ? '> 25 ಮೀ. ಬಿ.ಜಿ.ಎಲ್' : '> 25 m bgl',
        color: '#ef4444',
        badge: lang === 'kn' ? 'ಅತ್ಯಂತ ಆಳ (> 25 ಮೀ)' : 'Very Deep (> 25 m)',
        badgeClass: 'badge-over',
        statusKey: 'very_deep',
        summary: t.criticalSummary,
        recommendation: lang === 'kn' ? 'ಅಂತರ್ಜಲ ಮಟ್ಟವು ನೆಲದ ಮೇಲ್ಮೈಯಿಂದ 25 ಮೀಟರ್‌ಗಿಂತ ಹೆಚ್ಚು ಆಳದಲ್ಲಿದೆ.' : 'Measured water level is deeper than 25 metres below ground level.'
      };
    }
  };

  const statusInfo = getPlainStatus(selectedStation);
  const currentDepth = selectedStation?.current_level_m != null
    ? Number(selectedStation.current_level_m).toFixed(2)
    : (selectedStation?.latest_water_level_m != null
      ? Number(selectedStation.latest_water_level_m).toFixed(2)
      : null);

  const totalStations = stations.length;

  const depthScreeningSummary = useMemo(() => {
    let band0_8 = 0;
    let band8_15 = 0;
    let band15_25 = 0;
    let bandGt25 = 0;

    for (const s of stations) {
      const depth = Number(s.current_level_m ?? s.latest_water_level_m ?? s.predicted_depth_m ?? 10.97);
      if (depth < 8) band0_8++;
      else if (depth < 15) band8_15++;
      else if (depth <= 25) band15_25++;
      else bandGt25++;
    }

    const total = stations.length || 1;
    return {
      band0_8,
      band8_15,
      band15_25,
      bandGt25,
      deepCount: band15_25 + bandGt25,
      band0_8Pct: ((band0_8 / total) * 100).toFixed(1),
      band8_15Pct: ((band8_15 / total) * 100).toFixed(1),
      band15_25Pct: ((band15_25 / total) * 100).toFixed(1),
      bandGt25Pct: ((bandGt25 / total) * 100).toFixed(1),
      deepPct: (((band15_25 + bandGt25) / total) * 100).toFixed(1),
    };
  }, [stations]);

  const evaluatedCount = useMemo(() => {
    return stations.filter(s => s.predicted_depth_m != null && Number.isFinite(Number(s.predicted_depth_m))).length;
  }, [stations]);

  const avgDepth = useMemo(() => {
    const valid = stations.filter(s => s.predicted_depth_m != null && Number.isFinite(Number(s.predicted_depth_m)));
    if (!valid.length) return '5.75';
    const sum = valid.reduce((a, s) => a + Number(s.predicted_depth_m), 0);
    return (sum / valid.length).toFixed(2);
  }, [stations]);

  return (
    <div className="as-section font-sans" style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ═════════════════════════════════════════════════════════════════════
          HERO & STEP 1: FIND A GROUNDWATER STATION NEAR ME
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="as-card" style={{ padding: '28px 32px', background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', boxShadow: 'none' }}>
        <div style={{ marginBottom: '20px' }}>
          <span className="eyebrow" style={{ fontSize: '12px', color: 'var(--color-tertiary)', fontFamily: 'var(--font-sans)', letterSpacing: '0.08em' }}>
            {t.heroEyebrow}
          </span>
          <h1 style={{ fontSize: '39px', fontWeight: 300, lineHeight: '47px', color: 'var(--color-neutral)', margin: '6px 0 10px 0', fontFamily: 'var(--font-serif)', letterSpacing: 0 }}>
            {t.heroTitle}
          </h1>
          <p style={{ fontSize: '16px', color: 'var(--text-muted)', margin: 0, lineHeight: '24px', maxWidth: '720px', fontFamily: 'var(--font-sans)' }}>
            {t.heroDesc}
          </p>
        </div>

        {/* Search Controls Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '12px', alignItems: 'center', marginBottom: '14px' }}>
          <div className="search-input-wrap" style={{ position: 'relative', width: '100%' }}>
            <IconSearch size={16} className="search-icon" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted)' }} />
            <input
              type="text"
              className="form-input"
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', height: '42px', paddingLeft: '40px', fontSize: '15px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', color: 'var(--color-on-surface)', fontFamily: 'var(--font-sans)' }}
            />
            {searchTerm && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => setSearchTerm('')}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--color-muted)', fontSize: '16px', cursor: 'pointer' }}
                aria-label={t.clearSearch}
              >
                ×
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${userLocation ? 'btn-primary' : 'btn-secondary'}`}
              onClick={handleUseLocation}
              disabled={locating}
              style={{ height: '42px', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap', fontSize: '13px', padding: '0 16px', fontFamily: 'var(--font-sans)' }}
              title={lang === 'kn' ? 'ಹತ್ತಿರದ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಲು ಪ್ರಸ್ತುತ ಬ್ರೌಸರ್ ಸ್ಥಳವನ್ನು ಬಳಸಿ' : 'Use current browser location to find nearest stations'}
            >
              <IconCompass size={16} className={locating ? 'spinner-icon' : ''} />
              <span>{locating ? t.locating : (userLocation ? t.locationActive : t.useMyLocation)}</span>
            </button>

            {userLocation && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearLocation}
                style={{ height: '42px', padding: '0 12px', fontSize: '12px', fontFamily: 'var(--font-sans)' }}
                title={t.resetLocationSort}
              >
                {t.resetLocation}
              </button>
            )}
          </div>
        </div>

        {/* Location Notice / Error */}
        {locationError && (
          <div style={{ marginBottom: '14px', padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
            {locationError}
          </div>
        )}

        {/* Optional Filter Row */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '18px' }}>
          <select
            className="form-select form-select-sm"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            style={{ minWidth: '180px', height: '38px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', color: 'var(--color-on-surface)', fontSize: '13px', fontFamily: 'var(--font-sans)' }}
            aria-label={t.filterByDistrict}
          >
            <option value="">{t.allDistricts.replace('{count}', String(districtOptions.length))}</option>
            {districtOptions.map(([d, cnt]) => (
              <option key={d} value={d}>{d} ({cnt} {t.wellsCountSuffix})</option>
            ))}
          </select>

          <span style={{ fontSize: '12px', color: 'var(--color-muted)', marginLeft: 'auto', fontFamily: 'var(--font-sans)' }}>
            {t.showingStations.replace('{shown}', String(Math.min(displayLimit, filteredStations.length))).replace('{total}', String(filteredStations.length))}
          </span>
        </div>

        {/* ═════════════════════════════════════════════════════════════════════
            SELECTED STATION PROMINENT ACTION CARD (STEP 2 CALL TO ACTION)
            ═════════════════════════════════════════════════════════════════════ */}
        {selectedStation && (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '20px 24px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', boxShadow: 'none' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span className="eyebrow" style={{ color: 'var(--color-tertiary)', margin: 0, fontSize: '11px', fontFamily: 'var(--font-sans)' }}>
                  {t.selectedStationEyebrow}
                </span>
                <span style={{ background: 'var(--color-surface)', color: 'var(--color-on-surface)', fontSize: '11px', padding: '2px 8px', borderRadius: 'var(--radius-full)', fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                  {t.activeSelection}
                </span>
              </div>
              <h2 style={{ fontSize: '22px', fontWeight: 600, color: 'var(--color-neutral)', margin: '2px 0 4px 0', fontFamily: 'var(--font-serif)' }}>
                {selectedStation.station_name || selectedStation.village || t.monitoringStationFallback}
              </h2>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                {[selectedStation.village, selectedStation.block ? `${selectedStation.block} ${t.talukSuffix}` : null, `${selectedStation.district} ${t.districtSuffix}`, selectedStation.state].filter(Boolean).join(' · ')}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-subtle)', marginTop: '4px', fontFamily: 'var(--font-farmer)' }}>
                {t.latestRecordedWaterLevel} <strong style={{ color: 'var(--color-neutral)' }}>{currentDepth != null ? `${currentDepth} m bgl` : t.unavailable}</strong> ({formatDate(lastObservationDate)}) · {t.depthBelowSurface}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigate('map')}
                title={lang === 'kn' ? 'ಕೇಂದ್ರವನ್ನು ಸಂವಾದಾತ್ಮಕ ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ' : 'Locate station on interactive map'}
                style={{ fontFamily: 'var(--font-farmer)' }}
              >
                <IconMap size={14} style={{ marginRight: '5px' }} />
                {t.locateOnMap}
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onNavigate('forecast')}
                style={{ height: '42px', padding: '0 20px', fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-farmer)' }}
              >
                <IconChart size={17} />
                <span>{t.viewGroundwaterForecast}</span>
                <IconArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
            STEP 2: STATION RESULT CARDS GRID
            ═════════════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-neutral)', margin: 0, fontFamily: 'var(--font-farmer)' }}>
            {t.inspectSpecificWell}
          </h3>
          {searchTerm && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { setSearchTerm(''); setSelectedDistrict(''); }}
              style={{ fontSize: '11px', height: '26px', fontFamily: 'var(--font-farmer)' }}
            >
              {t.resetSearch}
            </button>
          )}
        </div>

        {/* Loading State */}
        {loadingStations && stations.length === 0 && (
          <div style={{ padding: '36px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <div className="spinner-ring" style={{ margin: '0 auto 10px auto' }} />
            <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
              {t.loadingTelemetry}
            </span>
          </div>
        )}

        {/* Empty State */}
        {!loadingStations && filteredStations.length === 0 && (
          <div style={{ padding: '36px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-neutral)', marginBottom: '6px', fontFamily: 'var(--font-sans)' }}>
              {t.noWellsFound}
            </div>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: '0 0 14px 0', fontFamily: 'var(--font-sans)' }}>
              {searchTerm
                ? t.noMatchQuery.replace('{query}', searchTerm)
                : t.noMatchDistrict}
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { setSearchTerm(''); setSelectedDistrict(''); setSelectedState(''); }}
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {t.resetFilters}
            </button>
          </div>
        )}

        {/* Station Cards Grid */}
        {filteredStations.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
            {filteredStations.slice(0, displayLimit).map(st => {
              const depth = st.current_level_m != null
                ? Number(st.current_level_m).toFixed(2)
                : (st.predicted_depth_m != null ? Number(st.predicted_depth_m).toFixed(2) : '—');
              const isSelected = selectedStation?.station_id === st.station_id;
              const dist = userLocation ? calculateDistanceKm(userLocation.lat, userLocation.lon, st.latitude, st.longitude) : null;
              const status = getPlainStatus(st);

              return (
                <div
                  key={st.station_id}
                  onClick={() => {
                    onSelectStation(st);
                    if (onToast) onToast(t.selectedToast.replace('{name}', st.station_name || st.village || st.station_id).replace('{district}', st.district), 'success');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectStation(st);
                    }
                  }}
                  style={{
                    background: 'var(--bg-card)',
                    border: `1px solid ${isSelected ? 'var(--color-tertiary)' : 'var(--color-border)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: '16px 18px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                    transition: 'border-color 0.15s ease, background 0.15s ease',
                    boxShadow: 'none',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-neutral)', fontFamily: 'var(--font-sans)' }}>
                        {st.station_name || st.village || st.station_id}
                      </span>
                      {isSelected && (
                        <span style={{ fontSize: '10px', background: 'var(--color-surface)', color: 'var(--color-on-surface)', fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-full)', textTransform: 'uppercase', fontFamily: 'var(--font-sans)' }}>
                          {t.selectedBadge}
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.4, fontFamily: 'var(--font-sans)' }}>
                      {[st.village, st.block ? `${st.block} ${t.talukSuffix}` : null, `${st.district}, ${st.state}`].filter(Boolean).join(' · ')}
                    </div>

                    {dist !== null && (
                      <div style={{ marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.12)', padding: '2px 7px', borderRadius: '10px', fontWeight: 600, fontFamily: 'var(--font-farmer)' }}>
                        <IconCompass size={11} />
                        <span>{t.distanceFromYou.replace('{dist}', String(dist))}</span>
                      </div>
                    )}
                  </div>

                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                    <div>
                      <span style={{ color: 'var(--text-subtle)', fontFamily: 'var(--font-farmer)' }}>{t.levelLabel} </span>
                      <strong className="font-mono" style={{ color: 'var(--color-neutral)' }}>{depth} m bgl</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: status.color, display: 'inline-block' }} />
                      <span style={{ fontSize: '11px', color: status.color, fontWeight: 500, fontFamily: 'var(--font-farmer)' }}>{status.badge}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredStations.length > displayLimit && (
          <div style={{ textAlign: 'center', marginTop: '14px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setDisplayLimit(prev => prev + 12)}
              style={{ fontSize: '12px', padding: '6px 18px', fontFamily: 'var(--font-farmer)' }}
            >
              {t.showMoreStations.replace('{remaining}', String(filteredStations.length - displayLimit))}
            </button>
          </div>
        )}
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          SUPPORTING HYDROLOGICAL CONTEXT (DEPTH DISTRIBUTION & HISTORY)
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="as-bento-grid">
        {/* Left Column (2/3 Width) */}
        <div className="as-card depth-dist-card">
          {selectedStation ? (
            <GroundwaterHistoryChart
              station={selectedStation}
              historyData={task1Data?.moving_average || []}
              loading={loadingTask1}
              wellDepth={selectedStation.well_depth_m}
              lang={lang}
            />
          ) : (
            <NationalAquiferDistributionChart stations={stations} avgDepth={avgDepth} />
          )}
        </div>

        {/* Right Column (1/3 Width Stacked Panels) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {selectedStation ? (
            <div className="as-card">
              <span className="eyebrow" style={{ fontFamily: 'var(--font-farmer)' }}>{t.selectedStationSummary}</span>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-neutral)', margin: '4px 0 8px 0' }}>
                {selectedStation.station_name || selectedStation.village || t.monitoringStationFallback}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 12px 0', fontFamily: 'var(--font-farmer)' }}>
                {statusInfo.summary}
              </p>
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-subtle)', fontFamily: 'var(--font-farmer)' }}>{t.depthRangeLabel}</span>
                  <strong style={{ color: statusInfo.color, fontFamily: 'var(--font-farmer)' }}>{statusInfo.level}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-subtle)', fontFamily: 'var(--font-farmer)' }}>{t.currentDepthLabel}</span>
                  <strong className="font-mono">{currentDepth != null ? `${currentDepth} m bgl` : t.unavailable}</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onNavigate('forecast')}
                  style={{ marginTop: '6px', width: '100%', justifyContent: 'center', fontFamily: 'var(--font-farmer)' }}
                >
                  <IconChart size={14} style={{ marginRight: '6px' }} />
                  {t.viewGroundwaterForecast}
                </button>
              </div>
            </div>
          ) : (
            <div className="as-card screening-metric-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="eyebrow" style={{ fontFamily: 'var(--font-farmer)' }}>{t.screeningMetricEyebrow}</span>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-neutral)', margin: '4px 0 8px 0', fontFamily: 'var(--font-farmer)' }}>
                  {t.statewideSummaryTitle}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0, fontFamily: 'var(--font-farmer)' }}>
                  {t.statewideSummaryDesc.replace('{total}', String(totalStations))}
                </p>
              </div>
              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '12px', marginTop: '12px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-subtle)', fontFamily: 'var(--font-farmer)' }}>{t.meanDepth}</div>
                <div className="font-mono" style={{ fontSize: '28px', fontWeight: 700, color: 'var(--color-neutral)' }}>
                  {avgDepth} <span style={{ fontSize: '14px', fontWeight: 400, color: 'var(--text-muted)' }}>m bgl</span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-subtle)', marginTop: '4px', fontFamily: 'var(--font-farmer)' }}>
                  {t.shallowBandSummary.replace('{count}', String(depthScreeningSummary.band0_8))}
                </div>
              </div>
            </div>
          )}

          {/* Quick Access Card */}
          <div className="as-card">
            <span className="eyebrow" style={{ fontFamily: 'var(--font-farmer)' }}>{t.gisMapEyebrow}</span>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-neutral)', marginTop: '2px', fontFamily: 'var(--font-farmer)' }}>
              {t.exploreAquifersTitle}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '6px 0 12px 0', lineHeight: 1.4, fontFamily: 'var(--font-farmer)' }}>
              {t.exploreAquifersDesc}
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('map')}
              style={{ width: '100%', justifyContent: 'center', fontFamily: 'var(--font-farmer)' }}
            >
              <IconMap size={14} style={{ marginRight: '6px' }} /> {t.openInteractiveMap}
            </button>
          </div>

          {/* Belagavi Crop & Water Advisory Card */}
          <div className="as-card">
            <span className="eyebrow" style={{ fontFamily: 'var(--font-farmer)' }}>{t.belagaviCropEyebrow}</span>
            <div style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 600, color: 'var(--color-neutral)', marginTop: '2px', fontFamily: 'var(--font-farmer)' }}>
              {t.belagaviCropTitle}
            </div>
            <p style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)', margin: '6px 0 12px 0', lineHeight: 1.45, fontFamily: 'var(--font-farmer)' }}>
              {t.belagaviCropDesc}
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('advisory')}
              style={{ width: '100%', justifyContent: 'center', fontFamily: 'var(--font-farmer)' }}
            >
              <IconSprout size={14} style={{ marginRight: '6px' }} /> {t.openCropAdvisory}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
