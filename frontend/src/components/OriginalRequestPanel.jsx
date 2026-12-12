import React, { useEffect, useRef } from 'react';
import { MessageSquareQuote, CheckCircle2, AlertTriangle, X } from 'lucide-react';
export default function OriginalRequestPanel({
  segments,
  activeFindingId,
  pulsedFindingId,
  onSelectFinding,
  onHoverFinding,
  onClose
}) {
  const markRefs = useRef({});
  useEffect(() => {
    if (pulsedFindingId && markRefs.current[pulsedFindingId]) {
      markRefs.current[pulsedFindingId].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [pulsedFindingId]);
  const highlightCount = segments.filter(seg => seg.type === 'mark').length;
  return <aside className="glass-card original-panel" aria-labelledby="original-request-heading">
      <div className="panel-header">
        <div className="panel-title-wrap">
          <h2 id="original-request-heading" className="panel-title">
            <MessageSquareQuote size={17} aria-hidden="true" />
            <span>Original request</span>
            <span className="panel-subcount">
              · {highlightCount} highlighted {highlightCount === 1 ? 'phrase' : 'phrases'}
            </span>
          </h2>
        </div>

        <div className="panel-header-right">
          <div className="legend-pills">
            <span className="legend-pill legend-pill--confirmed">
              <CheckCircle2 size={12} aria-hidden="true" />
              Confirmed
            </span>
            <span className="legend-pill legend-pill--unclear">
              <AlertTriangle size={12} aria-hidden="true" />
              Unclear
            </span>
          </div>
          {onClose && <button type="button" className="btn-icon" onClick={onClose} aria-label="Hide original request" title="Close">
              <X size={15} aria-hidden="true" />
            </button>}
        </div>
      </div>

      <div className="original-text-box">
        {segments.map(seg => {
        if (seg.type === 'text') {
          return <span key={seg.key}>{seg.text}</span>;
        }
        const isActive = activeFindingId === seg.findingId;
        const isPulsing = pulsedFindingId === seg.findingId;
        const statusClass = seg.status === 'confirmed' ? 'quote-mark--confirmed' : 'quote-mark--unclear';
        return <button key={seg.key} ref={el => {
          if (el) markRefs.current[seg.findingId] = el;
        }} type="button" className={`quote-mark ${statusClass} ${isActive ? 'quote-mark--active' : ''} ${isPulsing ? 'quote-mark--pulse' : ''}`} title={`${seg.status === 'confirmed' ? 'Confirmed' : 'Unclear'}: ${seg.label}`} onClick={() => onSelectFinding(seg.findingId)} onMouseEnter={() => onHoverFinding(seg.findingId)} onMouseLeave={() => onHoverFinding(null)}>
              {seg.text}
            </button>;
      })}
      </div>

      <p className="panel-hint">
        Click or hover any highlighted phrase to jump directly to its finding in the
        Review section.
      </p>
    </aside>;
}
