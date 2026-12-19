import React from 'react';
import { Moon, Sun, ShieldCheck } from 'lucide-react';
export default function Navbar({
  theme,
  onToggleTheme,
  currentPage,
  onGoHome
}) {
  const handleBrandClick = e => {
    if (onGoHome) {
      e.preventDefault();
      onGoHome();
    }
  };
  return <header className="navbar">
      <div className="container navbar-inner">
        <a href="#/" className="brand-lockup" aria-label="BriefReady — Analyze Request page" onClick={handleBrandClick}>
          <span className="brand-logo" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M6 4.5C6 3.67157 6.67157 3 7.5 3H14.25L19 7.75V19.5C19 20.3284 18.3284 21 17.5 21H7.5C6.67157 21 6 20.3284 6 19.5V4.5Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
              <path d="M14 3V8H19" stroke="white" strokeWidth="2" strokeLinejoin="round" />
              <path d="M9.5 13L11.5 15L15.5 11" stroke="#A7F3D0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="brand-name">BriefReady</span>
          <span className="brand-badge">
            {currentPage === 'results' ? 'Analysis Results' : 'Project brief review'}
          </span>
        </a>

        <div className="navbar-actions">
          <div className="privacy-pill" title="Request text is analysed on the server and is not stored unless you save the brief">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Text not stored</span>
          </div>
          <button type="button" className="theme-toggle" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? <>
                <Sun size={16} aria-hidden="true" />
                <span>Light</span>
              </> : <>
                <Moon size={16} aria-hidden="true" />
                <span>Dark</span>
              </>}
          </button>
        </div>
      </div>
    </header>;
}
