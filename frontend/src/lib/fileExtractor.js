const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const SUPPORTED_FILE_TYPES = {
  pdf: {
    kind: 'pdf',
    label: 'PDF',
    accept: '.pdf,application/pdf',
    extensions: ['.pdf']
  },
  docx: {
    kind: 'docx',
    label: 'Word (.docx)',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extensions: ['.docx']
  },
  txt: {
    kind: 'txt',
    label: 'Text (.txt)',
    accept: '.txt,text/plain',
    extensions: ['.txt']
  }
};
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}
export function detectFileKind(file) {
  if (!file || !file.name) return null;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf';
  if (lower.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return 'docx';
  }
  if (lower.endsWith('.txt') || file.type === 'text/plain') return 'txt';
  if (lower.endsWith('.doc')) return 'legacy-doc';
  return null;
}
function normalizeExtractedText(raw) {
  return (raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
async function extractPdfText(file) {
  const [pdfjsLib, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = worker.default;
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    isEvalSupported: false
  });
  const pdf = await loadingTask.promise;
  const pageTexts = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    let currentLineY = null;
    let lineParts = [];
    const lines = [];
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const textChunk = item.str;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (currentLineY !== null && y !== null && Math.abs(y - currentLineY) > 3) {
        const joinedLine = lineParts.join(' ').replace(/\s+/g, ' ').trim();
        if (joinedLine) lines.push(joinedLine);
        lineParts = [];
      }
      if (textChunk.trim()) {
        lineParts.push(textChunk.trim());
      } else if (item.hasEOL) {
        const joinedLine = lineParts.join(' ').replace(/\s+/g, ' ').trim();
        if (joinedLine) lines.push(joinedLine);
        lineParts = [];
      }
      if (y !== null) currentLineY = y;
    }
    const tailLine = lineParts.join(' ').replace(/\s+/g, ' ').trim();
    if (tailLine) lines.push(tailLine);
    if (lines.length > 0) {
      pageTexts.push(lines.join('\n'));
    }
  }
  return {
    text: normalizeExtractedText(pageTexts.join('\n\n')),
    pageCount: pdf.numPages
  };
}
async function extractDocxText(file) {
  const mammothModule = await import('mammoth/mammoth.browser.js');
  const mammoth = mammothModule.default || mammothModule;
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({
    arrayBuffer
  });
  return {
    text: normalizeExtractedText(result?.value || ''),
    pageCount: null
  };
}
async function extractTxtText(file) {
  const raw = await file.text();
  return {
    text: normalizeExtractedText(raw),
    pageCount: null
  };
}
export async function extractTextFromFile(file, expectedKind = null) {
  if (!file) {
    return {
      ok: false,
      error: 'No file was selected.'
    };
  }
  const detectedKind = detectFileKind(file);
  if (detectedKind === 'legacy-doc') {
    return {
      ok: false,
      error: 'Legacy .doc binary files are not supported. Please save as .docx, .pdf, or .txt and try again.'
    };
  }
  if (!detectedKind) {
    return {
      ok: false,
      error: 'Unsupported file type. Please upload a .pdf, .docx, or .txt document.'
    };
  }
  if (expectedKind && expectedKind !== detectedKind) {}
  if (file.size === 0) {
    return {
      ok: false,
      error: `"${file.name}" is empty (0 bytes). Please choose a document that contains text.`
    };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" exceeds the 10 MB limit (${formatFileSize(file.size)}).`
    };
  }
  try {
    let extracted;
    if (detectedKind === 'pdf') {
      extracted = await extractPdfText(file);
    } else if (detectedKind === 'docx') {
      extracted = await extractDocxText(file);
    } else {
      extracted = await extractTxtText(file);
    }
    if (!extracted.text) {
      return {
        ok: false,
        error: detectedKind === 'pdf' ? `No selectable text was found in "${file.name}". If it is a scanned image-only PDF, paste the text manually.` : `"${file.name}" appears to have no readable text content.`
      };
    }
    return {
      ok: true,
      text: extracted.text,
      meta: {
        name: file.name,
        size: file.size,
        formattedSize: formatFileSize(file.size),
        kind: detectedKind,
        pageCount: extracted.pageCount
      }
    };
  } catch (err) {
    const rawMsg = err?.message || '';
    const isPasswordPdf = detectedKind === 'pdf' && /password|encrypted/i.test(rawMsg);
    return {
      ok: false,
      error: isPasswordPdf ? `"${file.name}" is password-protected. Please unlock it or paste the text directly.` : `Could not read "${file.name}". The file may be corrupted or not a valid ${detectedKind.toUpperCase()} document.`
    };
  }
}
