import React, { useRef } from 'react';
import { FileText, FileType, FileSpreadsheet, ClipboardPaste, Loader2, Sparkles, Trash2, PencilLine } from 'lucide-react';
import FileDropzone from './FileDropzone';
export const INPUT_MODES = [{
  id: 'paste',
  label: 'Paste Text',
  shortLabel: 'Paste',
  Icon: ClipboardPaste
}, {
  id: 'pdf',
  label: 'Upload PDF',
  shortLabel: 'PDF',
  Icon: FileType
}, {
  id: 'docx',
  label: 'Upload Word (.docx)',
  shortLabel: 'Word (.docx)',
  Icon: FileSpreadsheet
}, {
  id: 'txt',
  label: 'Upload Text (.txt)',
  shortLabel: 'Text (.txt)',
  Icon: FileText
}];
export default function RequestInput({
  value,
  inputMode,
  uploadedFile,
  isExtracting,
  extractError,
  onChangeMode,
  onChange,
  onFileSelected,
  onRemoveFile,
  onDismissExtractError,
  onAnalyze,
  onClear,
  onSelectSample,
  isAnalyzing,
  activeSampleId,
  samples
}) {
  const modeTabRefs = useRef([]);
  const charCount = value.length;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const isEmpty = value.trim().length === 0;
  const isBusy = isAnalyzing || isExtracting;
  const isUploadMode = inputMode !== 'paste';
  const showTextarea = !isUploadMode || Boolean(uploadedFile) || !isEmpty;
  const handleSubmit = e => {
    e.preventDefault();
    if (!isEmpty && !isBusy) {
      onAnalyze();
    }
  };
  const handleTextareaKeyDown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isEmpty && !isBusy) {
      e.preventDefault();
      onAnalyze();
    }
  };
  const handleModeKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % INPUT_MODES.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + INPUT_MODES.length) % INPUT_MODES.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = INPUT_MODES.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      onChangeMode(INPUT_MODES[nextIdx].id);
      modeTabRefs.current[nextIdx]?.focus();
    }
  };
  return <section className="glass-card composer-card" aria-labelledby="composer-heading">
      <div className="composer-header">
        <div className="composer-heading-group">
          <h2 id="composer-heading" className="composer-label">
            <FileText size={18} aria-hidden="true" />
            <span>Client requirements input</span>
          </h2>
          <p className="composer-subhint">
            Paste text or drop a PDF, Word (.docx), or Text (.txt) document
          </p>
        </div>

        <div className="samples-row" role="group" aria-label="Sample client requests">
          <span className="samples-label">Try a sample:</span>
          {samples.map(sample => <button key={sample.id} type="button" className={`sample-chip ${activeSampleId === sample.id ? 'sample-chip--active' : ''}`} onClick={() => onSelectSample(sample)} disabled={isBusy}>
              {sample.label}
            </button>)}
        </div>
      </div>

      {}
      <div className="input-mode-tabs" role="tablist" aria-label="Choose how to provide project requirements">
        {INPUT_MODES.map((mode, idx) => {
        const isSelected = inputMode === mode.id;
        const Icon = mode.Icon;
        return <button key={mode.id} ref={el => {
          modeTabRefs.current[idx] = el;
        }} type="button" role="tab" id={`input-tab-${mode.id}`} aria-selected={isSelected} aria-controls={`input-panel-${mode.id}`} tabIndex={isSelected ? 0 : -1} className={`input-mode-tab ${isSelected ? 'input-mode-tab--active' : ''}`} onClick={() => onChangeMode(mode.id)} onKeyDown={e => handleModeKeyDown(e, idx)} disabled={isExtracting}>
              <Icon size={15} aria-hidden="true" />
              <span className="input-mode-label-full">{mode.label}</span>
              <span className="input-mode-label-short">{mode.shortLabel}</span>
            </button>;
      })}
      </div>

      <form onSubmit={handleSubmit} role="tabpanel" id={`input-panel-${inputMode}`} aria-labelledby={`input-tab-${inputMode}`} className="composer-form">
        {isUploadMode && <FileDropzone mode={inputMode} uploadedFile={uploadedFile} isExtracting={isExtracting} extractError={extractError} onFileSelected={onFileSelected} onRemoveFile={onRemoveFile} onDismissError={onDismissExtractError} disabled={isAnalyzing} />}

        {showTextarea && <div className="textarea-wrap">
            {isUploadMode && <div className="preview-header">
                <label htmlFor="client-request-input" className="preview-label">
                  <PencilLine size={14} aria-hidden="true" />
                  <span>
                    {uploadedFile ? 'Extracted text preview (editable before analysis)' : 'Request text'}
                  </span>
                </label>
                <span className="preview-hint">
                  You can refine or trim extracted text before running analysis
                </span>
              </div>}

            <textarea id="client-request-input" className={`request-textarea ${isUploadMode ? 'request-textarea--preview' : ''}`} value={value} onChange={e => onChange(e.target.value)} onKeyDown={handleTextareaKeyDown} placeholder={isUploadMode ? 'Extracted document text will appear here for editing...' : 'Paste an email, Slack message, or brief note here (e.g., "Build a modern website quickly")...'} rows={isUploadMode ? 7 : 5} aria-label={isUploadMode ? 'Extracted text preview' : 'Client request text'} aria-describedby="request-char-count request-privacy-hint" />
          </div>}

        <div className="composer-footer">
          <div className="composer-meta">
            <span id="request-char-count" className="char-counter">
              {charCount.toLocaleString()} {charCount === 1 ? 'character' : 'characters'} ·{' '}
              {wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span id="request-privacy-hint" className="privacy-note-inline">
              Rule-based server analysis · Request text is not saved · Ctrl+Enter to analyze
            </span>
          </div>

          <div className="composer-buttons">
            <button type="button" className="btn btn-secondary" onClick={onClear} disabled={isEmpty && !uploadedFile || isBusy}>
              <Trash2 size={16} aria-hidden="true" />
              <span>Clear</span>
            </button>
            <button type="submit" className="btn btn-primary" disabled={isEmpty || isBusy}>
              {isExtracting ? <>
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                  <span>Extracting...</span>
                </> : isAnalyzing ? <>
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                  <span>Analyzing...</span>
                </> : <>
                  <Sparkles size={16} aria-hidden="true" />
                  <span>Analyze Request</span>
                </>}
            </button>
          </div>
        </div>
      </form>
    </section>;
}
