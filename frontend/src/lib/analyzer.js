export const TBC_TEXT = 'To be confirmed';
export const BRIEF_SECTIONS = [{
  key: 'project',
  label: 'Project',
  rows: 2
}, {
  key: 'scope',
  label: 'Scope (pages, screens, amounts)',
  rows: 3
}, {
  key: 'features',
  label: 'Features',
  rows: 3
}, {
  key: 'deadline',
  label: 'Deadline',
  rows: 2
}, {
  key: 'budget',
  label: 'Budget',
  rows: 2
}, {
  key: 'content',
  label: 'Content and responsibilities',
  rows: 3
}, {
  key: 'materials',
  label: 'Material the client already has',
  rows: 2
}, {
  key: 'reference',
  label: 'Style and references',
  rows: 2
}, {
  key: 'platform',
  label: 'Platform, technology and languages',
  rows: 2
}, {
  key: 'audience',
  label: 'Target audience',
  rows: 2
}, {
  key: 'revisions',
  label: 'Revisions',
  rows: 2
}, {
  key: 'hosting',
  label: 'Hosting and maintenance',
  rows: 2
}, {
  key: 'done',
  label: 'Definition of done',
  rows: 2
}];
export function validateRequestInput(rawText) {
  const text = (rawText || '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  const alphaWords = words.filter(word => /[a-zA-Z]{2,}/.test(word));
  if (!text) return {
    valid: false,
    message: 'Paste a client request to get started.'
  };
  if (text.length < 12 || alphaWords.length < 2) {
    return {
      valid: false,
      message: 'Paste a short sentence describing what the client wants.'
    };
  }
  return {
    valid: true
  };
}
export function buildHighlightSegments(text, findings) {
  const quoted = findings.filter(item => (item.status === 'confirmed' || item.status === 'unclear') && Number.isInteger(item.start)).slice().sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const segments = [];
  let cursor = 0;
  for (const item of quoted) {
    if (item.start < cursor || item.end > text.length) continue;
    if (item.start > cursor) segments.push({
      type: 'text',
      text: text.slice(cursor, item.start),
      key: `txt-${cursor}`
    });
    segments.push({
      type: 'mark',
      text: text.slice(item.start, item.end),
      findingId: item.id,
      status: item.status,
      label: item.label,
      key: `mark-${item.id}`
    });
    cursor = item.end;
  }
  if (cursor < text.length) segments.push({
    type: 'text',
    text: text.slice(cursor),
    key: `txt-${cursor}`
  });
  return segments;
}
