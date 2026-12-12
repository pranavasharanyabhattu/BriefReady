import React from 'react';
import { Copy, Download, RotateCcw, CheckCircle2 } from 'lucide-react';
import { BRIEF_SECTIONS, TBC_TEXT } from '../lib/analyzer';
export { BRIEF_SECTIONS };
export function formatBriefAsMarkdown(brief) {
  return ['# Project Brief (Draft)', '', ...BRIEF_SECTIONS.flatMap(sec => [`## ${sec.label}`, brief[sec.key]?.trim() || TBC_TEXT, '']), '---', '_Generated with BriefReady. Unresolved items are marked "To be confirmed" — review and edit before sending._'].join('\n');
}
export default function BriefTab({
  brief,
  isModified,
  onChangeField,
  onReset,
  onCopy,
  onDownloadMarkdown
}) {
  const confirmedSectionCount = BRIEF_SECTIONS.filter(sec => {
    const val = (brief[sec.key] ?? TBC_TEXT).trim();
    return val !== '' && val !== TBC_TEXT;
  }).length;
  return <div className="tab-content-stack">
      <div className="tab-toolbar tab-toolbar--compact">
        <div className="brief-status-pills">
          <span className="brief-meta-pill">
            <CheckCircle2 size={12} aria-hidden="true" />
            <span>{confirmedSectionCount}/{BRIEF_SECTIONS.length} fields confirmed</span>
          </span>
          {isModified && <span className="edited-pill">Edited</span>}
        </div>

        <div className="tab-toolbar-actions">
          <button type="button" className="btn btn-secondary btn-xs" onClick={onReset} disabled={!isModified} title={isModified ? 'Restore generated draft' : 'Brief matches generated draft'}>
            <RotateCcw size={13} aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button type="button" className="btn btn-secondary btn-xs" onClick={onDownloadMarkdown} title="Download brief as Markdown (.md)" aria-label="Download Markdown">
            <Download size={13} aria-hidden="true" />
            <span>.md</span>
          </button>
          <button type="button" className="btn btn-primary btn-xs" onClick={onCopy}>
            <Copy size={13} aria-hidden="true" />
            <span>Copy</span>
          </button>
        </div>
      </div>

      <div className="brief-sections">
        {BRIEF_SECTIONS.map(sec => {
        const val = brief[sec.key] ?? TBC_TEXT;
        const isTbc = val.trim() === '' || val.trim() === TBC_TEXT;
        const fieldId = `brief-field-${sec.key}`;
        return <div key={sec.key} className="brief-field">
              <div className="brief-field-header">
                <label htmlFor={fieldId} className="brief-field-label">
                  {sec.label}
                </label>
                {isTbc ? <span className="tbc-tag">To be confirmed</span> : <span className="confirmed-tag">Confirmed / Drafted</span>}
              </div>
              <textarea id={fieldId} className={`brief-textarea ${isTbc ? 'brief-textarea--tbc' : ''}`} rows={sec.rows} value={val} onChange={e => onChangeField(sec.key, e.target.value)} />
            </div>;
      })}
      </div>
    </div>;
}
