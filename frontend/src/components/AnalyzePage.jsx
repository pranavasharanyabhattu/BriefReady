import React from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, RotateCcw, X } from 'lucide-react';
import Hero from './Hero';
import RequestInput from './RequestInput';
export default function AnalyzePage({
  rawInput,
  inputMode,
  uploadedFile,
  isExtracting,
  extractError,
  isAnalyzing,
  errorMessage,
  activeSampleId,
  samples,
  hasExistingResults,
  onChangeMode,
  onChangeInput,
  onFileSelected,
  onRemoveFile,
  onDismissExtractError,
  onDismissError,
  onAnalyze,
  onClear,
  onSelectSample,
  onViewExistingResults
}) {
  const canRetry = !isAnalyzing && !isExtracting && rawInput.trim().length > 0;
  return <div className="page-transition page-analyze">
      <Hero />

      {hasExistingResults && !isAnalyzing && <div className="glass-card existing-results-banner" role="region" aria-label="Saved analysis results">
          <div className="existing-results-info">
            <CheckCircle2 size={18} className="existing-results-icon" aria-hidden="true" />
            <span>
              Your previous analysis remains open for this browser session. Edit below to re-analyze or return to your results.
            </span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onViewExistingResults} disabled={isExtracting}>
            <span>View Analysis Results</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>}

      <RequestInput value={rawInput} inputMode={inputMode} uploadedFile={uploadedFile} isExtracting={isExtracting} extractError={extractError} onChangeMode={onChangeMode} onChange={onChangeInput} onFileSelected={onFileSelected} onRemoveFile={onRemoveFile} onDismissExtractError={onDismissExtractError} onAnalyze={onAnalyze} onClear={onClear} onSelectSample={onSelectSample} isAnalyzing={isAnalyzing} activeSampleId={activeSampleId} samples={samples} />

      {errorMessage && <div className="alert-box alert-box--warning" role="alert">
          <AlertCircle size={18} style={{
        flexShrink: 0,
        marginTop: '2px'
      }} aria-hidden="true" />
          <div style={{
        flex: 1
      }}>
            <strong>Unable to analyze request</strong>
            <p style={{
          marginTop: '2px'
        }}>{errorMessage}</p>
          </div>
          {canRetry && <button type="button" className="btn btn-secondary btn-sm" onClick={onAnalyze}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Retry</span>
            </button>}
          <button type="button" className="btn-icon" onClick={onDismissError} aria-label="Dismiss error message" title="Dismiss">
            <X size={15} aria-hidden="true" />
          </button>
        </div>}

      {isAnalyzing && <div className="glass-card analyzing-card" role="status" aria-live="polite" aria-label="Analyzing project requirements">
          <div className="analyzing-spinner-wrap" aria-hidden="true">
            <Loader2 size={22} className="spin" />
          </div>
          <div className="analyzing-copy">
            <strong>Analyzing project requirements...</strong>
            <span>
              Auditing confirmed facts, ambiguous wording, and missing decisions.
              Navigating to Analysis Results once complete.
            </span>
            <div className="analyzing-progress-track" aria-hidden="true">
              <div className="analyzing-progress-bar" />
            </div>
          </div>
        </div>}
    </div>;
}
