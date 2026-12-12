import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Download, FileDown, FileText, FileType, Loader2, PackageCheck } from 'lucide-react';
const EXPORT_CARDS = [{
  format: 'docx',
  title: 'Word Document',
  ext: '.docx',
  badge: 'Editable report',
  description: 'Formatted Word file with styled headings, status highlights, bullet points, and numbered questions.',
  buttonLabel: 'Download .docx',
  tone: 'indigo',
  Icon: FileText
}, {
  format: 'pdf',
  title: 'PDF Document',
  ext: '.pdf',
  badge: 'Client-ready',
  description: 'Clean, multi-page A4 report with finding counts, wrapped bullets, and page numbers.',
  buttonLabel: 'Download .pdf',
  tone: 'rose',
  Icon: FileDown
}, {
  format: 'txt',
  title: 'Plain Text',
  ext: '.txt',
  badge: 'Universal',
  description: 'Lightweight plain-text breakdown easy to paste into emails, Notion, Jira, or Slack.',
  buttonLabel: 'Download .txt',
  tone: 'emerald',
  Icon: FileType
}];
export default function ExportSection({
  onExport
}) {
  const [busyFormat, setBusyFormat] = useState(null);
  const [bundleFormat, setBundleFormat] = useState('pdf');
  const [statusFeedback, setStatusFeedback] = useState(null);
  const handleTriggerExport = async format => {
    if (busyFormat) return;
    setBusyFormat(format);
    setStatusFeedback(null);
    try {
      const result = await onExport(format);
      if (result?.ok) {
        setStatusFeedback({
          tone: 'success',
          message: `Exported ${result.filename} with your latest edits.`
        });
      } else {
        setStatusFeedback({
          tone: 'error',
          message: result?.error || 'Could not generate export file.'
        });
      }
    } catch (err) {
      setStatusFeedback({
        tone: 'error',
        message: err?.message || 'Export failed. Please try again.'
      });
    } finally {
      setBusyFormat(null);
    }
  };
  return <section className="export-section" aria-labelledby="export-analysis-heading">
      <div className="export-section-header">
        <div>
          <span className="export-kicker">Complete Package</span>
          <h3 id="export-analysis-heading" className="export-section-title">
            Export Analysis
          </h3>
          <p className="export-section-subtitle">
            Download your complete report with the original request, findings,
            edited Brief, Checklist progress, and Questions — generated 100% in
            your browser.
          </p>
        </div>

        <div className="export-onefile-box">
          <div className="export-onefile-label">
            <PackageCheck size={16} aria-hidden="true" />
            <span>Complete analysis in one file:</span>
          </div>
          <div className="export-onefile-controls">
            <label htmlFor="complete-export-format" className="sr-only">
              Select complete analysis format
            </label>
            <select id="complete-export-format" className="export-format-select" value={bundleFormat} onChange={e => setBundleFormat(e.target.value)} disabled={Boolean(busyFormat)}>
              <option value="pdf">PDF (.pdf)</option>
              <option value="docx">Word (.docx)</option>
              <option value="txt">Text (.txt)</option>
            </select>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTriggerExport(bundleFormat)} disabled={Boolean(busyFormat)}>
              {busyFormat === bundleFormat ? <>
                  <Loader2 size={14} className="spin" aria-hidden="true" />
                  <span>Generating...</span>
                </> : <>
                  <Download size={14} aria-hidden="true" />
                  <span>Download Complete Analysis</span>
                </>}
            </button>
          </div>
        </div>
      </div>

      <div className="export-cards-grid">
        {EXPORT_CARDS.map(card => {
        const Icon = card.Icon;
        const isBusy = busyFormat === card.format;
        return <article key={card.format} className="export-card">
              <div className="export-card-top">
                <span className={`export-card-icon export-card-icon--${card.tone}`} aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="export-card-badge">{card.badge}</span>
              </div>

              <div className="export-card-body">
                <h4 className="export-card-title">
                  {card.title}{' '}
                  <span className="export-card-ext">({card.ext})</span>
                </h4>
                <p className="export-card-desc">{card.description}</p>
              </div>

              <button type="button" className="btn btn-secondary btn-sm export-card-btn" onClick={() => handleTriggerExport(card.format)} disabled={Boolean(busyFormat)}>
                {isBusy ? <>
                    <Loader2 size={14} className="spin" aria-hidden="true" />
                    <span>Exporting {card.ext}...</span>
                  </> : <>
                    <Download size={14} aria-hidden="true" />
                    <span>{card.buttonLabel}</span>
                  </>}
              </button>
            </article>;
      })}
      </div>

      {statusFeedback && <div className={`export-feedback export-feedback--${statusFeedback.tone}`} role={statusFeedback.tone === 'error' ? 'alert' : 'status'} aria-live="polite">
          {statusFeedback.tone === 'success' ? <CheckCircle2 size={16} aria-hidden="true" /> : <AlertCircle size={16} aria-hidden="true" />}
          <span>{statusFeedback.message}</span>
        </div>}
    </section>;
}
