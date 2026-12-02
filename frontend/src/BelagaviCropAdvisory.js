import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  IconDroplet,
  IconSprout,
  IconAlert,
  IconInfo,
  IconRotateCcw,
} from './icons';
import { useLanguage } from './LanguageContext';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

const DEFAULT_BELAGAVI_TALUKS = [
  { taluk: 'Athani', taluk_kn: 'ಅಥಣಿ' },
  { taluk: 'Bailhongal', taluk_kn: 'ಬೈಲಹೊಂಗಲ' },
  { taluk: 'Belagavi', taluk_kn: 'ಬೆಳಗಾವಿ' },
  { taluk: 'Chikkodi', taluk_kn: 'ಚಿಕ್ಕೋಡಿ' },
  { taluk: 'Gokak', taluk_kn: 'ಗೋಕಾಕ' },
  { taluk: 'Hukkeri', taluk_kn: 'ಹುಕ್ಕೇರಿ' },
  { taluk: 'Kagwad', taluk_kn: 'ಕಾಗವಾಡ' },
  { taluk: 'Khanapur', taluk_kn: 'ಖಾನಾಪುರ' },
  { taluk: 'Kittur', taluk_kn: 'ಕಿತ್ತೂರು' },
  { taluk: 'Mudalagi', taluk_kn: 'ಮೂಡಲಗಿ' },
  { taluk: 'Nippani', taluk_kn: 'ನಿಪ್ಪಾಣಿ' },
  { taluk: 'Raibag', taluk_kn: 'ರಾಯಬಾಗ' },
  { taluk: 'Ramdurg', taluk_kn: 'ರಾಮದುರ್ಗ' },
  { taluk: 'Saundatti', taluk_kn: 'ಸವದತ್ತಿ' },
  { taluk: 'Yaragatti', taluk_kn: 'ಯರಗಟ್ಟಿ' },
];

const DEFAULT_SEASONS = [
  { id: 'kharif', label_en: 'Kharif (Jun–Sep)', label_kn: 'ಮುಂಗಾರು / ಖಾರೀಫ್ (ಜೂನ್–ಸೆಪ್ಟೆಂಬರ್)' },
  { id: 'rabi', label_en: 'Rabi (Oct–Feb)', label_kn: 'ಹಿಂಗಾರು / ರಬಿ (ಅಕ್ಟೋಬರ್–ಫೆಬ್ರವರಿ)' },
  { id: 'summer', label_en: 'Summer (Mar–May)', label_kn: 'ಬೇಸಿಗೆ (ಮಾರ್ಚ್–ಮೇ)' },
];

const DEFAULT_SOILS = [
  { id: 'black', label_en: 'Medium / Deep Black Soil', label_kn: 'ಮಧ್ಯಮ / ಆಳವಾದ ಕಪ್ಪು ಮಣ್ಣು' },
  { id: 'red_loam', label_en: 'Red Sandy / Loamy Soil', label_kn: 'ಕೆಂಪು ಮರಳು / ಗೋಡು ಮಣ್ಣು' },
  { id: 'lateritic', label_en: 'Lateritic Soil (Hilly / Ghat Tract)', label_kn: 'ಲ್ಯಾಟರೈಟ್ / ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು' },
  { id: 'unknown', label_en: 'Unknown / Not Tested', label_kn: 'ತಿಳಿದಿಲ್ಲ / ಪರೀಕ್ಷಿಸಿಲ್ಲ' },
];

const DEFAULT_IRRIGATION = [
  { id: 'rainfed', label_en: 'Rainfed Only', label_kn: 'ಮಳೆಯಾಶ್ರಿತ (ನೀರಾವರಿ ಇಲ್ಲ)' },
  { id: 'borewell', label_en: 'Borewell / Open Well', label_kn: 'ಕೊಳವೆಬಾವಿ / ತೆರೆದ ಬಾವಿ' },
  { id: 'canal', label_en: 'Canal / Surface Irrigation', label_kn: 'ಕಾಲುವೆ / ಮೇಲ್ಮೈ ನೀರಾವರಿ' },
  { id: 'other_unknown', label_en: 'Other / Unknown', label_kn: 'ಇತರೆ / ತಿಳಿದಿಲ್ಲ' },
];

