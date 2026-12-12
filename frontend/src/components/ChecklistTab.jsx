import React, { useState } from 'react';
import { CheckSquare, Copy, Plus, Trash2 } from 'lucide-react';
import { TBC_TEXT } from '../lib/analyzer';
export default function ChecklistTab({
  items,
  onToggleItem,
  onEditItem,
  onDeleteItem,
  onAddItem,
  onCopyChecklist
}) {
  const [newText, setNewText] = useState('');
  const total = items.length;
  const completed = items.filter(item => item.checked).length;
  const pct = total > 0 ? Math.round(completed / total * 100) : 0;
  const handleAdd = e => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;
    onAddItem(trimmed);
    setNewText('');
  };
  return <div className="tab-content-stack">
      <div className="tab-toolbar tab-toolbar--compact">
        <span className="panel-hint">
          {completed}/{total} completed
        </span>
        <button type="button" className="btn btn-primary btn-xs" onClick={onCopyChecklist} disabled={items.length === 0}>
          <Copy size={13} aria-hidden="true" />
          <span>Copy</span>
        </button>
      </div>

      <div className="progress-card">
        <div className="progress-header">
          <span>Completion</span>
          <span className="progress-stats-value">{pct}%</span>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Deliverables checklist completion">
          <div className="progress-fill" style={{
          width: `${pct}%`
        }} />
        </div>
      </div>

      {items.length === 0 ? <div className="tab-empty-card">
          <CheckSquare size={20} aria-hidden="true" />
          <div>
            <strong>Checklist is empty</strong>
            <p className="panel-hint" style={{
          marginTop: '4px'
        }}>
              Add your first deliverable or acceptance check below.
            </p>
          </div>
        </div> : <div className="checklist-items">
          {items.map((item, idx) => {
        const isUnresolved = item.unresolved || item.text.includes(TBC_TEXT);
        return <div key={item.id} style={{
          animationDelay: `${Math.min(idx * 35, 210)}ms`
        }} className={`checklist-row ${isUnresolved ? 'checklist-row--tbc' : ''} ${item.checked ? 'checklist-row--done' : ''}`}>
                <input type="checkbox" className="checklist-checkbox" checked={item.checked} onChange={() => onToggleItem(item.id)} aria-label={`Mark "${item.text}" as ${item.checked ? 'incomplete' : 'complete'}`} />

                <div className="checklist-row-body">
                  <input type="text" className={`checklist-input ${item.checked ? 'checklist-input--done' : ''}`} value={item.text} onChange={e => onEditItem(item.id, e.target.value)} aria-label="Edit checklist item" />

                  {isUnresolved && <span className="tbc-tag tbc-tag--inline">
                      {TBC_TEXT}
                    </span>}
                </div>

                <button type="button" className="btn-icon btn-icon--danger" onClick={() => onDeleteItem(item.id)} aria-label={`Delete "${item.text}"`} title="Delete item">
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>;
      })}
        </div>}

      <form className="add-item-form" onSubmit={handleAdd}>
        <label htmlFor="new-checklist-item" className="sr-only">
          Add checklist item
        </label>
        <input id="new-checklist-item" type="text" className="text-input text-input--compact" value={newText} onChange={e => setNewText(e.target.value)} placeholder="Add deliverable or check..." />
        <button type="submit" className="btn btn-secondary btn-xs" disabled={!newText.trim()}>
          <Plus size={14} aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>
    </div>;
}
