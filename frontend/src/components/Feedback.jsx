import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
export default function Feedback() {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');
  async function submitFeedback(event) {
    event.preventDefault();
    if (!rating) {
      setMessage('Choose a rating from 1 to 5 first.');
      return;
    }
    setState('sending');
    setMessage('');
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          rating,
          comment
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || 'Feedback could not be saved right now.');
      setState('sent');
    } catch (error) {
      setState('idle');
      setMessage(error.message || 'Feedback could not be sent.');
    }
  }
  return <section className="glass-card feedback-card" aria-labelledby="feedback-heading">
      {state === 'sent' ? <p className="feedback-thanks" role="status"><CheckCircle2 size={18} /> Thanks—your feedback was saved.</p> : <form onSubmit={submitFeedback}>
          <h2 id="feedback-heading">How useful was this review?</h2>
          <p className="feedback-hint">Your rating helps us improve the review. Only this feedback is saved.</p>
          <div className="feedback-ratings" role="group" aria-label="Rate this review from 1 to 5">
            {[1, 2, 3, 4, 5].map(value => <button key={value} type="button" className={`btn btn-sm ${rating === value ? 'btn-primary' : 'btn-secondary'}`} aria-pressed={rating === value} onClick={() => setRating(value)}>{value}</button>)}
          </div>
          <label className="feedback-label" htmlFor="feedback-comment">Comment (optional)</label>
          <textarea id="feedback-comment" maxLength={1000} rows={3} value={comment} onChange={event => setComment(event.target.value)} />
          <div className="feedback-actions">
            <button className="btn btn-primary btn-sm" type="submit" disabled={state === 'sending'}><Send size={14} /> {state === 'sending' ? 'Sending…' : 'Send feedback'}</button>
            {message && <span role="status" className="feedback-message">{message}</span>}
          </div>
        </form>}
    </section>;
}