const TALUK_ALIAS_TO_CANONICAL = {
  athni: 'Athani', athani: 'Athani',
  bailhongal: 'Bailhongal', bylahongal: 'Bailhongal',
  belagavi: 'Belagavi', 'belagavi block': 'Belagavi', belgaum: 'Belagavi',
  chikodi: 'Chikkodi', chikkodi: 'Chikkodi',
  gokak: 'Gokak',
  hukeri: 'Hukkeri', hukkeri: 'Hukkeri',
  kagwad: 'Kagwad', kagawad: 'Kagwad',
  khanapur: 'Khanapur',
  kittur: 'Kittur',
  mudalgi: 'Mudalagi', mudalagi: 'Mudalagi',
  nipani: 'Nippani', nippani: 'Nippani',
  raybag: 'Raibag', raibag: 'Raibag',
  ramdurg: 'Ramdurg', ramadurg: 'Ramdurg',
  savadathi: 'Saundatti', saundatti: 'Saundatti', savadatti: 'Saundatti', soundatti: 'Saundatti',
  yaragatti: 'Yaragatti',
};

function getGecBadgeStyle(statusRaw) {
  const s = String(statusRaw || 'unassessed').toLowerCase().replace(/_/g, '-');
  if (s === 'safe') {
    return { bg: 'rgba(34, 197, 94, 0.14)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.45)', key: 'safe', labelEn: 'Safe', labelKn: 'ಸುರಕ್ಷಿತ' };
  }
  if (s === 'semi-critical') {
    return { bg: 'rgba(245, 158, 11, 0.14)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.45)', key: 'semi_critical', labelEn: 'Semi-Critical', labelKn: 'ಅರೆ-ನಿರ್ಣಾಯಕ' };
  }
  if (s === 'critical') {
    return { bg: 'rgba(249, 115, 22, 0.14)', color: '#f97316', border: '1px solid rgba(249, 115, 22, 0.45)', key: 'critical', labelEn: 'Critical', labelKn: 'ನಿರ್ಣಾಯಕ' };
  }
  if (s === 'over-exploited') {
    return { bg: 'rgba(235, 91, 85, 0.15)', color: '#eb5b55', border: '1px solid rgba(235, 91, 85, 0.5)', key: 'over_exploited', labelEn: 'Over-Exploited', labelKn: 'ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ' };
  }
  return { bg: 'rgba(156, 163, 175, 0.14)', color: '#9ca3af', border: '1px solid rgba(156, 163, 175, 0.4)', key: 'unassessed', labelEn: 'Not Assessed', labelKn: 'ಮೌಲ್ಯಮಾಪನ ಮಾಡಿಲ್ಲ' };
}

function getCandidateBadgeStyle(label) {
  if (label === 'Suitable Candidate') {
    return { bg: 'rgba(34, 197, 94, 0.14)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.45)' };
  }
  if (label === 'Conditional') {
    return { bg: 'rgba(245, 158, 11, 0.14)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.45)' };
  }
  return { bg: 'rgba(156, 163, 175, 0.14)', color: '#9ca3af', border: '1px solid rgba(156, 163, 175, 0.4)' };
}

