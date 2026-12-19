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
  return normalizeAnalysis(response);
}
export async function analyzeClientReply(reply, questions) {
  const response = await fetch('/api/answers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reply, questions: questions.map(q => ({ id: String(q.id), decision: q.decision || null, text: q.text || '' })) })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(response.status === 422 ? 'Paste the client reply first (up to 6000 characters).' : typeof data.detail === 'string' ? data.detail : 'The reply could not be processed. Please try again.');
  }
  return data;
}
async function normalizeAnalysis(response) {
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
      decision: q.decision || null,
      topic: 'Clarify project scope',
      reason: 'Client decision',
      text: q.text
    }))
  };
}

export async function saveBrief(payload) {
  const response = await fetch('/api/briefs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payload }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || 'Brief could not be saved.');
  return data.token;
}

export async function loadBrief(token) {
  const response = await fetch(`/api/briefs/${encodeURIComponent(token)}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || 'Saved brief could not be loaded.');
  return data;
}

export async function updateBrief(token, payload) {
  const response = await fetch(`/api/briefs/${encodeURIComponent(token)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payload }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || 'Brief could not be updated.');
}

export async function deleteBrief(token) {
  const response = await fetch(`/api/briefs/${encodeURIComponent(token)}`, { method: 'DELETE' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || 'Brief could not be deleted.');
}
