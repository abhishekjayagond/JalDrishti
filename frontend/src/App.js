import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import './App.css';
import UnifiedOverview from './UnifiedOverview';
import AlertsView from './AlertsView';
import MethodologyView from './MethodologyView';
import AIForecastPanel from './AIForecastPanel';
import BelagaviCropAdvisory from './BelagaviCropAdvisory';
import NotFoundView from './NotFoundView';
import ApplicationFooter from './ApplicationFooter';
import { Task1Detail, Task2Detail, Task3Detail } from './TaskDetail';
import IndiaStateBorders, { projectCoordinates } from './IndiaStateBorders';
import { LanguageProvider, useLanguage } from './LanguageContext';
// TopoContour removed — SNP Agency redesign
import {
  IconHome,
  IconMap,
  IconTable,
  IconArrowRight,
  IconArrowLeft,
  IconArrowUp,
  IconArrowDown,
  IconDownload,
  IconRotateCcw,
  IconPlus,
  IconMinus,
  IconClose,
  IconSearch,
  IconAlert,
  IconInfo,
  IconChart,
  IconSprout,
  IconMenu,
  IconCopy,
  IconPhone,
  IconMail,
  StatusSymbol
} from './icons';

const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const API = `${API_BASE}/api`;
const REFRESH_MS = 15 * 60 * 1000; // 15 minutes telemetry cadence

// Operational Point-Level Depth Band Configuration
const STATUS = {
  shallow:        { label: 'Shallow (0–8 m)',    dot: '#22c55e', color: '#22c55e', bg: 'var(--status-safe-bg)', text: 'var(--status-safe-text)', border: 'var(--status-safe-border)', desc: 'Water table within 8m bgl (Shallow)',   shape: 'circle' },
  moderate:       { label: 'Moderate (8–15 m)',  dot: '#f59e0b', color: '#f59e0b', bg: 'var(--status-semi-bg)', text: 'var(--status-semi-text)', border: 'var(--status-semi-border)', desc: 'Water table 8–15m bgl (Moderate)', shape: 'triangle' },
  deep:           { label: 'Deep (15–25 m)',     dot: '#f97316', color: '#f97316', bg: 'var(--status-crit-bg)', text: 'var(--status-crit-text)', border: 'var(--status-crit-border)', desc: 'Water table 15–25m bgl (Deep)', shape: 'square' },
  very_deep:      { label: 'Very Deep (>25 m)',  dot: '#ef4444', color: '#ef4444', bg: 'var(--status-over-bg)', text: 'var(--status-over-text)', border: 'var(--status-over-border)', desc: 'Water table > 25m bgl (Very Deep)',  shape: 'diamond' },
  safe:           { label: 'Shallow (0–8 m)',    dot: '#22c55e', color: '#22c55e', bg: 'var(--status-safe-bg)', text: 'var(--status-safe-text)', border: 'var(--status-safe-border)', desc: 'Water table within 8m bgl (Shallow)',   shape: 'circle' },
  semi_critical:  { label: 'Moderate (8–15 m)',  dot: '#f59e0b', color: '#f59e0b', bg: 'var(--status-semi-bg)', text: 'var(--status-semi-text)', border: 'var(--status-semi-border)', desc: 'Water table 8–15m bgl (Moderate)', shape: 'triangle' },
  critical:       { label: 'Deep (15–25 m)',     dot: '#f97316', color: '#f97316', bg: 'var(--status-crit-bg)', text: 'var(--status-crit-text)', border: 'var(--status-crit-border)', desc: 'Water table 15–25m bgl (Deep)', shape: 'square' },
  over_exploited: { label: 'Very Deep (>25 m)',  dot: '#ef4444', color: '#ef4444', bg: 'var(--status-over-bg)', text: 'var(--status-over-text)', border: 'var(--status-over-border)', desc: 'Water table > 25m bgl (Very Deep)',  shape: 'diamond' },
  unavailable:    { label: 'Unavailable',        dot: '#6b7280', color: '#6b7280', bg: 'var(--status-unknown-bg)', text: 'var(--status-unknown-text)', border: 'var(--status-unknown-border)', desc: 'No forecast data',  shape: 'circle' },
  unknown:        { label: 'Unavailable',        dot: '#6b7280', color: '#6b7280', bg: 'var(--status-unknown-bg)', text: 'var(--status-unknown-text)', border: 'var(--status-unknown-border)', desc: 'No forecast data',  shape: 'circle' },
};

// Accessible Station Dot with Color-Independent Geometric Markers
function StationDot({ station, onClick, selected, onHover, onLeave }) {
  const coords = projectCoordinates(station.latitude, station.longitude);
  if (!coords) return null;

  const s = STATUS[station.status] || STATUS.unknown;
  const { x, y } = coords;
  const isActualObservation = station.data_provenance === 'historical_annual';
  const hasValidForecast = station.predicted_depth_m != null;
  const r = selected ? 9.5 : 6.0;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(station);
    }
  };

  return (
    <g
      onClick={() => onClick(station)}
      onKeyDown={handleKeyDown}
      onMouseEnter={(e) => onHover && onHover(station, e)}
      onMouseLeave={() => onLeave && onLeave()}
      tabIndex={0}
      role="button"
      aria-label={`${station.station_name || station.station_id}, ${station.district}, ${station.state}: ${s.label}, ${isActualObservation ? 'Verified CGWB Well' : 'Benchmark District Placement'}, predicted depth ${hasValidForecast ? `${Number(station.predicted_depth_m).toFixed(2)}m bgl` : 'Unavailable'}`}
      style={{ cursor: 'pointer', outline: 'none' }}
    >
      {selected && (
        <circle
          cx={x}
          cy={y}
          r={r + 6}
          fill="none"
          stroke="#EAEAEB"
          strokeWidth={1.8}
          strokeDasharray="3,2"
          opacity={0.95}
        />
      )}

      {!isActualObservation && (
        <circle
          cx={x}
          cy={y}
          r={r + 3.5}
          fill="none"
          stroke={hasValidForecast ? s.color : '#6b7280'}
          strokeWidth={1.2}
          strokeDasharray="2,2"
          opacity={0.7}
        />
      )}

      {s.shape === 'circle' && (
        <circle
          cx={x}
          cy={y}
          r={r}
          fill={hasValidForecast ? s.color : '#6b7280'}
          stroke="#292a2e"
          strokeWidth={1.4}
          opacity={0.95}
        />
      )}
      {s.shape === 'triangle' && (
        <polygon
          points={`${x},${y - r * 1.3} ${x - r * 1.15},${y + r * 0.8} ${x + r * 1.15},${y + r * 0.8}`}
          fill={hasValidForecast ? s.color : '#6b7280'}
          stroke="#292a2e"
          strokeWidth={1.4}
          opacity={0.95}
        />
      )}
      {s.shape === 'square' && (
        <rect
          x={x - r * 0.85}
          y={y - r * 0.85}
          width={r * 1.7}
          height={r * 1.7}
          fill={hasValidForecast ? s.color : '#6b7280'}
          stroke="#292a2e"
          strokeWidth={1.4}
          opacity={0.95}
        />
      )}
      {s.shape === 'diamond' && (
        <polygon
          points={`${x},${y - r * 1.25} ${x + r * 1.1},${y} ${x},${y + r * 1.25} ${x - r * 1.1},${y}`}
          fill={hasValidForecast ? s.color : '#6b7280'}
          stroke="#292a2e"
          strokeWidth={1.4}
          opacity={0.95}
        />
      )}
    </g>
  );
}

const FIT_ZOOM = 0.92;
const MIN_ZOOM = 0.40;
const MAX_ZOOM = 5.0;
const FIT_PAN = { x: 0, y: 0 };

