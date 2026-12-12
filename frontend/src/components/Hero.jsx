import React from 'react';
import { Sparkles, ShieldCheck, Lock } from 'lucide-react';
export default function Hero() {
  return <section className="hero" id="top" aria-labelledby="hero-heading">
      <div className="hero-eyebrow">
        <Sparkles size={13} aria-hidden="true" />
        <span>Zero assumptions · Fact vs. ambiguity audit</span>
      </div>
      <h1 id="hero-heading" className="hero-title">
        Turn vague requests into{' '}
        <span className="hero-title-accent">clear briefs</span>
      </h1>
      <p className="hero-subtitle">
        Paste a client email, chat message, or upload a document. BriefReady
        separates what is <strong>confirmed</strong> from what is{' '}
        <strong>unclear</strong> or <strong>missing</strong>, then generates your
        review, brief, checklist, and client questions.
      </p>

      <div className="trust-banner" role="note" aria-label="Review and privacy details">
        <div className="trust-banner-item">
          <ShieldCheck size={16} className="trust-banner-icon" aria-hidden="true" />
          <span>
            <strong>No requirements are inferred.</strong> Confirmed and unclear items quote the request;
            gaps stay marked for the client.
          </span>
        </div>
        <div className="privacy-note-inline">
          <Lock size={13} aria-hidden="true" />
          <span>Request text is analyzed by this BriefReady server and is not saved.</span>
        </div>
      </div>
    </section>;
}
