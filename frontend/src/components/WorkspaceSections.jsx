import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckSquare, ChevronRight, FileEdit, Info, ListChecks, MessageCircleQuestion } from 'lucide-react';
import ReviewTab from './ReviewTab';
import BriefTab from './BriefTab';
import ChecklistTab from './ChecklistTab';
import QuestionsTab from './QuestionsTab';
import ExportSection from './ExportSection';
const STEPS = [{
  id: 'review',
  title: 'Review',
  subtitle: 'Confirmed quotes, ambiguous terms, and missing decisions',
  Icon: ListChecks,
  tone: 'indigo'
}, {
  id: 'brief',
  title: 'Review Brief',
  subtitle: 'Editable scope built strictly from confirmed details',
  Icon: FileEdit,
  tone: 'emerald'
}, {
  id: 'checklist',
  title: 'Checklist',
  subtitle: 'Deliverables, acceptance tracking, and completion progress',
  Icon: CheckSquare,
  tone: 'amber'
}, {
  id: 'questions',
  title: 'Questions',
  subtitle: 'Prioritised client questions from unclear and missing items',
  Icon: MessageCircleQuestion,
  tone: 'rose'
}];
export default function WorkspaceSections({
  analysis,
  brief,
  isBriefModified,
  checklist,
  questions,
  activeStep = 0,
  onChangeStep,
  reviewFilter,
  onChangeReviewFilter,
  activeFindingId,
  pulsedFindingId,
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
  const safeStep = Math.max(0, Math.min(STEPS.length - 1, activeStep));
  const prevStepRef = useRef(safeStep);
  const [direction, setDirection] = useState('forward');
  const stageRef = useRef(null);
  useEffect(() => {
    if (safeStep !== prevStepRef.current) {
      setDirection(safeStep > prevStepRef.current ? 'forward' : 'backward');
      prevStepRef.current = safeStep;
    }
  }, [safeStep]);
  const currentStep = STEPS[safeStep];
  const prevStep = safeStep > 0 ? STEPS[safeStep - 1] : null;
  const nextStep = safeStep < STEPS.length - 1 ? STEPS[safeStep + 1] : null;
  const goToStep = index => {
    if (index < 0 || index >= STEPS.length || index === safeStep) return;
    onChangeStep(index);
    requestAnimationFrame(() => {
      stageRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    });
  };
  const getStepBadge = stepId => {
    if (stepId === 'review') return `${analysis.counts.all}`;
    if (stepId === 'brief') return isBriefModified ? 'Edited' : 'Draft';
    if (stepId === 'checklist') return `${checklist.length}`;
    if (stepId === 'questions') return `${questions.length}`;
    return null;
  };
  const CurrentIcon = currentStep.Icon;
  return <div className="step-workspace" aria-label="Step-by-step analysis workspace">
      {}
      <nav className="glass-card stepper-bar" aria-label="Analysis workflow steps">
        <ol className="stepper-list">
          {STEPS.map((step, index) => {
          const isActive = index === safeStep;
          const isCompleted = index < safeStep;
          const StepIcon = step.Icon;
          const badge = getStepBadge(step.id);
          return <React.Fragment key={step.id}>
                <li className="stepper-item">
                  <button type="button" className={`stepper-node ${isActive ? 'stepper-node--active' : ''} ${isCompleted ? 'stepper-node--completed' : ''}`} onClick={() => goToStep(index)} aria-current={isActive ? 'step' : undefined}>
                    <span className="stepper-num" aria-hidden="true">
                      {isCompleted ? <Check size={13} /> : index + 1}
                    </span>
                    <StepIcon size={15} className="stepper-icon" aria-hidden="true" />
                    <span className="stepper-label">{step.title}</span>
                    {badge && <span className="stepper-badge">{badge}</span>}
                  </button>
                </li>

                {index < STEPS.length - 1 && <li className="stepper-connector" aria-hidden="true">
                    <ChevronRight size={16} />
                  </li>}
              </React.Fragment>;
        })}
        </ol>
      </nav>

      {}
      <section ref={stageRef} id={`section-${currentStep.id}`} className="glass-card step-stage-card" aria-labelledby={`heading-${currentStep.id}`}>
        <header className="step-stage-header">
          <div className="step-stage-heading">
            <span className={`section-icon section-icon--${currentStep.tone}`} aria-hidden="true">
              <CurrentIcon size={18} />
            </span>
            <div className="step-stage-titles">
              <div className="step-kicker-row">
                <span className="step-kicker">
                  Step {safeStep + 1} of {STEPS.length}
                </span>
                <span className="section-count-pill">
                  {getStepBadge(currentStep.id)}
                  {currentStep.id === 'review' && ' findings'}
                  {currentStep.id === 'checklist' && ' items'}
                  {currentStep.id === 'questions' && ' questions'}
                </span>
              </div>
              <h2 id={`heading-${currentStep.id}`} className="step-stage-title">
                {currentStep.title}
              </h2>
              <p className="step-stage-subtitle">{currentStep.subtitle}</p>
            </div>
          </div>

          <div className="step-header-arrows" aria-label="Step arrow controls">
            <button type="button" className="step-arrow-btn" onClick={() => goToStep(safeStep - 1)} disabled={!prevStep} aria-label={prevStep ? `Previous step: ${prevStep.title}` : 'No previous step'} title={prevStep ? `Back to ${prevStep.title}` : 'First step'}>
              <ArrowLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" className="step-arrow-btn step-arrow-btn--next" onClick={() => goToStep(safeStep + 1)} disabled={!nextStep} aria-label={nextStep ? `Next step: ${nextStep.title}` : 'Final step'} title={nextStep ? `Next: ${nextStep.title}` : 'Final step'}>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div key={currentStep.id} className={`step-stage-body ${direction === 'forward' ? 'step-panel--forward' : 'step-panel--backward'}`}>
          {currentStep.id === 'review' && <ReviewTab findings={analysis.findings} counts={analysis.counts} filter={reviewFilter} onChangeFilter={onChangeReviewFilter} activeFindingId={activeFindingId} pulsedFindingId={pulsedFindingId} onSelectFinding={onSelectFinding} onHoverFinding={onHoverFinding} />}

          {currentStep.id === 'brief' && <BriefTab brief={brief} isModified={isBriefModified} onChangeField={onChangeBriefField} onReset={onResetBrief} onCopy={onCopyBrief} onDownloadMarkdown={onDownloadBrief} />}

          {currentStep.id === 'checklist' && <ChecklistTab items={checklist} onToggleItem={onToggleChecklistItem} onEditItem={onEditChecklistItem} onDeleteItem={onDeleteChecklistItem} onAddItem={onAddChecklistItem} onCopyChecklist={onCopyChecklist} />}

          {currentStep.id === 'questions' && <>
              <QuestionsTab questions={questions} onEditQuestion={onEditQuestion} onDeleteQuestion={onDeleteQuestion} onMoveQuestion={onMoveQuestion} onCopyOne={onCopyQuestion} onCopyAll={onCopyAllQuestions} />
              <ExportSection onExport={onExportAnalysis} />
            </>}
        </div>

        {}
        <footer className="step-nav-footer">
          <button type="button" className="btn btn-secondary step-nav-btn" onClick={() => goToStep(safeStep - 1)} disabled={!prevStep}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>
              {prevStep ? `Previous: ${prevStep.title}` : 'Start of workflow'}
            </span>
          </button>

          <div className="step-dots" aria-hidden="true">
            {STEPS.map((s, idx) => <span key={s.id} className={`step-dot ${idx === safeStep ? 'step-dot--active' : ''} ${idx < safeStep ? 'step-dot--done' : ''}`} />)}
          </div>

          {nextStep ? <button type="button" className="btn btn-primary step-nav-btn" onClick={() => goToStep(safeStep + 1)}>
              <span>Next: {nextStep.title}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button> : <button type="button" className="btn btn-secondary step-nav-btn" disabled>
              <Check size={16} aria-hidden="true" />
              <span>Final step: Questions</span>
            </button>}
        </footer>
      </section>

      <div className="oversight-note" role="note">
        <Info size={15} aria-hidden="true" style={{
        flexShrink: 0
      }} />
        <span>
          This is a draft generated strictly from your text. Review and edit before
          sending to the client.
        </span>
      </div>
    </div>;
}
