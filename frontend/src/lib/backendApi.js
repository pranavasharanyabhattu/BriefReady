import { buildHighlightSegments } from './analyzer';
export async function fetchSamples() {
  const response = await fetch('/api/samples');
  if (!response.ok) throw new Error('Could not load examples from the BriefReady service.');
  const samples = await response.json();
  return samples.map((sample, index) => ({
    id: `server-sample-${index + 1}`,
    label: sample.title,
    text: sample.text
  }));
}
export async function analyzeWithBackend(text) {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'The analysis service could not complete this request. Please try again.');
  const findings = data.findings.map(item => ({
    id: item.id,
    status: item.label,
    category: item.category.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase()),
    label: item.title,
    quote: item.quote || null,
    start: item.start,
    end: item.end,
    note: item.reason || (item.label === 'missing' ? 'This decision is not settled in the request.' : ''),
    ruleKey: item.decision || item.category
  }));
  const generatedBrief = Object.fromEntries(data.brief.map(item => [item.key, item.value]));
  return {
    ok: true,
    originalText: data.original,
    findings,
    counts: {
      ...data.counts,
      all: data.findings.length
    },
    segments: buildHighlightSegments(data.original, findings),
    generatedBrief,
    generatedChecklist: data.checklist.map((item, i) => ({
      id: `chk-${i + 1}`,
      text: item.text,
      checked: false,
      unresolved: item.kind === 'tbc'
    })),
    generatedQuestions: data.questions.map((q, i) => ({
      id: q.id || `q-${i + 1}`,
      priority: q.priority === 'high' ? 'High' : q.priority === 'low' ? 'Low' : 'Medium',
      topic: 'Clarify project scope',
      reason: 'Client decision',
      text: q.text
    }))
  };
}
