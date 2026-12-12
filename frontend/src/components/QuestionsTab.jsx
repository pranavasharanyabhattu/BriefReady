import React from 'react';
import { ArrowDown, ArrowUp, Copy, MessageCircleQuestion, Send, Trash2 } from 'lucide-react';
export function formatQuestionsAsMessage(questions) {
  if (!questions.length) return '';
  const lines = ['Hi! Thanks for sharing the project details. To make sure we quote accurately and avoid any surprises, could you help clarify a few quick points?', '', ...questions.map((q, idx) => `${idx + 1}. ${q.text}`), '', 'Once we have these confirmed, I can lock in the final scope, timeline, and estimate!'];
  return lines.join('\n');
}
export default function QuestionsTab({
  questions,
  onEditQuestion,
  onDeleteQuestion,
  onMoveQuestion,
  onCopyOne,
  onCopyAll
}) {
  return <div className="tab-content-stack">
      <div className="tab-toolbar tab-toolbar--compact">
        <span className="panel-hint">
          {questions.length} {questions.length === 1 ? 'prompt' : 'prompts'} · edit or reorder
        </span>
        <button type="button" className="btn btn-primary btn-xs" onClick={onCopyAll} disabled={questions.length === 0} title="Copy all questions as a ready-to-send client message">
          <Send size={13} aria-hidden="true" />
          <span>Copy All</span>
        </button>
      </div>

      {questions.length === 0 ? <div className="tab-empty-card">
          <MessageCircleQuestion size={20} aria-hidden="true" />
          <div>
            <strong>No open questions remaining</strong>
            <p className="panel-hint" style={{
          marginTop: '4px'
        }}>
              All unclear or missing items have been addressed or removed.
            </p>
          </div>
        </div> : <div className="questions-list">
          {questions.map((q, index) => <article key={q.id} className="question-card" style={{
        animationDelay: `${Math.min(index * 40, 220)}ms`
      }}>
              <div className="question-header">
                <div className="question-meta">
                  <span className="question-index">#{index + 1}</span>
                  <span className={`priority-badge priority-badge--${q.priority}`}>
                    {q.priority} priority
                  </span>
                  <span className="question-reason">
                    {q.topic} · {q.reason}
                  </span>
                </div>

                <div className="question-actions">
                  <button type="button" className="btn-icon" onClick={() => onMoveQuestion(index, -1)} disabled={index === 0} aria-label={`Move question ${index + 1} up`} title="Move up">
                    <ArrowUp size={15} aria-hidden="true" />
                  </button>
                  <button type="button" className="btn-icon" onClick={() => onMoveQuestion(index, 1)} disabled={index === questions.length - 1} aria-label={`Move question ${index + 1} down`} title="Move down">
                    <ArrowDown size={15} aria-hidden="true" />
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onCopyOne(q.text)} aria-label={`Copy question ${index + 1}`}>
                    <Copy size={14} aria-hidden="true" />
                    <span>Copy</span>
                  </button>
                  <button type="button" className="btn-icon btn-icon--danger" onClick={() => onDeleteQuestion(q.id)} aria-label={`Delete question ${index + 1}`} title="Delete question">
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <label htmlFor={`question-edit-${q.id}`} className="sr-only">
                Edit question {index + 1}
              </label>
              <textarea id={`question-edit-${q.id}`} className="question-textarea" rows={2} value={q.text} onChange={e => onEditQuestion(q.id, e.target.value)} />
            </article>)}
        </div>}
    </div>;
}
