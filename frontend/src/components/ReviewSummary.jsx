import React from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle, Ban } from 'lucide-react';
export default function ReviewSummary({
  counts,
  onSelectStatus
}) {
  const tiles = [{
    key: 'confirmed',
    label: 'Confirmed',
    count: counts.confirmed,
    Icon: CheckCircle2
  }, {
    key: 'unclear',
    label: 'Unclear',
    count: counts.unclear,
    Icon: AlertTriangle
  }, {
    key: 'missing',
    label: 'Missing',
    count: counts.missing,
    Icon: HelpCircle
  }, {
    key: 'excluded',
    label: 'Excluded',
    count: counts.excluded || 0,
    Icon: Ban
  }];
  return <section className="glass-card summary-strip" aria-label="Request review summary">
      <div className="review-summary-info">
        <span className="review-summary-label">Request review</span>
        <h2 className="review-summary-title">{counts.all} {counts.all === 1 ? 'finding' : 'findings'}</h2>
        <p className="review-summary-hint">Select a status to filter the review.</p>
      </div>

      <div className="summary-stats">
        {tiles.map(({
        key,
        label,
        count,
        Icon
      }) => <button key={key} type="button" className={`stat-tile stat-tile--${key} ${onSelectStatus ? 'stat-tile--interactive' : ''}`} onClick={onSelectStatus ? () => onSelectStatus(key) : undefined} title={`Filter Review section by ${label}`}>
            <span className="stat-tile-count">{count}</span>
            <span className="stat-tile-label">
              <Icon size={14} aria-hidden="true" />
              {label}
            </span>
          </button>)}
      </div>
    </section>;
}