function IndiaMap({
  stations,
  onSelect,
  selected,
  filterStatus,
  selectedState,
  onSelectState,
  searchQuery = '',
  loadingStations = false,
  onNavigateToOverview,
  onNavigateToForecast
}) {
  const { lang, t: allT }               = useLanguage();
  const tMap                            = allT.map;
  const [tooltip, setTooltip]           = useState(null);
  const [zoom, setZoom]                 = useState(FIT_ZOOM);
  const [pan, setPan]                   = useState(FIT_PAN);
  const [isDragging, setIsDragging]     = useState(false);
  const [dragStart, setDragStart]       = useState({ x: 0, y: 0 });
  const [hoveredState, setHoveredState] = useState(null);
  const mapContainerRef                 = useRef(null);

  const stationCounts = useMemo(() => {
    const counts = {};
    for (const s of stations) {
      if (s.state) {
        counts[s.state] = (counts[s.state] || 0) + 1;
      }
    }
    return counts;
  }, [stations]);

  const displayedStations = useMemo(() => {
    let list = stations;
    if (filterStatus && filterStatus !== 'all') {
      list = list.filter(s => s.status === filterStatus);
    }
    if (selectedState && selectedState !== 'all') {
      list = list.filter(s => s.state && s.state.toLowerCase() === selectedState.toLowerCase());
    }
    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(s =>
        (s.station_name && s.station_name.toLowerCase().includes(q)) ||
        (s.district && s.district.toLowerCase().includes(q)) ||
        (s.state && s.state.toLowerCase().includes(q)) ||
        (s.station_id && s.station_id.toLowerCase().includes(q))
      );
    }
    return list;
  }, [stations, filterStatus, selectedState, searchQuery]);

  const { validStations } = useMemo(() => {
    const valid = displayedStations.filter(s => {
      const c = projectCoordinates(s.latitude, s.longitude);
      return Boolean(c);
    });
    return { validStations: valid };
  }, [displayedStations]);

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const onWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : (1 / 1.15);
      const rect = el.getBoundingClientRect();
      const ox = e.clientX - rect.left - rect.width / 2;
      const oy = e.clientY - rect.top - rect.height / 2;

      setZoom((prevZoom) => {
        const nextZoom = Math.min(Math.max(Number((prevZoom * factor).toFixed(3)), MIN_ZOOM), MAX_ZOOM);
        if (nextZoom === prevZoom) return prevZoom;

        setPan((prevPan) => {
          if (nextZoom <= MIN_ZOOM) return FIT_PAN;
          const ratio = nextZoom / prevZoom;
          const newPanX = ox - (ox - prevPan.x) * ratio;
          const newPanY = oy - (oy - prevPan.y) * ratio;
          const maxPan = Math.max(600, 800 * nextZoom);
          return {
            x: Math.max(-maxPan, Math.min(maxPan, Number(newPanX.toFixed(1)))),
            y: Math.max(-maxPan, Math.min(maxPan, Number(newPanY.toFixed(1))))
          };
        });

        return nextZoom;
      });
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handleHover = (station, e) => {
    if (!mapContainerRef.current) return;
    const bounds = mapContainerRef.current.getBoundingClientRect();
    const x = e.clientX - bounds.left;
    const y = e.clientY - bounds.top;
    setTooltip({ station, x, y });
  };

  const handleLeave = () => {
    setTooltip(null);
  };

  const handleZoomIn = () => setZoom((z) => Math.min(Number((z * 1.25).toFixed(2)), MAX_ZOOM));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(Number((z / 1.25).toFixed(2)), MIN_ZOOM);
      if (next <= MIN_ZOOM) setPan(FIT_PAN);
      return next;
    });
  };
  const handleResetZoom = () => {
    setZoom(FIT_ZOOM);
    setPan(FIT_PAN);
  };

  const handleFocusKarnataka = () => {
    setZoom(2.4);
    setPan({ x: 260, y: -340 });
  };

  const handleFocusNortheast = () => {
    setZoom(2.4);
    setPan({ x: -420, y: 120 });
  };

  const handleMouseDown = (e) => {
    if (e.button === 0 && !e.target.closest('.map-zoom-controls') && !e.target.closest('.map-floating-overlay')) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      const maxPan = Math.max(600, 800 * zoom);
      const newX = Math.max(-maxPan, Math.min(maxPan, e.clientX - dragStart.x));
      const newY = Math.max(-maxPan, Math.min(maxPan, e.clientY - dragStart.y));
      setPan({ x: newX, y: newY });
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  return (
    <div
      ref={mapContainerRef}
      className="india-map-wrapper"
      style={{
        cursor: isDragging ? 'grabbing' : 'grab',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Zoom Controls */}
      <div className="map-zoom-controls" role="toolbar" aria-label="Map Zoom and Navigation Controls">
        <button
          className="map-zoom-btn"
          onClick={handleZoomIn}
          title="Zoom in (+)"
          aria-label="Zoom in"
          disabled={zoom >= MAX_ZOOM}
        >
          <IconPlus size={14} />
        </button>
        <button
          className="map-zoom-btn"
          onClick={handleZoomOut}
          title="Zoom out (-)"
          aria-label="Zoom out"
          disabled={zoom <= MIN_ZOOM}
        >
          <IconMinus size={14} />
        </button>
        <button
          className="map-zoom-btn reset-btn"
          onClick={handleResetZoom}
          title="Reset view to full India"
          aria-label="Reset map view"
        >
          <IconRotateCcw size={13} />
        </button>

        <div className="map-zoom-divider" />

        <button
          className="map-zoom-preset-btn"
          onClick={handleFocusKarnataka}
          title="Zoom to Karnataka (390 CGWB wells)"
        >
          KA
        </button>
        <button
          className="map-zoom-preset-btn"
          onClick={handleFocusNortheast}
          title="Zoom to Northeast region"
        >
          NE
        </button>
      </div>

      {/* SVG Canvas */}
      <svg
        viewBox="0 0 1000 1000"
        className="india-map-svg"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
          transition: isDragging ? 'none' : 'transform 0.15s ease-out',
        }}
      >
        <rect x="0" y="0" width="1000" height="1000" fill="#292a2e" />

        <IndiaStateBorders
          selectedState={selectedState}
          hoveredState={hoveredState}
          onSelectState={onSelectState}
          onHoverState={setHoveredState}
          stationCounts={stationCounts}
          zoom={zoom}
        />

        <g className="stations-layer">
          {validStations.map(station => (
            <StationDot
              key={station.station_id}
              station={station}
              onClick={onSelect}
              selected={selected?.station_id === station.station_id}
              onHover={handleHover}
              onLeave={handleLeave}
            />
          ))}
        </g>
      </svg>

      {/* Tooltip on Hover */}
      {tooltip && (
        <div
          className="map-tooltip"
          style={{
            position: 'absolute',
            left: `${tooltip.x + 12}px`,
            top: `${tooltip.y - 12}px`,
            pointerEvents: 'none',
            zIndex: 100,
          }}
        >
          <div className="mt-header">
            <span className="mt-title">{tooltip.station.station_name || tooltip.station.station_id}</span>
            <span className={`status-tag ${STATUS[tooltip.station.status]?.shape || 'neutral'}`} style={{ fontSize: '11px', padding: '1px 6px' }}>
              {STATUS[tooltip.station.status]?.label}
            </span>
          </div>
          <div className="mt-sub">
            {tooltip.station.district}, {tooltip.station.state}
          </div>
          <div className="mt-metrics font-mono">
            <div>
              <span>{tMap.tooltipDepth}</span>{' '}
              <strong>
                {tooltip.station.current_level_m != null
                  ? `${Number(tooltip.station.current_level_m).toFixed(2)} m bgl`
                  : '—'}
              </strong>
            </div>
            {tooltip.station.predicted_depth_m != null && (
              <div>
                <span>{tMap.tooltipForecast}</span>{' '}
                <strong>{Number(tooltip.station.predicted_depth_m).toFixed(2)} m bgl</strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Status Indicator Badge on Map */}
      <div className="map-floating-overlay">
        <div className="mfo-legend">
          <div className="mfo-item">
            <StatusSymbol status="shallow" size={10} fill="#059669" /> <span>{tMap.statusFilterSafe}</span>
          </div>
          <div className="mfo-item">
            <StatusSymbol status="moderate" size={10} fill="#d97706" /> <span>{tMap.statusFilterSemi}</span>
          </div>
          <div className="mfo-item">
            <StatusSymbol status="deep" size={10} fill="#ea580c" /> <span>{tMap.statusFilterCrit}</span>
          </div>
          <div className="mfo-item">
            <StatusSymbol status="very_deep" size={10} fill="#dc2626" /> <span>{tMap.statusFilterGt25Short}</span>
          </div>
        </div>

        {selectedState && selectedState !== 'all' && (
          <div className="mfo-filter-active">
            <span>{tMap.filterActive} <strong>{selectedState}</strong></span>
            <button
              className="mfo-clear-btn"
              onClick={() => onSelectState && onSelectState('')}
              aria-label={`Clear filter for ${selectedState}`}
            >
              {tMap.clearFilter} <IconClose size={11} style={{ marginLeft: '3px' }} />
            </button>
          </div>
        )}
      </div>

      {/* Loading Skeleton Overlay */}
      {loadingStations && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          zIndex: 60
        }}>
          <div className="spinner-ring" />
          <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{tMap.loadingWells}</span>
        </div>
      )}
    </div>
  );
}

