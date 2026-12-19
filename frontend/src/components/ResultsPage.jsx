import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, FileText, MessageSquareQuote, Sparkles, Save, MessageCircleReply } from 'lucide-react';
import ReviewSummary from './ReviewSummary';
import OriginalRequestPanel from './OriginalRequestPanel';
import WorkspaceSections from './WorkspaceSections';
export default function ResultsPage({
  analysis,
  brief,
  isBriefModified,
  checklist,
  questions,
  uploadedFile,
  activeSampleLabel,
  activeStep,
  onChangeStep,
  reviewFilter,
  hoveredFindingId,
  pulsedFindingId,
  onBackToAnalyze,
  onChangeReviewFilter,
  onSelectStatus,
  onSelectFinding,
  onHoverFinding,
  onChangeBriefField,
  onResetBrief,
  onCopyBrief,
  onDownloadBrief,
  onToggleChecklistItem,
  onEditChecklistItem,
  onDeleteChecklistItem,
  onAddChecklistItem,
  onCopyChecklist,
  onEditQuestion,
  onDeleteQuestion,
  onMoveQuestion,
  onCopyQuestion,
  onCopyAllQuestions,
  onExportAnalysis,
  onSaveBrief, onClientReply, onDeleteBrief, savedUrl, isSaving, isReplying, saveError, unmatched = [], lastApplied = [], onDismissUnmatched
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [showReply, setShowReply] = useState(false);
  const sourceLabel = uploadedFile ? `${uploadedFile.name} (${uploadedFile.formattedSize})` : activeSampleLabel ? `Sample: ${activeSampleLabel}` : `${analysis.originalText.length.toLocaleString()} characters pasted`;
  const highlightCount = analysis.segments.filter(s => s.type === 'mark').length;
  useEffect(() => {
    setShowOriginal(false);
  }, [analysis]);
  const handleStatusTileSelect = statusKey => {
    onSelectStatus(statusKey);
    requestAnimationFrame(() => {
      document.getElementById('section-review')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'start'
      });
    });
  };
  const handleSelectFindingFromCard = id => {
    setShowOriginal(true);
    onSelectFinding(id, 'finding');
  };
  const handleSelectFindingFromHighlight = id => {
    onSelectFinding(id, 'highlight');
    requestAnimationFrame(() => {
      document.getElementById('section-review')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'start'
      });
    });
  };
  return <div className="page-transition page-results">
      <div className="glass-card results-topbar">
        <div className="results-topbar-left">
          <button type="button" className="btn btn-secondary btn-sm back-btn" onClick={onBackToAnalyze}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Analyze Request</span>
          </button>

          <div className="results-heading-block">
            <h1 className="results-page-title">Analysis Results</h1>
            <p className="results-page-subtitle">
              Step-by-step scope workflow: Review → Review Brief → Checklist →
              Questions
            </p>
          </div>
        </div>

        <div className="results-topbar-right">
          <div className="results-source-pill" title={sourceLabel}>
            {uploadedFile ? <FileText size={14} aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
            <span className="results-source-text">{sourceLabel}</span>
          </div>

          <button type="button" className={`btn btn-sm ${showOriginal ? 'btn-primary' : 'btn-secondary'} original-toggle-btn`} onClick={() => setShowOriginal(prev => !prev)} aria-expanded={showOriginal} aria-controls="original-request-drawer">
            <MessageSquareQuote size={14} aria-hidden="true" />
            <span>Original Request</span>
            <span className="toggle-badge">{highlightCount}</span>
            {showOriginal ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onSaveBrief} disabled={isSaving}><Save size={14} />{isSaving ? 'Saving…' : savedUrl ? 'Save changes' : 'Save brief'}</button>
          {savedUrl && <button type="button" className="btn btn-ghost btn-sm" onClick={onDeleteBrief}>Delete saved brief</button>}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowReply(v => !v)}><MessageCircleReply size={14} />Client reply</button>
        </div>
      </div>

      {(savedUrl || saveError || showReply || unmatched.length > 0) && <section className="glass-card saved-brief-panel" aria-label="Brief saving and client answers">
        {savedUrl && <p>Private brief link: <a href={savedUrl}>{savedUrl}</a> <button type="button" className="btn btn-ghost btn-xs" onClick={() => navigator.clipboard?.writeText(savedUrl)}>Copy link</button></p>}
        {saveError && <p role="alert">{saveError}</p>}
        {lastApplied.length > 0 && <div className="reply-summary" role="status">
          <strong>Updated from the client's reply</strong>
          <ul>{lastApplied.map(item => <li key={item.decision}>{item.label}: {item.value}</li>)}</ul>
        </div>}
        {unmatched.length > 0 && <div className="reply-unmatched" aria-label="Answers to review">
          <strong>Answers that need your review ({unmatched.length})</strong>
          <ul>{unmatched.map(item => <li key={item.id}>
            <span className="reply-unmatched-text">“{item.text}”</span>
            <span className="reply-unmatched-reason">{item.reason}</span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => onDismissUnmatched(item.id)}>Dismiss</button>
          </li>)}</ul>
        </div>}
        {showReply && <form onSubmit={async event => { event.preventDefault(); if (await onClientReply(replyText)) setReplyText(''); }}>
          <label htmlFor="client-reply">Paste the client's reply</label>
          <textarea id="client-reply" value={replyText} onChange={event => setReplyText(event.target.value)} maxLength={6000} rows={4} placeholder="Paste the client's answer to your questions" />
          <button type="submit" className="btn btn-primary btn-sm" disabled={isReplying || !replyText.trim()}>{isReplying ? 'Updating brief…' : 'Update brief from reply'}</button>
        </form>}
      </section>}

      <ReviewSummary counts={analysis.counts} onSelectStatus={handleStatusTileSelect} />

      {showOriginal && <div id="original-request-drawer" className="original-drawer">
          <OriginalRequestPanel segments={analysis.segments} activeFindingId={hoveredFindingId || pulsedFindingId} pulsedFindingId={pulsedFindingId} onSelectFinding={handleSelectFindingFromHighlight} onHoverFinding={onHoverFinding} onClose={() => setShowOriginal(false)} />
        </div>}

      <WorkspaceSections analysis={analysis} brief={brief} isBriefModified={isBriefModified} checklist={checklist} questions={questions} activeStep={activeStep} onChangeStep={onChangeStep} reviewFilter={reviewFilter} onChangeReviewFilter={onChangeReviewFilter} activeFindingId={hoveredFindingId || pulsedFindingId} pulsedFindingId={pulsedFindingId} onSelectFinding={handleSelectFindingFromCard} onHoverFinding={onHoverFinding} onChangeBriefField={onChangeBriefField} onResetBrief={onResetBrief} onCopyBrief={onCopyBrief} onDownloadBrief={onDownloadBrief} onToggleChecklistItem={onToggleChecklistItem} onEditChecklistItem={onEditChecklistItem} onDeleteChecklistItem={onDeleteChecklistItem} onAddChecklistItem={onAddChecklistItem} onCopyChecklist={onCopyChecklist} onEditQuestion={onEditQuestion} onDeleteQuestion={onDeleteQuestion} onMoveQuestion={onMoveQuestion} onCopyQuestion={onCopyQuestion} onCopyAllQuestions={onCopyAllQuestions} onExportAnalysis={onExportAnalysis} />
    </div>;
}
