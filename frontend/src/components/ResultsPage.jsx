import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, FileText, MessageSquareQuote, Sparkles } from 'lucide-react';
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
  onExportAnalysis
}) {
  const [showOriginal, setShowOriginal] = useState(false);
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
        </div>
      </div>

      <ReviewSummary counts={analysis.counts} onSelectStatus={handleStatusTileSelect} />

      {showOriginal && <div id="original-request-drawer" className="original-drawer">
          <OriginalRequestPanel segments={analysis.segments} activeFindingId={hoveredFindingId || pulsedFindingId} pulsedFindingId={pulsedFindingId} onSelectFinding={handleSelectFindingFromHighlight} onHoverFinding={onHoverFinding} onClose={() => setShowOriginal(false)} />
        </div>}

      <WorkspaceSections analysis={analysis} brief={brief} isBriefModified={isBriefModified} checklist={checklist} questions={questions} activeStep={activeStep} onChangeStep={onChangeStep} reviewFilter={reviewFilter} onChangeReviewFilter={onChangeReviewFilter} activeFindingId={hoveredFindingId || pulsedFindingId} pulsedFindingId={pulsedFindingId} onSelectFinding={handleSelectFindingFromCard} onHoverFinding={onHoverFinding} onChangeBriefField={onChangeBriefField} onResetBrief={onResetBrief} onCopyBrief={onCopyBrief} onDownloadBrief={onDownloadBrief} onToggleChecklistItem={onToggleChecklistItem} onEditChecklistItem={onEditChecklistItem} onDeleteChecklistItem={onDeleteChecklistItem} onAddChecklistItem={onAddChecklistItem} onCopyChecklist={onCopyChecklist} onEditQuestion={onEditQuestion} onDeleteQuestion={onDeleteQuestion} onMoveQuestion={onMoveQuestion} onCopyQuestion={onCopyQuestion} onCopyAllQuestions={onCopyAllQuestions} onExportAnalysis={onExportAnalysis} />
    </div>;
}