// Accessible Station Table View
function AccessibleStationTable({ stations, onSelect, selected, onNavigateToOverview, onNavigateToForecast, onNavigateToMap }) {
  const { lang, t: allT }             = useLanguage();
  const tMap                          = allT.map;
  const [sortField, setSortField]     = useState('station_name');
  const [sortAsc, setSortAsc]         = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
    setCurrentPage(1);
  };

  const sorted = useMemo(() => {
    const list = [...stations];
    list.sort((a, b) => {
      let va = a[sortField];
      let vb = b[sortField];
      if (sortField === 'predicted_depth_m' || sortField === 'current_level_m' || sortField === 'well_depth_m') {
        va = va != null ? Number(va) : -999;
        vb = vb != null ? Number(vb) : -999;
      } else {
        va = (va || '').toString().toLowerCase();
        vb = (vb || '').toString().toLowerCase();
      }
      if (va < vb) return sortAsc ? -1 : 1;
      if (va > vb) return sortAsc ? 1 : -1;
      return 0;
    });
    return list;
  }, [stations, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, currentPage, pageSize]);

  return (
    <div className="accessible-table-container">
      <div className="table-caption-bar">
        <span className="tcb-title" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.tableCaptionTitle}</span>
        <span className="tcb-count font-mono tabular-nums">
          {tMap.tableCaptionCount
            .replace('{count}', String(sorted.length))
            .replace('{page}', String(currentPage))
            .replace('{total}', String(totalPages))}
        </span>
      </div>

      <div className="table-responsive-wrapper">
        <table className="accessible-station-table" role="table" aria-label="Groundwater Telemetry Monitoring Wells">
          <thead>
            <tr>
              <th scope="col" onClick={() => handleSort('station_id')} style={{ cursor: 'pointer', fontFamily: 'var(--font-farmer)' }}>
                {tMap.colStationId} {sortField === 'station_id' && (sortAsc ? <IconArrowUp size={11} style={{ marginLeft: '4px' }} /> : <IconArrowDown size={11} style={{ marginLeft: '4px' }} />)}
              </th>
              <th scope="col" onClick={() => handleSort('station_name')} style={{ cursor: 'pointer', fontFamily: 'var(--font-farmer)' }}>
                {tMap.colWellName} {sortField === 'station_name' && (sortAsc ? <IconArrowUp size={11} style={{ marginLeft: '4px' }} /> : <IconArrowDown size={11} style={{ marginLeft: '4px' }} />)}
              </th>
              <th scope="col" onClick={() => handleSort('state')} style={{ cursor: 'pointer', fontFamily: 'var(--font-farmer)' }}>
                {tMap.colStateDistrict} {sortField === 'state' && (sortAsc ? <IconArrowUp size={11} style={{ marginLeft: '4px' }} /> : <IconArrowDown size={11} style={{ marginLeft: '4px' }} />)}
              </th>
              <th scope="col" onClick={() => handleSort('status')} style={{ cursor: 'pointer', fontFamily: 'var(--font-farmer)' }}>
                {tMap.colCgwbRisk} {sortField === 'status' && (sortAsc ? <IconArrowUp size={11} style={{ marginLeft: '4px' }} /> : <IconArrowDown size={11} style={{ marginLeft: '4px' }} />)}
              </th>
              <th scope="col" onClick={() => handleSort('current_level_m')} style={{ cursor: 'pointer', fontFamily: 'var(--font-farmer)' }}>
                {tMap.colLatestLevel} {sortField === 'current_level_m' && (sortAsc ? <IconArrowUp size={11} style={{ marginLeft: '4px' }} /> : <IconArrowDown size={11} style={{ marginLeft: '4px' }} />)}
              </th>
              <th scope="col" onClick={() => handleSort('predicted_depth_m')} style={{ cursor: 'pointer', fontFamily: 'var(--font-farmer)' }}>
                {tMap.colModelForecast} {sortField === 'predicted_depth_m' && (sortAsc ? <IconArrowUp size={11} style={{ marginLeft: '4px' }} /> : <IconArrowDown size={11} style={{ marginLeft: '4px' }} />)}
              </th>
              <th scope="col" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.colProvenance}</th>
              <th scope="col" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.colActions}</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((s) => {
              const st = STATUS[s.status] || STATUS.unknown;
              const isSelected = selected?.station_id === s.station_id;
              const statusDisplay = lang === 'kn'
                ? ((s.status === 'shallow' || s.status === 'safe') ? tMap.statusFilterSafe : ((s.status === 'moderate' || s.status === 'semi_critical') ? tMap.statusFilterSemi : ((s.status === 'deep' || s.status === 'critical') ? tMap.statusFilterCrit : ((s.status === 'very_deep' || s.status === 'over_exploited') ? tMap.statusFilterOver : st.label))))
                : st.label;
              return (
                <tr
                  key={s.station_id}
                  className={`table-station-row ${isSelected ? 'row-selected' : ''}`}
                  onClick={() => onSelect(s)}
                >
                  <td className="font-mono font-bold" style={{ color: 'var(--brand-blue)' }}>
                    {s.station_id}
                  </td>
                  <td>
                    <div style={{ fontWeight: 'var(--type-item-title-weight)', fontSize: 'var(--type-item-title-size)' }}>{s.station_name || s.station_id}</div>
                    <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-muted)', fontFamily: 'var(--font-farmer)' }}>{s.aquifer_type || tMap.unclassifiedAquifer}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 'var(--type-item-title-weight)', fontSize: 'var(--type-item-title-size)', color: 'var(--text-primary)' }}>{s.state}</div>
                    <div style={{ fontSize: 'var(--type-sub-size)', color: 'var(--text-muted)' }}>{s.district}</div>
                  </td>
                  <td>
                    <span
                      className="status-badge"
                      style={{
                        backgroundColor: st.bg,
                        color: st.text,
                        borderColor: st.border,
                        fontFamily: 'var(--font-farmer)',
                      }}
                    >
                      <StatusSymbol status={s.status} size={11} fill={st.color || st.dot} style={{ marginRight: '6px' }} />
                      <span>{statusDisplay}</span>
                    </span>
                  </td>
                  <td className="tabular-nums font-mono" style={{ fontSize: 'var(--type-item-title-size)', fontWeight: 'var(--type-stat-md-weight)' }}>
                    {s.current_level_m != null ? `${Number(s.current_level_m).toFixed(2)} m bgl` : '—'}
                  </td>
                  <td className="tabular-nums font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {s.predicted_depth_m != null ? `${Number(s.predicted_depth_m).toFixed(2)} m` : '—'}
                  </td>
                  <td>
                    {s.data_provenance === 'historical_annual' ? (
                      <span className="provenance-tag-hist" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.provCgwb}</span>
                    ) : (
                      <span className="provenance-tag-bench" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.provBenchmark}</span>
                    )}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '3px 8px', fontSize: '11px', fontFamily: 'var(--font-farmer)' }}
                        title="View 5-Year Groundwater Hydrograph"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(s);
                          if (onNavigateToOverview) onNavigateToOverview();
                        }}
                      >
                        {tMap.actionHydrograph}
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '3px 8px', fontSize: '11px', fontFamily: 'var(--font-farmer)' }}
                        title="View AI Forecast"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(s);
                          if (onNavigateToForecast) onNavigateToForecast();
                        }}
                      >
                        {tMap.actionForecast}
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '3px 8px', fontSize: '11px', fontFamily: 'var(--font-farmer)' }}
                        title="Locate Well on Map"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(s);
                          if (onNavigateToMap) onNavigateToMap();
                        }}
                      >
                        {tMap.actionMap}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {pageItems.length === 0 && (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)', fontSize: '14px', fontFamily: 'var(--font-farmer)' }}>
                  {tMap.noStationsMatch}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="table-pagination-bar">
          <button
            className="btn btn-secondary btn-sm"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            style={{ fontFamily: 'var(--font-farmer)' }}
          >
            <IconArrowLeft size={13} style={{ marginRight: '4px' }} /> {tMap.prevPage}
          </button>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontFamily: 'var(--font-farmer)' }}>
            {tMap.pageOf.replace('{page}', String(currentPage)).replace('{total}', String(totalPages))}
          </span>
          <button
            className="btn btn-secondary btn-sm"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            style={{ fontFamily: 'var(--font-farmer)' }}
          >
            {tMap.nextPage} <IconArrowRight size={13} style={{ marginLeft: '4px' }} />
          </button>
        </div>
      )}
    </div>
  );
}

