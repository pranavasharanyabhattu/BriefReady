import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Filter } from 'lucide-react';
import StatusBadge from './StatusBadge';
const FILTERS = [{
  key: 'all',
  label: 'All'
}, {
  key: 'confirmed',
  label: 'Confirmed'
}, {
  key: 'unclear',
  label: 'Unclear'
}, {
  key: 'missing',
  label: 'Missing'
}, {
  key: 'excluded',
  label: 'Excluded'
}];
export default function ReviewTab({
  findings,
  counts,
  filter: controlledFilter,
  onChangeFilter,
  activeFindingId,
  pulsedFindingId,
  onSelectFinding,
  onHoverFinding
}) {
  const [localFilter, setLocalFilter] = useState('all');
  const filter = controlledFilter ?? localFilter;
  const setFilter = onChangeFilter ?? setLocalFilter;
  const cardRefs = useRef({});
  useEffect(() => {
    if (pulsedFindingId) {
      const target = findings.find(f => f.id === pulsedFindingId);
      if (target && filter !== 'all' && target.status !== filter) {
        setFilter('all');
      }
      requestAnimationFrame(() => {
        if (cardRefs.current[pulsedFindingId]) {
          cardRefs.current[pulsedFindingId].scrollIntoView({
            behavior: 'smooth',
            block: 'nearest'
          });
        }
      });
    }
  }, [pulsedFindingId, findings, filter, setFilter]);
  const visibleFindings = filter === 'all' ? findings : findings.filter(f => f.status === filter);
  const grouped = [];
  const groupMap = new Map();
  for (const item of visibleFindings) {
    if (!groupMap.has(item.category)) {
      const bucket = {
        category: item.category,
        items: []
      };
      groupMap.set(item.category, bucket);
      grouped.push(bucket);
    }
    groupMap.get(item.category).items.push(item);
  }
  return <div className="tab-content-stack">
      <div className="review-toolbar">
        <div className="filter-chips" role="group" aria-label="Filter findings by status">
          {FILTERS.map(f => <button key={f.key} type="button" className={`filter-chip filter-chip--${f.key} ${filter === f.key ? 'filter-chip--active' : ''}`} onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}>
              <span>{f.label}</span>
              <span className="filter-chip-count">{counts[f.key] ?? 0}</span>
            </button>)}
        </div>

        <span className="panel-hint">
          Showing {visibleFindings.length} of {counts.all}{' '}
          {counts.all === 1 ? 'finding' : 'findings'}
        </span>
      </div>

      {grouped.length === 0 ? <div className="tab-empty-card">
          <Filter size={20} aria-hidden="true" />
          <div>
            <strong>No {filter} findings</strong>
            <p className="panel-hint" style={{
          marginTop: '4px'
        }}>
              There are no findings marked "{filter}" for this request.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFilter('all')}>
            Show all findings
          </button>
        </div> : <div className="category-groups">
          {grouped.map(group => <section key={group.category} aria-label={group.category}>
              <h3 className="category-group-title">
                <span>{group.category}</span>
                <span className="category-group-count">{group.items.length}</span>
              </h3>
              <div className="finding-list">
                {group.items.map((item, idx) => {
            const hasQuote = Boolean(item.quote);
            const canLocate = hasQuote && Number.isInteger(item.start);
            const isActive = activeFindingId === item.id;
            const isPulsing = pulsedFindingId === item.id;
            const handleKeyDown = e => {
              if (canLocate && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelectFinding(item.id);
              }
            };
            return <article key={item.id} ref={el => {
              if (el) cardRefs.current[item.id] = el;
            }} style={{
              animationDelay: `${Math.min(idx * 40, 220)}ms`
            }} className={`finding-card finding-card--status-${item.status} ${canLocate ? 'finding-card--interactive' : ''} ${isActive ? 'finding-card--active' : ''} ${isPulsing ? 'finding-card--pulse' : ''}`} tabIndex={canLocate ? 0 : undefined} onClick={canLocate ? () => onSelectFinding(item.id) : undefined} onKeyDown={canLocate ? handleKeyDown : undefined} onMouseEnter={canLocate ? () => onHoverFinding(item.id) : undefined} onMouseLeave={canLocate ? () => onHoverFinding(null) : undefined}>
                      <div className="finding-top">
                        <span className="finding-label">{item.label}</span>
                        <div className="finding-top-right">
                          {canLocate && <span className="finding-jump-hint">
                              <span>Locate</span>
                              <ArrowUpRight size={12} aria-hidden="true" />
                            </span>}
                          <StatusBadge status={item.status} />
                        </div>
                      </div>

                      {hasQuote && <blockquote className={`finding-quote finding-quote--${item.status}`}>
                          <span className="finding-quote-prefix">Quoted phrase:</span>{' '}
                          <mark className={`finding-phrase-mark finding-phrase-mark--${item.status}`}>
                            “{item.quote}”
                          </mark>
                        </blockquote>}

                      <p className="finding-note">{item.note}</p>
                    </article>;
          })}
              </div>
            </section>)}
        </div>}
    </div>;
}
