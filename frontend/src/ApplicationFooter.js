import React from 'react';
import {
  IconPhone,
  IconMail,
  IconExternal
} from './icons';

export default function ApplicationFooter({ onNavigate, activeTab, apiBase }) {
  const currentYear = new Date().getFullYear();
  const docsUrl = apiBase
    ? `${apiBase.replace(/\/$/, '')}/docs`
    : (process.env.REACT_APP_API_URL ? `${process.env.REACT_APP_API_URL.replace(/\/$/, '')}/docs` : 'http://localhost:8000/docs');

  const handleNavClick = (tabId) => {
    if (onNavigate) {
      onNavigate(tabId);
    }
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  };

  return (
    <footer className="app-footer" role="contentinfo" aria-label="JalDrishti Site Footer">
      <div className="footer-grid">
        {/* Column 1: Brand & Overview */}
        <div className="footer-brand-col">
          <div
            className="brand-section"
            role="button"
            tabIndex={0}
            onClick={() => handleNavClick('overview')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNavClick('overview');
              }
            }}
            style={{ cursor: 'pointer', margin: 0 }}
            title="Return to Overview"
          >
            <span className="brand-title">JalDrishti</span>
          </div>
          <p className="footer-brand-desc">
            Groundwater Intelligence &amp; AI Forecasting Platform for farmers and communities. Providing accessible water table observations, fluctuation analysis, and predictive decision support across Karnataka and India.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-subtle)' }}>
            <span className="hmc-dot" />
            <span className="font-mono">468 Observation Wells Active</span>
          </div>
        </div>

        {/* Column 2: Farmer-Focused Navigation Links */}
        <div>
          <div className="footer-col-title">Platform Navigation</div>
          <div className="footer-nav-list">
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => handleNavClick('overview')}
              style={activeTab === 'overview' ? { color: 'var(--color-tertiary)', fontWeight: 600 } : {}}
            >
              Overview Dashboard
            </button>
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => handleNavClick('map')}
              style={activeTab === 'map' ? { color: 'var(--color-tertiary)', fontWeight: 600 } : {}}
            >
              Groundwater Map
            </button>
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => handleNavClick('forecast')}
              style={activeTab === 'forecast' ? { color: 'var(--color-tertiary)', fontWeight: 600 } : {}}
            >
              AI Forecast Panel
            </button>
            <button
              type="button"
              className="footer-nav-link"
              onClick={() => handleNavClick('alerts')}
              style={activeTab === 'alerts' ? { color: 'var(--color-tertiary)', fontWeight: 600 } : {}}
            >
              Depletion Alerts
            </button>
          </div>
        </div>

        {/* Column 3: Data & Guidelines */}
        <div>
          <div className="footer-col-title">Hydrogeology Data</div>
          <div className="footer-nav-list">
            <a
              href="https://cgwb.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-contact-link"
            >
              <span>CGWB Portal</span>
              <IconExternal size={11} style={{ opacity: 0.6 }} />
            </a>
            <a
              href="https://indiawris.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-contact-link"
            >
              <span>India-WRIS Water Resources</span>
              <IconExternal size={11} style={{ opacity: 0.6 }} />
            </a>
            <a
              href="https://imdaws.imd.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-contact-link"
            >
              <span>IMD Weather Stations</span>
              <IconExternal size={11} style={{ opacity: 0.6 }} />
            </a>
            <a
              href={docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-contact-link"
            >
              <span>Telemetry API (FastAPI)</span>
              <IconExternal size={11} style={{ opacity: 0.6 }} />
            </a>
          </div>
        </div>

        {/* Column 4: Contact & Verification */}
        <div>
          <div className="footer-col-title">Project Engineering</div>
          <div className="footer-contact-list">
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Created &amp; Maintained by
              <strong style={{ display: 'block', color: 'var(--color-neutral)', marginTop: '2px' }}>Abhishek Jayagond</strong>
            </div>
            <a href="mailto:abhishekjayagond@gmail.com" className="footer-contact-link">
              <IconMail size={13} />
              <span>abhishekjayagond@gmail.com</span>
            </a>
            <a href="tel:+919449512887" className="footer-contact-link">
              <IconPhone size={13} />
              <span>+91 94495 12887</span>
            </a>
            <div style={{ fontSize: '11px', color: 'var(--text-subtle)', marginTop: '4px' }}>
              Karnataka, India · CGWB Series
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-copyright">
          © {currentYear} JalDrishti. All rights reserved. Created from scratch by Abhishek Jayagond.
        </div>
        <div className="footer-legal-links">
          <a
            href="https://cgwb.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-legal-link"
            style={{ textDecoration: 'none' }}
          >
            CGWB Data Attribution
          </a>
          <span style={{ color: 'var(--color-border)' }}>·</span>
          <button
            type="button"
            className="footer-legal-link"
            onClick={() => {
              if (typeof window !== 'undefined' && window.alert) {
                window.alert(
                  'JalDrishti Legal Disclaimer & Operational Scope:\n\n' +
                  '1. Regional Reference: Groundwater depth data and forecasts are derived from official Central Ground Water Board (CGWB) observation well records in Karnataka.\n' +
                  '2. Non-Individual Assessment: Monitoring stations provide regional aquifer trends and do not guarantee the water table level, yield, or drilling success of any private farm borewell.\n' +
                  '3. Exploratory AI Modeling: Multi-year projections and conformal uncertainty ranges are computational research estimates designed for broad decision support, not statutory administrative classification.'
                );
              }
            }}
          >
            Disclaimer &amp; Terms
          </button>
          <span style={{ color: 'var(--color-border)' }}>·</span>
          <button
            type="button"
            className="footer-legal-link"
            onClick={() => handleNavClick('overview')}
          >
            System Status
          </button>
          <span style={{ color: 'var(--color-border)' }}>·</span>
          <span className="font-mono text-xs text-subtle">v2.4.0 (SNP)</span>
        </div>
      </div>
    </footer>
  );
}