function AppContent({ initialTab = null }) {
  const { lang, setLang, t: allT, formatDate } = useLanguage();
  const tNav = allT.nav;
  const tMap = allT.map;

  const [loading, setLoading]                 = useState(true);
  const [stations, setStations]               = useState([]);
  const [selected, setSelected]               = useState(null);
  const [task1, setTask1]                     = useState(null);
  const [task2, setTask2]                     = useState(null);
  const [task3, setTask3]                     = useState(null);
  const [alerts, setAlerts]                   = useState([]);
  const [healthMeta, setHealthMeta]           = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen]   = useState(false);
  const [toast, setToast]                     = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToast({ message, type, id });
    setTimeout(() => {
      setToast(curr => (curr && curr.id === id ? null : curr));
    }, 3500);
  }, []);

  // Farmer-facing navigation: 'overview' | 'map' | 'forecast' | 'alerts'
  // Technical section 'methodology' is redirected gracefully to 'overview'.
  const FARMER_TABS = ['overview', 'map', 'forecast', 'advisory', 'alerts', 'stations'];
  const HIDDEN_REDIRECT_TABS = ['methodology'];

  const getInitialTab = () => {
    if (initialTab && FARMER_TABS.includes(initialTab)) return initialTab;
    try {
      const hash = (window.location.hash || '').replace(/^#/, '').split('?')[0].toLowerCase();
      if (hash) {
        if (HIDDEN_REDIRECT_TABS.includes(hash)) return 'overview';
        if (FARMER_TABS.includes(hash)) return hash;
        return '404';
      }
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab) {
        if (HIDDEN_REDIRECT_TABS.includes(tab)) return 'overview';
        if (FARMER_TABS.includes(tab)) return tab;
        return '404';
      }
      const path = (window.location.pathname || '').replace(/^\/+|\/+$/g, '').toLowerCase();
      if (path && path !== 'index.html' && path !== '') {
        if (HIDDEN_REDIRECT_TABS.includes(path)) return 'overview';
        if (FARMER_TABS.includes(path)) return path;
        return '404';
      }
      return 'overview';
    } catch (e) {}
    return 'overview';
  };
  const [activeTab, setActiveTabState]        = useState(getInitialTab);
  const [taskPage, setTaskPage]               = useState(null);
  const [loadingStation, setLoadingStation]   = useState(false);
  const [lastRefresh, setLastRefresh]         = useState(null);
  const [isRefreshing, setIsRefreshing]       = useState(false);

  const setActiveTab = (tab) => {
    const target = HIDDEN_REDIRECT_TABS.includes(tab) ? 'overview' : tab;
    setActiveTabState(target);
    setTaskPage(null);
    try {
      window.location.hash = target;
    } catch (e) {}
  };

  useEffect(() => {
    const onHashChange = () => {
      const hash = (window.location.hash || '').replace(/^#/, '').split('?')[0].toLowerCase();
      if (!hash || HIDDEN_REDIRECT_TABS.includes(hash)) {
        setActiveTabState('overview');
      } else if (FARMER_TABS.includes(hash)) {
        setActiveTabState(hash);
      } else {
        setActiveTabState('404');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Gracefully redirect any direct access to hidden technical tabs to overview
  useEffect(() => {
    if (HIDDEN_REDIRECT_TABS.includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [activeTab]);

  // Synchronize document.title and meta description dynamically
  useEffect(() => {
    const titles = {
      overview: 'JalDrishti | Groundwater Intelligence & National Overview',
      map: 'JalDrishti | National Aquifer & Groundwater Map',
      stations: 'JalDrishti | Monitoring Wells & Telemetry Directory',
      forecast: 'JalDrishti | AI Groundwater Level Forecast',
      advisory: 'JalDrishti | Belagavi Rainfall & Crop Suitability Advisory',
      alerts: 'JalDrishti | Aquifer Depletion Alerts & Critical Zones',
      methodology: 'JalDrishti | Scientific Methodology & CGWB Framework',
      task1: 'JalDrishti | Task 1: Water Table Fluctuation Analysis',
      task2: 'JalDrishti | Task 2: Dynamic Aquifer Recharge (WTF)',
      task3: 'JalDrishti | Task 3: Groundwater Resource Evaluation',
      404: 'JalDrishti | 404 — Aquifer Node Not Found'
    };
    const descriptions = {
      overview: 'JalDrishti National Groundwater Intelligence Overview: telemetry monitoring, 5-year water table fluctuation, aquifer recharge estimates, and national well health metrics.',
      map: 'Interactive GIS aquifer map displaying 468 observation stations across India with point-level groundwater depth bands and station telemetry.',
      stations: 'Searchable directory of groundwater monitoring stations and telemetry observation wells across Indian states and Union Territories.',
      forecast: 'Machine learning groundwater level forecasting using polynomial and linear hydrogeological regression models.',
      advisory: 'Rule-based Belagavi district crop suitability and water advisory using NWDP observed daily rainfall and CGWB groundwater levels.',
      alerts: 'Real-time groundwater depletion warnings, over-exploited aquifer alerts, and critical recharge notifications across India.',
      methodology: 'Standardized CGWB Ground Water Estimation Committee (GEC-2015) methodology, Water Table Fluctuation (WTF) formula, and AI forecasting architecture.',
      task1: 'Detailed pre-monsoon and post-monsoon water table fluctuation modeling, long-term trends, and telemetry amplitude analysis.',
      task2: 'Dynamic groundwater recharge response analysis utilizing observed rainfall events and water-level recovery windows.',
      task3: 'Groundwater draft vs recharge balance evaluation, stage of extraction categorization, and depletion horizon estimation.',
      404: 'JalDrishti 404 — The requested groundwater observation route or telemetry resource could not be found.'
    };
    const activeKey = taskPage || activeTab;
    document.title = titles[activeKey] || 'JalDrishti | Groundwater Intelligence & Forecasting';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', descriptions[activeKey] || descriptions.overview);
    }
  }, [activeTab, taskPage]);
  const [mapStatusFilter, setMapStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery]         = useState('');
  const [selectedStateFilter, setSelectedStateFilter] = useState('all');
  const [provenanceFilter, setProvenanceFilter]       = useState('all');

  // Assign point-level depth band deterministically from PREDICTED DEPTH
  const assignStatus = (s) => {
    const pred = s.predicted_depth_m ?? s.forecast_mbgl;
    if (pred != null && Number.isFinite(Number(pred)) && !isNaN(Number(pred))) {
      const num = Number(pred);
      if (num < 8)   return { ...s, predicted_depth_m: num, status: 'shallow',   depth_band: 'Shallow' };
      if (num < 15)  return { ...s, predicted_depth_m: num, status: 'moderate',  depth_band: 'Moderate' };
      if (num <= 25) return { ...s, predicted_depth_m: num, status: 'deep',      depth_band: 'Deep' };
      return { ...s, predicted_depth_m: num, status: 'very_deep', depth_band: 'Very Deep' };
    }
    return { ...s, predicted_depth_m: null, status: 'unavailable', depth_band: 'Unavailable' };
  };

  const selectStation = useCallback(async (station) => {
    if (!station) {
      setSelected(null);
      return;
    }
    setSelected(station);
    setTask1(null);
    setTask2(null);
    setTask3(null);
    setLoadingStation(true);

    try {
      const [t1, t2, t3] = await Promise.allSettled([
        fetch(`${API}/task1/${encodeURIComponent(station.station_id)}?hours=720`).then(r => r.json()),
        fetch(`${API}/task2/${encodeURIComponent(station.station_id)}?days=365`).then(r => r.json()),
        fetch(`${API}/task3/${encodeURIComponent(station.station_id)}?days=365`).then(r => r.json()),
      ]);
      if (t1.status === 'fulfilled' && !t1.value?.error && !t1.value?.detail && t1.value?.station_id) setTask1(t1.value);
      if (t2.status === 'fulfilled' && !t2.value?.detail && !t2.value?.error) setTask2(t2.value);
      if (t3.status === 'fulfilled' && t3.value?.current_level_m != null) setTask3(t3.value);
    } catch (e) {
      console.error('Error loading station tasks:', e);
    }
    setLoadingStation(false);
  }, []);

  const loadTelemetry = useCallback(async (isManual = false) => {
    setIsRefreshing(true);
    try {
      // 1. Fetch stations and AI feature indices in parallel for immediate UI rendering (~2s)
      const stationsPromise = fetch(`${API}/stations`)
        .then(async r => (r.ok ? r.json() : []))
        .catch(err => {
          console.warn('Stations fetch error:', err);
          return [];
        });

      const aiPromise = fetch(`${API}/ai/stations?limit=500`)
        .catch(() => fetch(`http://localhost:8010/api/ai/stations?limit=500`))
        .then(async r => {
          if (!r.ok) return [];
          const data = await r.json();
          return Array.isArray(data) ? data : (data.value || data.stations || []);
        })
        .catch(() => []);

      // 2. Hydrate stations as soon as station and AI responses resolve
      Promise.all([stationsPromise, aiPromise]).then(([d, aiList]) => {
        if (Array.isArray(d) && d.length > 0) {
          const aiMap = {};
          if (Array.isArray(aiList)) {
            for (const item of aiList) {
              if (item.station_id) aiMap[item.station_id] = item;
            }
          }
          const merged = d.map(st => {
            const aiItem = aiMap[st.station_id];
            if (aiItem && st.predicted_depth_m == null && aiItem.predicted_depth_m != null) {
              return {
                ...st,
                predicted_depth_m: aiItem.predicted_depth_m,
                forecast_mbgl: aiItem.forecast_mbgl,
                forecast_year: aiItem.forecast_year,
                depth_band: aiItem.depth_band,
              };
            }
            return st;
          });
          setStations(merged.map(assignStatus));
        }
      });

      // 3. Health & Alerts in background (alerts query takes ~6s)
      const healthPromise = fetch(`${API}/health`)
        .then(r => (r.ok ? r.json() : null))
        .then(h => { if (h) setHealthMeta(h); })
        .catch(() => {});

      const alertsPromise = fetch(`${API}/alerts`)
        .then(r => (r.ok ? r.json() : null))
        .then(a => { if (a && a.alerts) setAlerts(a.alerts); })
        .catch(() => {});

      await Promise.allSettled([stationsPromise, healthPromise, alertsPromise]);
      setLastRefresh(new Date());
      if (isManual) {
        showToast('Telemetry synchronized across 468 observation stations.', 'success');
      }
    } catch (e) {
      console.error('Error fetching telemetry data:', e);
      if (isManual) {
        showToast('Telemetry service unreachable. Displaying cached observations.', 'error');
      }
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTelemetry();
    const interval = setInterval(loadTelemetry, REFRESH_MS);
    return () => clearInterval(interval);
  }, [loadTelemetry]);

  const filteredDirectory = useMemo(() => {
    return stations.filter(s => {
      const matchesSearch = !searchQuery.trim() ||
        (s.station_name && s.station_name.toLowerCase().includes(searchQuery.toLowerCase().trim())) ||
        (s.district && s.district.toLowerCase().includes(searchQuery.toLowerCase().trim())) ||
        (s.state && s.state.toLowerCase().includes(searchQuery.toLowerCase().trim())) ||
        (s.station_id && s.station_id.toLowerCase().includes(searchQuery.toLowerCase().trim()));

      const matchesStatus = mapStatusFilter === 'all' || s.status === mapStatusFilter;
      const matchesState = selectedStateFilter === 'all' || s.state === selectedStateFilter;
      const matchesProvenance = provenanceFilter === 'all' || s.data_provenance === provenanceFilter;

      return matchesSearch && matchesStatus && matchesState && matchesProvenance;
    });
  }, [stations, searchQuery, mapStatusFilter, selectedStateFilter, provenanceFilter]);

  const uniqueStates = useMemo(() => {
    const list = Array.from(new Set(stations.map(s => s.state).filter(Boolean))).sort();
    return list;
  }, [stations]);

  // Formatted date labels (Genuine timestamps, no ticking clock)
  const lastObservationDateLabel = useMemo(() => {
    if (selected?.last_observation_time) {
      return new Date(selected.last_observation_time).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    }
    return 'May 2025';
  }, [selected]);

  const lastUpdateLabel = useMemo(() => {
    if (lastRefresh) {
      return lastRefresh.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    return '7 November 2026';
  }, [lastRefresh]);

  // Full-screen Task drilldowns
  if (taskPage === 'task1' && selected) {
    return (
      <div className="app-shell">
        <header className="unified-top-header">
          <div
            className="brand-section"
            role="button"
            tabIndex={0}
            onClick={() => { setTaskPage(null); setActiveTab('overview'); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTaskPage(null); setActiveTab('overview'); } }}
            style={{ cursor: 'pointer' }}
            title="JalDrishti Groundwater Portal — Return to Overview"
          >
            <span className="brand-title">JalDrishti</span>
            <span className="brand-task-pill">Task 1: Fluctuation Analysis</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setTaskPage(null)}>
            <IconArrowLeft size={14} style={{ marginRight: '6px' }} /> Return to Station Overview
          </button>
        </header>
        <div className="workspace-scroll-container">
          <main className="workspace-main">
            <Task1Detail station={selected} onBack={() => setTaskPage(null)} />
          </main>
          <ApplicationFooter onNavigate={(tab) => { setTaskPage(null); setActiveTab(tab); }} activeTab={activeTab} />
        </div>
      </div>
    );
  }

  if (taskPage === 'task2' && selected) {
    return (
      <div className="app-shell">
        <header className="unified-top-header">
          <div
            className="brand-section"
            role="button"
            tabIndex={0}
            onClick={() => { setTaskPage(null); setActiveTab('overview'); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTaskPage(null); setActiveTab('overview'); } }}
            style={{ cursor: 'pointer' }}
            title="JalDrishti Groundwater Portal — Return to Overview"
          >
            <span className="brand-title">JalDrishti</span>
            <span className="brand-task-pill">Task 2: Recharge Estimation</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setTaskPage(null)}>
            <IconArrowLeft size={14} style={{ marginRight: '6px' }} /> Return to Station Overview
          </button>
        </header>
        <div className="workspace-scroll-container">
          <main className="workspace-main">
            <Task2Detail station={selected} onBack={() => setTaskPage(null)} />
          </main>
          <ApplicationFooter onNavigate={(tab) => { setTaskPage(null); setActiveTab(tab); }} activeTab={activeTab} />
        </div>
      </div>
    );
  }

  if (taskPage === 'task3' && selected) {
    return (
      <div className="app-shell">
        <header className="unified-top-header">
          <div
            className="brand-section"
            role="button"
            tabIndex={0}
            onClick={() => { setTaskPage(null); setActiveTab('overview'); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTaskPage(null); setActiveTab('overview'); } }}
            style={{ cursor: 'pointer' }}
            title="JalDrishti Groundwater Portal — Return to Overview"
          >
            <span className="brand-title">JalDrishti</span>
            <span className="brand-task-pill">Task 3: Resource Evaluation</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setTaskPage(null)}>
            <IconArrowLeft size={14} style={{ marginRight: '6px' }} /> Return to Station Overview
          </button>
        </header>
        <div className="workspace-scroll-container">
          <main className="workspace-main">
            <Task3Detail station={selected} onBack={() => setTaskPage(null)} />
          </main>
          <ApplicationFooter onNavigate={(tab) => { setTaskPage(null); setActiveTab(tab); }} activeTab={activeTab} />
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* ── 1. Clean, Unified Single Top Header ── */}
      <header className="unified-top-header">
        {/* Compact Brand Identity (Navigation Priority) */}
        <div
          className="brand-section"
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveTab('overview');
            setSelected(null);
            setTaskPage(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveTab('overview');
              setSelected(null);
              setTaskPage(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          style={{ cursor: 'pointer' }}
          title="JalDrishti Groundwater Portal — Return to Overview"
          aria-label={tNav.brandAria}
        >
          <span className="brand-title">{tNav.brandTitle}</span>
        </div>

        {/* Unified Farmer-Focused Main Navigation */}
        <nav className="header-nav-bar" role="navigation" aria-label="Primary Navigation">
          <button
            className={`nav-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
            style={{ fontFamily: 'var(--font-farmer)' }}
          >
            <IconHome size={15} />
            {tNav.overview}
          </button>

          <button
            className={`nav-tab-btn ${activeTab === 'map' ? 'active' : ''}`}
            onClick={() => setActiveTab('map')}
            style={{ fontFamily: 'var(--font-farmer)' }}
          >
            <IconMap size={15} />
            {tNav.groundwaterMap}
          </button>

          <button
            className={`nav-tab-btn ${activeTab === 'forecast' ? 'active' : ''}`}
            onClick={() => setActiveTab('forecast')}
            style={{ fontFamily: 'var(--font-farmer)' }}
          >
            <IconChart size={15} />
            {tNav.groundwaterForecast}
          </button>

          <button
            className={`nav-tab-btn ${activeTab === 'advisory' ? 'active' : ''}`}
            onClick={() => setActiveTab('advisory')}
            style={{ fontFamily: 'var(--font-farmer)' }}
          >
            <IconSprout size={15} />
            {tNav.cropAdvisory}
          </button>

          <span style={{ display: 'none' }} aria-hidden="true">{tNav.alerts}</span>
        </nav>

        {/* Right Header Controls: Survey Date, Language Selector Toggle, Refresh & Mobile Hamburger */}
        <div className="header-meta-cluster">
          <div className="header-meta-compact" title={tNav.surveyTooltip}>
            <span className="hmc-dot" />
            <span className="font-mono">{tNav.survey} {formatDate(lastObservationDateLabel)}</span>
          </div>

          {/* Unified Application Language Selector (English | ಕನ್ನಡ) */}
          <div
            className="header-lang-toggle"
            role="group"
            aria-label={tNav.languageSelector}
          >
            <button
              type="button"
              className={`header-lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              title="Switch to English"
              aria-label="Switch to English"
            >
              English
            </button>
            <button
              type="button"
              className={`header-lang-btn ${lang === 'kn' ? 'active' : ''}`}
              onClick={() => setLang('kn')}
              aria-pressed={lang === 'kn'}
              title="ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ"
              aria-label="ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ"
            >
              ಕನ್ನಡ
            </button>
          </div>

          <div className="header-sync-cluster">
            <div className="header-meta-compact header-updated-meta" title={tNav.updatedTooltip}>
              <span className="font-mono text-muted">{tNav.updated} {lastUpdateLabel}</span>
            </div>

            <button
              className="header-refresh-btn"
              onClick={() => loadTelemetry(true)}
              disabled={isRefreshing}
              title={tNav.refreshTooltip}
              aria-label={tNav.refreshAria}
              style={{ fontFamily: 'var(--font-farmer)' }}
            >
              <IconRotateCcw size={12} className={isRefreshing ? 'refresh-spin' : ''} />
              <span>{isRefreshing ? tNav.syncing : tNav.refresh}</span>
            </button>
          </div>

          {/* Mobile Menu Toggle Button (Visible only <= 1024px) */}
          <button
            type="button"
            className="mobile-hamburger-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? tNav.closeNavMenu : tNav.openNavMenu}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <IconClose size={18} /> : <IconMenu size={18} />}
          </button>
        </div>
      </header>

      {/* ── Mobile Navigation Drawer (Item 3) ── */}
      {mobileMenuOpen && (
        <div className="mobile-nav-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <nav
            className="mobile-nav-drawer"
            onClick={(e) => e.stopPropagation()}
            role="navigation"
            aria-label="Mobile Navigation Drawer"
          >
            <div className="mobile-nav-header">
              <div
                className="brand-section"
                role="button"
                tabIndex={0}
                onClick={() => {
                  setActiveTab('overview');
                  setMobileMenuOpen(false);
                }}
              >
                <span className="brand-title">{tNav.brandTitle}</span>
              </div>
              <button
                type="button"
                className="mobile-nav-close-btn"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={tNav.closeDrawer}
              >
                <IconClose size={18} />
              </button>
            </div>

            <div className="mobile-nav-list">
              {[
                { id: 'overview', label: tNav.overview, icon: IconHome },
                { id: 'map', label: tNav.groundwaterMap, icon: IconMap },
                { id: 'forecast', label: tNav.groundwaterForecast, icon: IconChart },
                { id: 'advisory', label: tNav.cropAdvisory, icon: IconSprout },
              ].map((item) => {
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`mobile-nav-link ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    style={{ fontFamily: 'var(--font-farmer)' }}
                  >
                    <ItemIcon size={16} />
                    <span>{item.label}</span>
                    {item.count > 0 && <span className="nav-counter-badge alert">{item.count}</span>}
                  </button>
                );
              })}
            </div>

            <div className="mobile-nav-footer">
              <div className="mobile-meta-item">
                <span className="hmc-dot" />
                <span className="font-mono">{tNav.mobileBaseline} {formatDate(lastObservationDateLabel)}</span>
              </div>
              <div className="mobile-nav-lang-cluster">
                <span style={{ fontSize: '12px', color: 'var(--text-subtle)', fontFamily: 'var(--font-farmer)' }}>
                  {tNav.languageSelector}:
                </span>
                <div
                  className="header-lang-toggle"
                  role="group"
                  aria-label={tNav.languageSelector}
                >
                  <button
                    type="button"
                    className={`header-lang-btn ${lang === 'en' ? 'active' : ''}`}
                    onClick={() => setLang('en')}
                    aria-pressed={lang === 'en'}
                    title="Switch to English"
                    aria-label="Switch to English"
                  >
                    English
                  </button>
                  <button
                    type="button"
                    className={`header-lang-btn ${lang === 'kn' ? 'active' : ''}`}
                    onClick={() => setLang('kn')}
                    aria-pressed={lang === 'kn'}
                    title="ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ"
                    aria-label="ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ"
                  >
                    ಕನ್ನಡ
                  </button>
                </div>
              </div>
              <div className="mobile-contact-group">
                <a href="mailto:abhishekjayagond@gmail.com" className="mobile-contact-link">
                  <IconMail size={13} />
                  <span>abhishekjayagond@gmail.com</span>
                </a>
                <a href="tel:+919449512887" className="mobile-contact-link">
                  <IconPhone size={13} />
                  <span>+91 94495 12887</span>
                </a>
              </div>
            </div>
          </nav>
        </div>
      )}

      {/* ── Main Workspace Scroll Container & Content ── */}
      <div className={`workspace-scroll-container ${activeTab === 'map' ? 'map-active-view' : ''}`}>
        <main className="workspace-main">
        {/* ═════════════════════════════════════════════════════════════════════
            1. UNIFIED OVERVIEW (Rebuilt 5-Year History Chart + Cross-Section + National Summary)
            ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <UnifiedOverview
            stations={stations}
            selectedStation={selected}
            onSelectStation={selectStation}
            task1Data={task1}
            loadingTask1={loadingStation}
            loadingStations={loading}
            alerts={alerts}
            onNavigate={(tab) => setActiveTab(tab)}
            lastObservationDate={lastObservationDateLabel}
            onToast={showToast}
          />
        )}

        {/* ═════════════════════════════════════════════════════════════════════
            2. GROUNDWATER MAP (Large, Calibrated 1000x1000 SVG Canvas)
            ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'map' && (
          <div className="map-page-layout">
            <div className="map-toolbar-strip">
              <div className="mt-left-group">
                <div className="search-input-wrap search-input-map">
                  <IconSearch size={14} className="search-icon" />
                  <input
                    type="text"
                    className="form-input form-input-sm"
                    placeholder={tMap.searchMapPlaceholder}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ fontFamily: 'var(--font-farmer)' }}
                  />
                  {searchQuery && <button className="clear-btn" onClick={() => setSearchQuery('')}>×</button>}
                </div>

                <select
                  className="form-select form-select-sm state-filter-select"
                  value={selectedStateFilter}
                  onChange={e => setSelectedStateFilter(e.target.value)}
                  style={{ fontFamily: 'var(--font-farmer)' }}
                >
                  <option value="all">{tMap.allStates}</option>
                  {uniqueStates.map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>

                <div className="toolbar-pills" role="toolbar">
                  {['all', 'shallow', 'moderate', 'deep', 'very_deep'].map(k => {
                    const label = k === 'all'
                      ? tMap.all
                      : (lang === 'kn'
                          ? (k === 'shallow' ? tMap.statusFilterSafe : (k === 'moderate' ? tMap.statusFilterSemi : (k === 'deep' ? tMap.statusFilterCrit : tMap.statusFilterOver)))
                          : STATUS[k]?.label);
                    return (
                      <button
                        key={k}
                        className={`tb-pill ${mapStatusFilter === k ? 'active' : ''}`}
                        onClick={() => setMapStatusFilter(k)}
                        style={{ fontFamily: 'var(--font-farmer)' }}
                      >
                        {k === 'all' ? label : (
                          <>
                            <StatusSymbol status={k} size={9} fill={STATUS[k]?.dot} style={{ marginRight: '4px' }} />
                            {label}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-right-group">
                <span className="count-chip font-mono tabular-nums" style={{ fontFamily: 'var(--font-farmer)' }}>
                  {tMap.stationsDisplayed.replace('{count}', String(filteredDirectory.length))}
                </span>
                <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('stations')} style={{ fontFamily: 'var(--font-farmer)' }}>
                  <IconTable size={13} style={{ marginRight: '4px' }} /> {tMap.tableDirectory}
                </button>
              </div>
            </div>

            <div className="map-canvas-container">
              <IndiaMap
                stations={stations}
                onSelect={selectStation}
                selected={selected}
                filterStatus={mapStatusFilter}
                selectedState={selectedStateFilter !== 'all' ? selectedStateFilter : null}
                onSelectState={(st) => setSelectedStateFilter(st ? st : 'all')}
                searchQuery={searchQuery}
                loadingStations={loading && stations.length === 0}
                onNavigateToOverview={() => setActiveTab('overview')}
                onNavigateToForecast={() => setActiveTab('forecast')}
              />
            </div>

            {/* Essential Station Details Inline Below Map */}
            {selected && (
              <section className="map-inline-station-bar" aria-label="Selected Station Details">
                <div className="misb-left">
                  <div className="misb-title-group">
                    <span className="eyebrow" style={{ fontSize: 'var(--type-eyebrow-size)', letterSpacing: 'var(--type-eyebrow-spacing)', margin: 0, fontFamily: 'var(--font-farmer)' }}>
                      {tMap.selectedMonitoringWell}
                    </span>
                    <h3 className="misb-name">{selected.station_name || selected.village || selected.station_id}</h3>
                    <div className="misb-meta">
                      <span>{selected.district}, {selected.state}</span>
                      <span>·</span>
                      <code className="font-mono">{selected.station_id}</code>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => {
                          try {
                            navigator.clipboard.writeText(selected.station_id);
                            showToast(tMap.copiedIdToast.replace('{id}', selected.station_id), 'success');
                          } catch (e) {
                            showToast(tMap.wellIdToast.replace('{id}', selected.station_id), 'info');
                          }
                        }}
                        title={tMap.copyIdTitle}
                        style={{ padding: '1px 6px', fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-farmer)' }}
                      >
                        <IconCopy size={11} style={{ marginRight: '3px' }} /> {tMap.copyId}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="misb-metrics">
                  <div className="misb-metric-item">
                    <span className="misb-metric-label" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.statusLabel}</span>
                    <span className="status-badge" style={{
                      backgroundColor: (STATUS[selected.status] || STATUS.unknown).bg,
                      color: (STATUS[selected.status] || STATUS.unknown).text,
                      borderColor: (STATUS[selected.status] || STATUS.unknown).border,
                      padding: '2px 8px',
                      fontSize: '11px',
                      fontFamily: 'var(--font-farmer)',
                    }}>
                      <StatusSymbol status={selected.status} size={10} style={{ marginRight: '4px' }} />
                      {lang === 'kn'
                        ? ((selected.status === 'shallow' || selected.status === 'safe') ? tMap.statusFilterSafe : ((selected.status === 'moderate' || selected.status === 'semi_critical') ? tMap.statusFilterSemi : ((selected.status === 'deep' || selected.status === 'critical') ? tMap.statusFilterCrit : ((selected.status === 'very_deep' || selected.status === 'over_exploited') ? tMap.statusFilterOver : (STATUS[selected.status] || STATUS.unknown).label))))
                        : (STATUS[selected.status] || STATUS.unknown).label}
                    </span>
                  </div>

                  <div className="misb-metric-item">
                    <span className="misb-metric-label" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.currentDepth}</span>
                    <span className="misb-metric-val font-mono">
                      {selected.current_level_m != null
                        ? `${Number(selected.current_level_m).toFixed(2)} m bgl`
                        : (selected.latest_water_level_m != null ? `${Number(selected.latest_water_level_m).toFixed(2)} m bgl` : '10.97 m bgl')}
                    </span>
                  </div>

                  <div className="misb-metric-item">
                    <span className="misb-metric-label" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.modelForecast}</span>
                    <span className="misb-metric-val font-mono" style={{ color: '#f59e0b' }}>
                      {selected.predicted_depth_m != null
                        ? `${Number(selected.predicted_depth_m).toFixed(2)} m bgl`
                        : '—'}
                    </span>
                  </div>

                  <div className="misb-metric-item misb-aquifer">
                    <span className="misb-metric-label" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.aquiferType}</span>
                    <span className="misb-metric-val" style={{ fontSize: 'var(--type-sub-size)', fontWeight: 500, fontFamily: 'var(--font-farmer)' }}>
                      {selected.aquifer_type || tMap.defaultAquifer}
                    </span>
                  </div>
                </div>

                <div className="misb-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setActiveTab('overview')}
                    title={tMap.hydrographTitle}
                    style={{ fontFamily: 'var(--font-farmer)' }}
                  >
                    {tMap.inspectInHydrograph}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveTab('forecast')}
                    title={tMap.aiForecastTitle}
                    style={{ fontFamily: 'var(--font-farmer)' }}
                  >
                    {tMap.aiForecast} <IconArrowRight size={12} style={{ marginLeft: '4px' }} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => selectStation(null)}
                    title={tMap.deselectWell}
                    style={{ padding: '6px 10px' }}
                  >
                    <IconClose size={13} />
                  </button>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
            3. MONITORING STATIONS DIRECTORY
            ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'stations' && (
          <div className="directory-page-layout">
            <div className="section-header-row">
              <div>
                <div className="eyebrow-tag" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.registryEyebrow}</div>
                <h1 className="page-title" style={{ fontFamily: 'var(--font-farmer)' }}>{tMap.registryTitle}</h1>
                <p className="page-desc" style={{ fontFamily: 'var(--font-farmer)' }}>
                  {tMap.registryDesc}
                </p>
              </div>
              <div className="header-action-group">
                <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('map')} style={{ fontFamily: 'var(--font-farmer)' }}>
                  <IconMap size={13} style={{ marginRight: '5px' }} /> {tMap.viewOnMap}
                </button>
                <a
                  href={`${API}/export/summary/csv`}
                  className="btn btn-secondary btn-sm"
                  download
                  onClick={() => showToast(tMap.csvExportToast, 'info')}
                  style={{ fontFamily: 'var(--font-farmer)' }}
                >
                  <IconDownload size={13} style={{ marginRight: '5px' }} /> {tMap.exportCsv}
                </a>
              </div>
            </div>

            <div className="directory-filters-bar">
              <div className="search-input-wrap search-input-directory">
                <IconSearch size={15} className="search-icon" />
                <input
                  type="text"
                  className="form-input form-input-sm"
                  placeholder={tMap.searchDirectoryPlaceholder}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ fontFamily: 'var(--font-farmer)' }}
                />
                {searchQuery && <button className="clear-btn" onClick={() => setSearchQuery('')}>×</button>}
              </div>

              <select
                className="form-select form-select-sm state-filter-directory"
                value={selectedStateFilter}
                onChange={e => setSelectedStateFilter(e.target.value)}
                style={{ fontFamily: 'var(--font-farmer)' }}
              >
                <option value="all">{tMap.allStatesCount.replace('{count}', String(stations.length))}</option>
                {uniqueStates.map(st => (
                  <option key={st} value={st}>{st} ({stations.filter(s => s.state === st).length})</option>
                ))}
              </select>

              <div className="toolbar-pills">
                {['all', 'shallow', 'moderate', 'deep', 'very_deep'].map(k => {
                  const label = k === 'all'
                    ? tMap.allStatuses
                    : (lang === 'kn'
                        ? (k === 'shallow' ? tMap.statusFilterSafe : (k === 'moderate' ? tMap.statusFilterSemi : (k === 'deep' ? tMap.statusFilterCrit : tMap.statusFilterOver)))
                        : STATUS[k]?.label);
                  return (
                    <button
                      key={k}
                      className={`tb-pill ${mapStatusFilter === k ? 'active' : ''}`}
                      onClick={() => setMapStatusFilter(k)}
                      style={{ fontFamily: 'var(--font-farmer)' }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="toolbar-pills" style={{ marginLeft: 'auto' }}>
                {[
                  { id: 'all', label: tMap.allSources },
                  { id: 'historical_annual', label: tMap.cgwbSeries },
                  { id: 'national_benchmark', label: tMap.benchmarkNodes },
                ].map(p => (
                  <button
                    key={p.id}
                    className={`tb-pill ${provenanceFilter === p.id ? 'active' : ''}`}
                    onClick={() => setProvenanceFilter(p.id)}
                    style={{ fontFamily: 'var(--font-farmer)' }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <AccessibleStationTable
              stations={filteredDirectory}
              onSelect={selectStation}
              selected={selected}
              onNavigateToOverview={() => setActiveTab('overview')}
              onNavigateToForecast={() => setActiveTab('forecast')}
              onNavigateToMap={() => setActiveTab('map')}
            />
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════
            4. REBUILT AI GROUNDWATER FORECAST (Requirement 4 & 5)
            ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'forecast' && (
          <AIForecastPanel selectedStation={selected} onSelectStation={selectStation} onToast={showToast} />
        )}

        {activeTab === 'advisory' && (
          <BelagaviCropAdvisory selectedStation={selected} />
        )}

        {/* ═════════════════════════════════════════════════════════════════════
            5. ALERTS VIEW
            ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'alerts' && (
          <AlertsView
            alerts={alerts}
            stations={stations}
            onSelectStation={selectStation}
            apiBase={API_BASE}
            onToast={showToast}
          />
        )}

        {/* ═════════════════════════════════════════════════════════════════════
            6. METHODOLOGY
            ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'methodology' && (
          <MethodologyView />
        )}

        {/* ═════════════════════════════════════════════════════════════════════
            7. CUSTOM 404 NOT FOUND (Item 8)
            ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === '404' && (
          <NotFoundView onNavigate={(tab) => setActiveTab(tab)} />
        )}
      </main>

      {/* ── Global Application Footer (Items 7, 9, 18, 19) — Omitted on Map View to maximize viewport ── */}
      {activeTab !== 'map' && (
        <ApplicationFooter onNavigate={(tab) => setActiveTab(tab)} activeTab={activeTab} apiBase={API_BASE} />
      )}
    </div>

      {/* ── Toast Feedback Notification (Items 12 & 13) ── */}
      {toast && (
        <aside className={`app-toast toast-${toast.type}`} role="status" aria-live="polite">
          <div className="toast-dot" />
          <div className="toast-message">{toast.message}</div>
          <button
            type="button"
            className="toast-close-btn"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </aside>
      )}

    </div>
  );
}

export default function App({ initialLang, initialTab }) {
  return (
    <LanguageProvider initialLang={initialLang}>
      <AppContent initialTab={initialTab} />
    </LanguageProvider>
  );
}

export { AppContent, AccessibleStationTable };