export default function BelagaviCropAdvisory({
  selectedStation = null,
  initialAdvisoryData = null,
  initialMetadata = null,
}) {
  const { lang, t: allT } = useLanguage();
  const t = allT.advisory;

  const initialTaluk = useMemo(() => {
    if (initialAdvisoryData?.taluk) return initialAdvisoryData.taluk;
    if (selectedStation && /belagavi|belgaum/i.test(selectedStation.district || '') && selectedStation.block) {
      const mapped = TALUK_ALIAS_TO_CANONICAL[selectedStation.block.trim().toLowerCase()];
      if (mapped) return mapped;
    }
    return 'Belagavi';
  }, [selectedStation, initialAdvisoryData]);

  const [metadata, setMetadata] = useState(initialMetadata || {
    taluks: DEFAULT_BELAGAVI_TALUKS,
    seasons: DEFAULT_SEASONS,
    soils: DEFAULT_SOILS,
    irrigation_options: DEFAULT_IRRIGATION,
  });

  const [taluk, setTaluk] = useState(initialTaluk);
  const [season, setSeason] = useState(initialAdvisoryData?.inputs?.season || 'kharif');
  const [soilType, setSoilType] = useState(initialAdvisoryData?.inputs?.soil_type || 'black');
  const [irrigation, setIrrigation] = useState(initialAdvisoryData?.inputs?.irrigation || 'rainfed');
  const [year, setYear] = useState(initialAdvisoryData?.rainfall_summary?.target_year || 2025);

  const [advisory, setAdvisory] = useState(initialAdvisoryData);
  const [loading, setLoading] = useState(!initialAdvisoryData);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialMetadata) return;
    let mounted = true;
    fetch(`${API_BASE}/api/belagavi/metadata`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (mounted && data && Array.isArray(data.taluks)) {
          setMetadata(data);
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [initialMetadata]);

  const fetchAdvisory = useCallback(() => {
    if (initialAdvisoryData) return;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      taluk,
      season,
      soil_type: soilType,
      irrigation,
    });
    if (year) params.set('year', String(year));

    fetch(`${API_BASE}/api/belagavi/crop-advisory?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        setAdvisory(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || t.unavailableError);
        setLoading(false);
      });
  }, [taluk, season, soilType, irrigation, year, initialAdvisoryData, t.unavailableError]);

  useEffect(() => {
    fetchAdvisory();
  }, [fetchAdvisory]);

  const zone = advisory?.agro_climatic_zone || null;
  const rf = advisory?.rainfall_summary || null;
  const rfSeasonal = rf?.seasonal_summary || null;
  const rfAnnual = rf?.annual_summary || null;
  const gw = advisory?.groundwater_context || null;
  const gecBadge = getGecBadgeStyle(gw?.official_gec_status);
  const candidates = advisory?.candidates || [];
  const monthlyTotals = rf?.monthly_totals || [];
  const maxMonthlyMm = Math.max(10, ...monthlyTotals.map((m) => Number(m.total_mm || 0)));

  return (
    <div
      className="as-section font-sans"
      style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}
    >
      {/* ═════════════════════════════════════════════════════════════════════
          1. HERO HEADER & FARMER INPUT SELECTORS
          ═════════════════════════════════════════════════════════════════════ */}
      <div
        className="as-card"
        style={{
          padding: '28px 32px',
          background: 'var(--bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <div>
            <span
              className="eyebrow"
              style={{
                fontSize: 'var(--type-eyebrow-size)',
                fontWeight: 'var(--type-eyebrow-weight)',
                color: 'var(--color-tertiary)',
                letterSpacing: 'var(--type-eyebrow-spacing)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {t.eyebrow}
            </span>
            <h1
              style={{
                fontSize: 'var(--type-hero-title-size)',
                fontWeight: 'var(--type-hero-title-weight)',
                lineHeight: 'var(--type-hero-title-lh)',
                color: 'var(--color-neutral)',
                margin: '6px 0 10px 0',
                fontFamily: 'var(--font-serif)',
                letterSpacing: 0,
              }}
            >
              {t.pageTitle}
            </h1>
            <p
              style={{
                fontSize: 'var(--type-hero-desc-size)',
                lineHeight: 'var(--type-hero-desc-lh)',
                color: 'var(--text-muted)',
                margin: 0,
                maxWidth: '780px',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {t.pageSubtitle}
            </p>
          </div>

          <span
            style={{
              background: 'var(--bg-card-alt)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-neutral)',
              fontSize: 'var(--type-caption-size)',
              fontWeight: 500,
              padding: '6px 12px',
              borderRadius: 'var(--radius-full)',
              fontFamily: 'var(--font-sans)',
            }}
          >
            {t.scopeBadge}
          </span>
        </div>

        {/* Farmer Inputs Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          {/* 1. Taluk */}
          <div>
            <label
              htmlFor="advisory-taluk-select"
              style={{
                display: 'block',
                fontSize: 'var(--type-caption-size)',
                fontWeight: 500,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t.talukLabel}
            </label>
            <select
              id="advisory-taluk-select"
              className="form-select form-select-sm"
              value={taluk}
              onChange={(e) => setTaluk(e.target.value)}
              style={{
                width: '100%',
                height: '40px',
                background: 'var(--color-surface)',
                color: 'var(--color-on-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--type-select-size)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {(metadata.taluks || DEFAULT_BELAGAVI_TALUKS).map((item) => (
                <option key={item.taluk} value={item.taluk}>
                  {lang === 'kn' ? `${item.taluk_kn} (${item.taluk})` : item.taluk}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Growing Season */}
          <div>
            <label
              htmlFor="advisory-season-select"
              style={{
                display: 'block',
                fontSize: 'var(--type-caption-size)',
                fontWeight: 500,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t.seasonLabel}
            </label>
            <select
              id="advisory-season-select"
              className="form-select form-select-sm"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              style={{
                width: '100%',
                height: '40px',
                background: 'var(--color-surface)',
                color: 'var(--color-on-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--type-select-size)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {(metadata.seasons || DEFAULT_SEASONS).map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'kn' ? s.label_kn : s.label_en}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Soil Type */}
          <div>
            <label
              htmlFor="advisory-soil-select"
              style={{
                display: 'block',
                fontSize: 'var(--type-caption-size)',
                fontWeight: 500,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t.soilLabel}
            </label>
            <select
              id="advisory-soil-select"
              className="form-select form-select-sm"
              value={soilType}
              onChange={(e) => setSoilType(e.target.value)}
              style={{
                width: '100%',
                height: '40px',
                background: 'var(--color-surface)',
                color: 'var(--color-on-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--type-select-size)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {(metadata.soils || DEFAULT_SOILS).map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'kn' ? s.label_kn : s.label_en}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Irrigation Availability */}
          <div>
            <label
              htmlFor="advisory-irrigation-select"
              style={{
                display: 'block',
                fontSize: 'var(--type-caption-size)',
                fontWeight: 500,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t.irrigationLabel}
            </label>
            <select
              id="advisory-irrigation-select"
              className="form-select form-select-sm"
              value={irrigation}
              onChange={(e) => setIrrigation(e.target.value)}
              style={{
                width: '100%',
                height: '40px',
                background: 'var(--color-surface)',
                color: 'var(--color-on-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--type-select-size)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {(metadata.irrigation_options || DEFAULT_IRRIGATION).map((ir) => (
                <option key={ir.id} value={ir.id}>
                  {lang === 'kn' ? ir.label_kn : ir.label_en}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Rainfall Year */}
          <div>
            <label
              htmlFor="advisory-year-select"
              style={{
                display: 'block',
                fontSize: 'var(--type-caption-size)',
                fontWeight: 500,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              {t.yearLabel}
            </label>
            <select
              id="advisory-year-select"
              className="form-select form-select-sm"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              style={{
                width: '100%',
                height: '40px',
                background: 'var(--color-surface)',
                color: 'var(--color-on-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--type-select-size)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {(rf?.available_years || [2025, 2024, 2023, 2022, 2021]).slice().sort((a, b) => b - a).map((yr) => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Agro-Climatic Zone Info Strip */}
        {zone && (
          <div
            style={{
              marginTop: '18px',
              paddingTop: '16px',
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div>
              <span style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)', marginRight: '8px' }}>
                {t.agroZoneLabel}:
              </span>
              <strong style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 600, color: 'var(--color-neutral)', fontFamily: 'var(--font-serif)' }}>
                {lang === 'kn' ? zone.name_kn : `${zone.name_en} (${zone.zone_code})`}
              </strong>
              <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-muted)', marginTop: '4px' }}>
                {lang === 'kn' ? zone.rainfall_regime_kn : zone.rainfall_regime_en}
              </div>
            </div>
            {advisory?.taluk_classification_basis && (
              <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-subtle)' }}>
                {t.classificationBasis} {advisory.taluk_classification_basis}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div
          className="as-card"
          style={{
            padding: '32px',
            textAlign: 'center',
            background: 'var(--bg-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <div className="spinner-ring" style={{ margin: '0 auto 12px auto' }} />
          <span style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)' }}>
            {t.loadingText}
          </span>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div
          className="as-card"
          style={{
            padding: '18px 22px',
            background: 'var(--bg-card)',
            border: '1px solid var(--color-error)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--color-error)', fontSize: 'var(--type-body-size)' }}>
            <IconAlert size={18} />
            <span>{t.unavailableError}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchAdvisory}>
            <IconRotateCcw size={13} style={{ marginRight: '5px' }} /> {t.retry}
          </button>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════
          2. RAINFALL SUMMARY + LOCAL GROUNDWATER CONTEXT (2-COLUMN BENTO)
          ═════════════════════════════════════════════════════════════════════ */}
      {advisory && !loading && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            {/* Left Card: Observed Taluk Rainfall Summary */}
            <div
              className="as-card"
              style={{
                padding: '22px 24px',
                background: 'var(--bg-card)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <IconDroplet size={18} style={{ color: '#38bdf8' }} />
                  <h2 style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 600, color: 'var(--color-neutral)', margin: 0, fontFamily: 'var(--font-serif)' }}>
                    {t.rainfallSectionTitle}
                  </h2>
                </div>
                {rf?.available && (
                  <span className="font-mono" style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>
                    {lang === 'kn' ? rf.season_label_kn : rf.season_label_en} · {rf.target_year}
                  </span>
                )}
              </div>

              {rf?.available ? (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                    <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                      <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>{t.seasonalRainfallLabel}</div>
                      <div className="font-mono" style={{ fontSize: 'var(--type-stat-lg-size)', fontWeight: 700, color: 'var(--color-neutral)', marginTop: '4px' }}>
                        {rfSeasonal?.total_mm != null ? `${rfSeasonal.total_mm} mm` : '—'}
                      </div>
                    </div>

                    <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                      <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>{t.rainyDaysLabel}</div>
                      <div className="font-mono" style={{ fontSize: 'var(--type-stat-lg-size)', fontWeight: 700, color: 'var(--color-neutral)', marginTop: '4px' }}>
                        {rfSeasonal?.rainy_days != null ? `${rfSeasonal.rainy_days}` : '—'}
                      </div>
                    </div>

                    <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                      <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>{t.drySpellLabel}</div>
                      <div className="font-mono" style={{ fontSize: 'var(--type-stat-lg-size)', fontWeight: 700, color: 'var(--color-neutral)', marginTop: '4px' }}>
                        {rfSeasonal?.max_consecutive_dry_spell_days != null ? `${rfSeasonal.max_consecutive_dry_spell_days} ${t.daysUnit}` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Annual & Documented Normal Comparison */}
                  <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--type-sub-size)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{t.annualTotalLabel} ({rf.target_year}):</span>
                      <strong className="font-mono" style={{ color: 'var(--color-neutral)' }}>
                        {rfAnnual?.total_mm != null ? `${rfAnnual.total_mm} mm` : '—'}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{t.documentedNormalLabel}:</span>
                      <strong className="font-mono" style={{ color: 'var(--color-neutral)' }}>
                        {rfAnnual?.documented_annual_normal_mm != null
                          ? `${rfAnnual.documented_annual_normal_mm} mm (${rfAnnual.deviation_vs_documented_normal_pct > 0 ? '+' : ''}${rfAnnual.deviation_vs_documented_normal_pct}%)`
                          : t.notSeparatelyPublished}
                      </strong>
                    </div>
                    {rfAnnual?.observed_multi_year_annual_mean_mm != null && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{t.observed5YrMeanLabel}:</span>
                        <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                          {rfAnnual.observed_multi_year_annual_mean_mm} mm
                        </span>
                      </div>
                    )}
                    {rf.latest_daily && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{t.latestDailyLabel}:</span>
                        <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                          {rf.latest_daily.date}: {rf.latest_daily.rainfall_mm} mm
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Clean 12-Month Bar Strip */}
                  {monthlyTotals.length > 0 && (
                    <div>
                      <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)', marginBottom: '8px' }}>
                        {t.monthlyChartTitle} ({rf.target_year})
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '4px', alignItems: 'end', height: '74px', padding: '6px 8px', background: 'var(--bg-card-alt)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                        {monthlyTotals.map((m) => {
                          const val = m.total_mm != null ? Number(m.total_mm) : 0;
                          const hPct = m.total_mm == null ? 4 : Math.max(6, Math.round((val / maxMonthlyMm) * 48));
                          return (
                            <div
                              key={m.month}
                              title={`${m.month_name}: ${m.total_mm != null ? `${m.total_mm} mm (${m.observed_days}/${m.expected_days} days)` : 'Missing'}`}
                              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}
                            >
                              <div
                                style={{
                                  width: '100%',
                                  maxWidth: '14px',
                                  height: `${hPct}px`,
                                  background: m.total_mm == null ? 'var(--color-border)' : '#38bdf8',
                                  borderRadius: '2px',
                                }}
                              />
                              <span style={{ fontSize: '9px', color: 'var(--text-subtle)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
                                {m.month_name.slice(0, 1)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-subtle)', lineHeight: 1.4 }}>
                    <div>{t.rainfallSourcePrefix} {rf.source}</div>
                    <div style={{ marginTop: '2px' }}>{t.missingPolicyNote}</div>
                  </div>
                </>
              ) : (
                <div style={{ padding: '16px', background: 'var(--bg-card-alt)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', fontSize: 'var(--type-body-size)', color: 'var(--text-muted)' }}>
                  {rf?.reason || t.insufficientFallbackTitle}
                </div>
              )}
            </div>

            {/* Right Card: Local Groundwater Context */}
            <div
              className="as-card"
              style={{
                padding: '22px 24px',
                background: 'var(--bg-card)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 600, color: 'var(--color-neutral)', margin: 0, fontFamily: 'var(--font-serif)' }}>
                  {t.groundwaterSectionTitle}
                </h2>
                <span
                  style={{
                    background: gecBadge.bg,
                    color: gecBadge.color,
                    border: gecBadge.border,
                    fontSize: 'var(--type-caption-size)',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  {lang === 'kn' ? gecBadge.labelKn : gecBadge.labelEn}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                  <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>{t.cgwbStationsLabel}</div>
                  <div className="font-mono" style={{ fontSize: 'var(--type-stat-lg-size)', fontWeight: 700, color: 'var(--color-neutral)', marginTop: '4px' }}>
                    {gw ? gw.station_count : 0}
                  </div>
                </div>

                <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px' }}>
                  <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>{t.meanDepthLabel}</div>
                  <div className="font-mono" style={{ fontSize: 'var(--type-stat-lg-size)', fontWeight: 700, color: 'var(--color-neutral)', marginTop: '4px' }}>
                    {gw?.latest_depth_mean_mbgl != null ? `${gw.latest_depth_mean_mbgl} m` : '—'}
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--bg-card-alt)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: 'var(--type-sub-size)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{t.premonsoonTrendLabel}:</span>
                  <strong style={{ color: 'var(--color-neutral)' }}>
                    {t.trendLabels?.[gw?.premonsoon_trend_direction || 'insufficient_data']}
                  </strong>
                </div>
                <div style={{ color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {lang === 'kn' ? gw?.official_note_kn : gw?.official_note_en}
                </div>
                {gw && gw.station_count === 0 && (
                  <div style={{ color: '#f59e0b', fontSize: 'var(--type-caption-size)' }}>
                    {t.noStationsNote}
                  </div>
                )}
              </div>

              {/* Mandatory Groundwater Safety Notice */}
              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  borderRadius: 'var(--radius-md)',
                  padding: '12px 14px',
                  fontSize: 'var(--type-sub-size)',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.45,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                }}
              >
                <IconInfo size={16} style={{ color: '#f59e0b', marginTop: '2px' }} />
                <span>{lang === 'kn' ? gw?.safety_note_kn : gw?.safety_note_en}</span>
              </div>
            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              3. CROP SUITABILITY SHORTLIST (OR INSUFFICIENT DATA FALLBACK)
              ═════════════════════════════════════════════════════════════════ */}
          <div
            className="as-card"
            style={{
              padding: '24px 28px',
              background: 'var(--bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <IconSprout size={20} style={{ color: '#22c55e' }} />
                <h2 style={{ fontSize: 'var(--type-section-title-size)', fontWeight: 600, color: 'var(--color-neutral)', margin: 0, fontFamily: 'var(--font-serif)' }}>
                  {t.shortlistSectionTitle}
                </h2>
              </div>

              <span
                style={{
                  ...(() => {
                    const st = getCandidateBadgeStyle(advisory.advisory_status);
                    return { background: st.bg, color: st.color, border: st.border };
                  })(),
                  fontSize: 'var(--type-sub-size)',
                  fontWeight: 600,
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                {t.statusLabels?.[advisory.advisory_status] || advisory.advisory_status}
              </span>
            </div>

            {candidates.length === 0 ? (
              <div
                style={{
                  padding: '20px 22px',
                  background: 'var(--bg-card-alt)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <h3 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 700, color: 'var(--color-neutral)', margin: '0 0 8px 0' }}>
                  {t.insufficientFallbackTitle}
                </h3>
                <p style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  {lang === 'kn' ? advisory.reason_kn : advisory.reason_en}
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
                {candidates.map((c) => {
                  const bStyle = getCandidateBadgeStyle(c.label);
                  return (
                    <div
                      key={c.crop_id}
                      style={{
                        background: 'var(--bg-card-alt)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '18px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' }}>
                          <h3 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 700, color: 'var(--color-neutral)', margin: 0 }}>
                            {lang === 'kn' ? c.crop_name_kn : c.crop_name_en}
                          </h3>
                          <span
                            style={{
                              background: bStyle.bg,
                              color: bStyle.color,
                              border: bStyle.border,
                              fontSize: 'var(--type-badge-size)',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: 'var(--radius-full)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {t.statusLabels?.[c.label] || c.label}
                          </span>
                        </div>

                        <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)', marginBottom: '10px' }}>
                          {t.waterDemandLabels?.[c.water_demand_level] || c.water_demand_level}
                        </div>

                        <div style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '10px' }}>
                          <strong style={{ color: 'var(--color-neutral)' }}>{t.whySuitableLabel}: </strong>
                          {lang === 'kn' ? c.why_suitable_kn : c.why_suitable_en}
                        </div>

                        <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '8px' }}>
                          <strong style={{ color: 'var(--color-neutral)' }}>{t.supportingLabel}:</strong>
                          <ul style={{ margin: '4px 0 0 0', paddingLeft: '18px' }}>
                            {(lang === 'kn' ? c.supporting_conditions_kn : c.supporting_conditions_en).map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>

                        <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '8px' }}>
                          <strong style={{ color: 'var(--color-neutral)' }}>{t.irrigationReqLabel}: </strong>
                          {lang === 'kn' ? c.irrigation_requirement_kn : c.irrigation_requirement_en}
                        </div>

                        <div style={{ fontSize: 'var(--type-sub-size)', color: '#fbbf24', lineHeight: 1.45, marginBottom: '8px' }}>
                          <strong>{t.limitationsLabel}:</strong>
                          <ul style={{ margin: '4px 0 0 0', paddingLeft: '18px' }}>
                            {(lang === 'kn' ? c.limitations_kn : c.limitations_en).map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>

                        <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                          <strong style={{ color: 'var(--text-secondary)' }}>{t.unsuitableLabel}: </strong>
                          {lang === 'kn' ? c.unsuitable_conditions_kn : c.unsuitable_conditions_en}
                        </div>
                      </div>

                      <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '8px', fontSize: 'var(--type-caption-size)', color: 'var(--text-subtle)' }}>
                        {t.sourceRefLabel} {c.source_reference}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              4. MANDATORY KVK / RAITA SAMPARKA KENDRA ADVISORY DISCLAIMER
              ═════════════════════════════════════════════════════════════════ */}
          <div
            className="as-card"
            style={{
              padding: '20px 24px',
              background: 'var(--bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'none',
            }}
          >
            <h4 style={{ fontSize: 'var(--type-card-title-size)', fontWeight: 700, color: 'var(--color-neutral)', margin: '0 0 8px 0' }}>
              {t.kvkAdvisoryTitle}
            </h4>
            <p style={{ fontSize: 'var(--type-body-size)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {lang === 'kn' ? advisory.kvk_disclaimer_kn : advisory.kvk_disclaimer_en}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
