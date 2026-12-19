import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import AnalyzePage from './components/AnalyzePage';
import ResultsPage from './components/ResultsPage';
import { BRIEF_SECTIONS, formatBriefAsMarkdown } from './components/BriefTab';
import { formatQuestionsAsMessage } from './components/QuestionsTab';
import { buildExportFilename, generateDocxExport, generatePdfExport, generateTextExport, triggerBrowserDownload } from './lib/exporter';
import Toast from './components/Toast';
import Footer from './components/Footer';
import { SAMPLE_REQUESTS } from './data/samples';
import { validateRequestInput } from './lib/analyzer';
import { analyzeWithBackend, analyzeClientReply, fetchSamples, saveBrief as saveBriefRequest, loadBrief, updateBrief as updateBriefRequest, deleteBrief as deleteBriefRequest } from './lib/backendApi';
import { extractTextFromFile } from './lib/fileExtractor';
import Feedback from './components/Feedback';
import { clearWorkspaceState, loadThemePreference, saveThemePreference } from './lib/storage';
const VALID_INPUT_MODES = new Set(['pdf', 'docx', 'txt']);
function isResultsHash() {
  return typeof window !== 'undefined' && window.location.hash === '#/results';
}
export default function App() {
  const [theme, setTheme] = useState(() => loadThemePreference());
  const [samples, setSamples] = useState(SAMPLE_REQUESTS);
  const [currentPage, setCurrentPage] = useState('input');
  const [rawInput, setRawInput] = useState('');
  const [inputMode, setInputMode] = useState('paste');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [activeSampleId, setActiveSampleId] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [brief, setBrief] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [activeStep, setActiveStep] = useState(0);
  const [reviewFilter, setReviewFilter] = useState('all');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState(null);
  const [savedToken, setSavedToken] = useState(null);
  const [saving, setSaving] = useState(false);
  const [replying, setReplying] = useState(false);
  const [unmatched, setUnmatched] = useState([]);
  const [lastApplied, setLastApplied] = useState([]);
  const [saveError, setSaveError] = useState('');
  const [hoveredFindingId, setHoveredFindingId] = useState(null);
  const [pulsedFindingId, setPulsedFindingId] = useState(null);
  const isAnalyzingRef = useRef(false);
  const analyzeTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const pulseTimerRef = useRef(null);
  const savedUrl = savedToken ? `${window.location.origin}/#/saved/${savedToken}` : '';
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveThemePreference(theme);
  }, [theme]);
  useEffect(() => {
    fetchSamples().then(items => {
      if (items.length) setSamples(items);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    const restoreSaved = async token => {
      try {
        const payload = await loadBrief(token);
        setAnalysis(payload.analysis);
        setBrief(payload.brief);
        setChecklist(payload.checklist || []);
        setQuestions(payload.questions || []);
        setUnmatched(payload.unmatched || []);
        setLastApplied([]);
        setSavedToken(token);
        setCurrentPage('results');
        window.history.replaceState(null, '', `#/saved/${token}`);
      } catch (error) {
        setSaveError(error.message);
        window.history.replaceState(null, '', '#/');
        setCurrentPage('input');
      }
    };
    const handleRouteSync = () => {
      const savedMatch = window.location.hash.match(/^#\/saved\/([A-Za-z0-9_-]{40,50})$/);
      if (savedMatch) {
        restoreSaved(savedMatch[1]);
        return;
      }
      if (isResultsHash()) {
        if (analysis && brief) {
          setCurrentPage('results');
        } else {
          window.history.replaceState(null, '', '#/');
          setCurrentPage('input');
        }
      } else {
        setCurrentPage('input');
      }
    };
    handleRouteSync();
    window.addEventListener('hashchange', handleRouteSync);
    window.addEventListener('popstate', handleRouteSync);
    return () => {
      window.removeEventListener('hashchange', handleRouteSync);
      window.removeEventListener('popstate', handleRouteSync);
    };
  }, [analysis, brief]);
  useEffect(() => {
    return () => {
      clearTimeout(analyzeTimerRef.current);
      clearTimeout(toastTimerRef.current);
      clearTimeout(pulseTimerRef.current);
    };
  }, []);
  const navigateToPage = useCallback((page, {
    replace = false
  } = {}) => {
    const targetHash = page === 'results' ? '#/results' : '#/';
    if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
      if (replace) {
        window.history.replaceState(null, '', targetHash);
      } else {
        window.history.pushState(null, '', targetHash);
      }
    }
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  }, []);
  const showToast = useCallback((message = 'Copied!', tone = 'success') => {
    setToast({
      message,
      tone
    });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);
  const copyToClipboard = useCallback(async (text, successMsg = 'Copied to clipboard!') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      showToast(successMsg, 'success');
    } catch {
      showToast('Copy failed — please select and copy manually', 'error');
    }
  }, [showToast]);
  const runAnalysis = useCallback(textToAnalyze => {
    if (isAnalyzingRef.current || isExtracting) {
      return;
    }
    const preCheck = validateRequestInput(textToAnalyze);
    if (!preCheck.valid) {
      setErrorMessage(preCheck.message);
      setLiveStatus(preCheck.message);
      return;
    }
    isAnalyzingRef.current = true;
    setErrorMessage('');
    setIsAnalyzing(true);
    setLiveStatus('Analyzing request with the BriefReady service...');
    clearTimeout(analyzeTimerRef.current);
    analyzeTimerRef.current = setTimeout(async () => {
      let result;
      try {
        result = await analyzeWithBackend(textToAnalyze);
      } catch (err) {
        isAnalyzingRef.current = false;
        setIsAnalyzing(false);
        const fallbackMsg = err?.message || 'An unexpected error occurred while analyzing your request. Please try again.';
        setErrorMessage(fallbackMsg);
        setLiveStatus(fallbackMsg);
        showToast('Analysis failed — please try again', 'error');
        return;
      }
      isAnalyzingRef.current = false;
      setIsAnalyzing(false);
      if (!result?.ok) {
        const msg = result?.error?.message || 'Unable to complete analysis. Please review your request and retry.';
        setErrorMessage(msg);
        setLiveStatus(msg);
        return;
      }
      setAnalysis(result);
      setSavedToken(null);
      setSaveError('');
      setUnmatched([]);
      setLastApplied([]);
      setBrief({
        ...result.generatedBrief
      });
      setChecklist(result.generatedChecklist.map(item => ({
        ...item
      })));
      setQuestions(result.generatedQuestions.map(q => ({
        ...q
      })));
      setActiveStep(0);
      setReviewFilter('all');
      setHoveredFindingId(null);
      setPulsedFindingId(null);
      setLiveStatus('Analysis complete. Review confirmed, unclear, and missing items before sending the draft.');
      navigateToPage('results');
      showToast('Analysis complete', 'success');
    }, 450);
  }, [isExtracting, navigateToPage, showToast]);
  const handleInputChange = nextText => {
    setRawInput(nextText);
    setActiveSampleId(null);
    if (errorMessage) setErrorMessage('');
  };
  const handleChangeInputMode = nextMode => {
    setInputMode(nextMode);
    setExtractError('');
  };
  const handleFileSelected = async file => {
    if (isAnalyzingRef.current) return;
    setExtractError('');
    setErrorMessage('');
    setIsExtracting(true);
    setLiveStatus(`Extracting text from ${file?.name || 'document'}...`);
    const result = await extractTextFromFile(file, inputMode);
    setIsExtracting(false);
    if (!result.ok) {
      setExtractError(result.error);
      setLiveStatus(result.error);
      showToast(result.error, 'error');
      return;
    }
    if (result.meta?.kind && VALID_INPUT_MODES.has(result.meta.kind)) {
      setInputMode(result.meta.kind);
    }
    setUploadedFile(result.meta);
    setRawInput(result.text);
    setActiveSampleId(null);
    setLiveStatus(`Extracted text from ${result.meta.name}. Review or edit before analyzing.`);
    showToast(`Text extracted from ${result.meta.name}`, 'success');
  };
  const handleRemoveFile = () => {
    setUploadedFile(null);
    setRawInput('');
    setExtractError('');
    setErrorMessage('');
    setLiveStatus('Uploaded file removed.');
    showToast('File removed', 'info');
  };
  const handleSelectSample = sample => {
    if (isAnalyzingRef.current || isExtracting) return;
    setInputMode('paste');
    setUploadedFile(null);
    setExtractError('');
    setRawInput(sample.text);
    setActiveSampleId(sample.id);
    setErrorMessage('');
    runAnalysis(sample.text);
  };
  const handleClear = () => {
    clearTimeout(analyzeTimerRef.current);
    isAnalyzingRef.current = false;
    setIsAnalyzing(false);
    setIsExtracting(false);
    setRawInput('');
    setUploadedFile(null);
    setExtractError('');
    setActiveSampleId(null);
    setAnalysis(null);
    setBrief(null);
    setChecklist([]);
    setQuestions([]);
    setActiveStep(0);
    setReviewFilter('all');
    setErrorMessage('');
    setHoveredFindingId(null);
    setPulsedFindingId(null);
    setLiveStatus('Workspace cleared.');
    clearWorkspaceState();
    if (currentPage !== 'input') {
      navigateToPage('input', {
        replace: true
      });
    }
    showToast('Workspace cleared', 'info');
  };
  const triggerPulse = useCallback((findingId, fromSource) => {
    setPulsedFindingId(findingId);
    if (fromSource === 'highlight') {
      setActiveStep(0);
    } else if (fromSource === 'finding') {}
    clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => {
      setPulsedFindingId(null);
    }, 950);
  }, []);
  const handleSelectFindingStatus = useCallback(statusKey => {
    setActiveStep(0);
    setReviewFilter(statusKey);
  }, []);
  const isBriefModified = useMemo(() => {
    if (!brief || !analysis?.generatedBrief) return false;
    return BRIEF_SECTIONS.some(sec => (brief[sec.key] ?? '') !== (analysis.generatedBrief[sec.key] ?? ''));
  }, [brief, analysis]);
  const activeSampleLabel = useMemo(() => {
    if (!activeSampleId) return null;
    return samples.find(s => s.id === activeSampleId)?.label ?? null;
  }, [activeSampleId, samples]);
  const handleBriefFieldChange = (fieldKey, value) => {
    setBrief(prev => ({
      ...prev,
      [fieldKey]: value
    }));
  };
  const handleResetBrief = () => {
    if (!analysis) return;
    setBrief({
      ...analysis.generatedBrief
    });
    showToast('Brief reset to generated draft', 'info');
  };
  const handleCopyBrief = () => {
    if (!brief) return;
    copyToClipboard(formatBriefAsMarkdown(brief), 'Project brief copied!');
  };
  const handleDownloadBrief = () => {
    if (!brief) return;
    const md = formatBriefAsMarkdown(brief);
    const blob = new Blob([md], {
      type: 'text/markdown;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'project-brief.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Downloaded project-brief.md', 'success');
  };
  const handleToggleChecklistItem = id => {
    setChecklist(prev => prev.map(item => item.id === id ? {
      ...item,
      checked: !item.checked
    } : item));
  };
  const handleEditChecklistItem = (id, text) => {
    setChecklist(prev => prev.map(item => item.id === id ? {
      ...item,
      text,
      unresolved: text.includes('To be confirmed')
    } : item));
  };
  const handleDeleteChecklistItem = id => {
    setChecklist(prev => prev.filter(item => item.id !== id));
    showToast('Checklist item removed', 'info');
  };
  const handleAddChecklistItem = text => {
    setChecklist(prev => [...prev, {
      id: `chk-custom-${Date.now()}`,
      text,
      checked: false,
      unresolved: text.includes('To be confirmed')
    }]);
    showToast('Task added to checklist', 'success');
  };
  const handleCopyChecklist = () => {
    const text = checklist.map(item => `- [${item.checked ? 'x' : ' '}] ${item.text}`).join('\n');
    copyToClipboard(text, 'Checklist copied!');
  };
  const handleEditQuestion = (id, text) => {
    setQuestions(prev => prev.map(q => q.id === id ? {
      ...q,
      text
    } : q));
  };
  const handleDeleteQuestion = id => {
    setQuestions(prev => prev.filter(q => q.id !== id));
    showToast('Question deleted', 'info');
  };
  const handleMoveQuestion = (index, direction) => {
    setQuestions(prev => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };
  const handleCopyOneQuestion = text => {
    copyToClipboard(text, 'Question copied!');
  };
  const handleCopyAllQuestions = () => {
    copyToClipboard(formatQuestionsAsMessage(questions), 'Client questions message copied!');
  };
  const handleExportAnalysis = async format => {
    if (!analysis || !brief) {
      const msg = 'No analysis results available to export yet.';
      showToast(msg, 'error');
      return {
        ok: false,
        error: msg
      };
    }
    const sourceLabel = uploadedFile ? `${uploadedFile.name} (${uploadedFile.formattedSize})` : activeSampleLabel ? `Sample: ${activeSampleLabel}` : `${analysis.originalText.length.toLocaleString()} characters pasted`;
    const payload = {
      analysis,
      brief,
      checklist,
      questions,
      sourceLabel
    };
    try {
      let blob;
      if (format === 'docx') {
        blob = await generateDocxExport(payload);
      } else if (format === 'pdf') {
        blob = await generatePdfExport(payload);
      } else if (format === 'txt') {
        blob = generateTextExport(payload);
      } else {
        throw new Error(`Unsupported export format: ${format}`);
      }
      const filename = buildExportFilename(format);
      triggerBrowserDownload(blob, filename);
      showToast(`Downloaded ${filename}`, 'success');
      return {
        ok: true,
        filename
      };
    } catch (err) {
      const msg = err?.message || 'Failed to generate export file.';
      showToast(msg, 'error');
      return {
        ok: false,
        error: msg
      };
    }
  };
  const briefPayload = () => ({ analysis, brief, checklist, questions, unmatched });
  const handleSaveBrief = async () => {
    if (!analysis || !brief || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      if (savedToken) await updateBriefRequest(savedToken, briefPayload());
      else {
        const token = await saveBriefRequest(briefPayload());
        setSavedToken(token);
        window.history.replaceState(null, '', `#/saved/${token}`);
      }
      showToast('Brief saved. Keep its private link.', 'success');
    } catch (error) {
      setSaveError(error.message);
      showToast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const BRIEF_FIELD_FOR = {
    deliverable: 'project', pages: 'scope', quantity: 'scope', features: 'features', deadline: 'deadline', budget: 'budget',
    content: 'content', reference: 'reference', done: 'done', hosting: 'hosting', audience: 'audience', platform: 'platform', revisions: 'revisions'
  };
  const withAnswer = (current, value) => {
    const existing = (current || '').trim();
    if (!existing || existing === 'To be confirmed') return value;
    return existing.includes(value) ? existing : `${existing}; ${value}`;
  };
  const handleClientReply = async reply => {
    if (!analysis || replying) return false;
    setReplying(true);
    setSaveError('');
    try {
      const result = await analyzeClientReply(reply, questions);
      const applied = result.applied || [];
      const left = result.unmatched || [];
      if (applied.length) {
        const decisions = new Set(applied.map(item => item.decision));
        setBrief(prev => {
          const next = { ...prev };
          applied.forEach(item => {
            const key = BRIEF_FIELD_FOR[item.decision];
            if (key) next[key] = withAnswer(next[key], item.value);
          });
          return next;
        });
        setAnalysis(prev => {
          const generatedBrief = { ...prev.generatedBrief };
          applied.forEach(item => {
            const key = BRIEF_FIELD_FOR[item.decision];
            if (key) generatedBrief[key] = withAnswer(generatedBrief[key], item.value);
          });
          const kept = prev.findings.filter(f => !(f.status === 'missing' && decisions.has(f.ruleKey)));
          const added = applied.map((item, i) => ({
            id: `answer-${Date.now()}-${i}`,
            status: 'confirmed',
            category: item.label,
            label: `Client answer: ${item.label}`,
            quote: item.evidence,
            start: null,
            end: null,
            note: `From the client's reply: ${item.value}`,
            ruleKey: item.decision
          }));
          const findings = [...kept, ...added];
          const counts = { confirmed: 0, unclear: 0, missing: 0, excluded: 0 };
          findings.forEach(f => { if (counts[f.status] !== undefined) counts[f.status] += 1; });
          return { ...prev, findings, generatedBrief, counts: { ...counts, all: findings.length } };
        });
        setQuestions(prev => prev.filter(q => !decisions.has(q.decision)));
        setChecklist(prev => {
          const labels = applied.map(item => item.label);
          const kept = prev.filter(item => !(item.unresolved && labels.some(label => item.text.startsWith(`${label}:`))));
          const added = applied.map((item, i) => ({ id: `chk-answer-${Date.now()}-${i}`, text: `${item.label}: ${item.value}`, checked: false, unresolved: false }));
          return [...kept, ...added];
        });
      }
      setLastApplied(applied);
      if (left.length) setUnmatched(prev => [...prev, ...left.map((item, i) => ({ id: `un-${Date.now()}-${i}`, ...item }))]);
      showToast(applied.length ? `Updated ${applied.length} item${applied.length > 1 ? 's' : ''} from the reply.${left.length ? ` ${left.length} need your review.` : ''}` : 'No answer could be matched. See the list below.', applied.length ? 'success' : 'info');
      return true;
    } catch (error) {
      setSaveError(error.message);
      showToast(error.message, 'error');
      return false;
    } finally {
      setReplying(false);
    }
  };
  const handleDismissUnmatched = id => setUnmatched(prev => prev.filter(item => item.id !== id));
  const handleDeleteSavedBrief = async () => {
    if (!savedToken || !window.confirm('Permanently delete this saved brief? This cannot be undone.')) return;
    try {
      await deleteBriefRequest(savedToken);
      setSavedToken(null);
      setAnalysis(null);
      setBrief(null);
      setChecklist([]);
      setQuestions([]);
      setUnmatched([]);
      setLastApplied([]);
      setCurrentPage('input');
      window.history.replaceState(null, '', '#/');
      showToast('Saved brief deleted', 'success');
    } catch (error) {
      setSaveError(error.message);
      showToast(error.message, 'error');
    }
  };
  const showResultsPage = currentPage === 'results' && Boolean(analysis && brief);
  return <div className="app-shell">
      <div className="hero-backdrop" aria-hidden="true" />

      <Navbar theme={theme} currentPage={showResultsPage ? 'results' : 'input'} onGoHome={() => navigateToPage('input')} onToggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')} />

      <main className="main-content">
        <div className={`container ${showResultsPage ? 'container--results' : 'container--analyze'}`}>
          {}
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {liveStatus}
          </div>

      {!showResultsPage ? <AnalyzePage rawInput={rawInput} inputMode={inputMode} uploadedFile={uploadedFile} isExtracting={isExtracting} extractError={extractError} isAnalyzing={isAnalyzing} errorMessage={errorMessage} activeSampleId={activeSampleId} samples={samples} hasExistingResults={Boolean(analysis && brief)} onChangeMode={handleChangeInputMode} onChangeInput={handleInputChange} onFileSelected={handleFileSelected} onRemoveFile={handleRemoveFile} onDismissExtractError={() => setExtractError('')} onDismissError={() => setErrorMessage('')} onAnalyze={() => runAnalysis(rawInput)} onClear={handleClear} onSelectSample={handleSelectSample} onViewExistingResults={() => navigateToPage('results')} /> : <ResultsPage analysis={analysis} brief={brief} isBriefModified={isBriefModified} checklist={checklist} questions={questions} uploadedFile={uploadedFile} activeSampleLabel={activeSampleLabel} activeStep={activeStep} onChangeStep={setActiveStep} reviewFilter={reviewFilter} hoveredFindingId={hoveredFindingId} pulsedFindingId={pulsedFindingId} onBackToAnalyze={() => navigateToPage('input')} onChangeReviewFilter={setReviewFilter} onSelectStatus={handleSelectFindingStatus} onSelectFinding={triggerPulse} onHoverFinding={setHoveredFindingId} onChangeBriefField={handleBriefFieldChange} onResetBrief={handleResetBrief} onCopyBrief={handleCopyBrief} onDownloadBrief={handleDownloadBrief} onToggleChecklistItem={handleToggleChecklistItem} onEditChecklistItem={handleEditChecklistItem} onDeleteChecklistItem={handleDeleteChecklistItem} onAddChecklistItem={handleAddChecklistItem} onCopyChecklist={handleCopyChecklist} onEditQuestion={handleEditQuestion} onDeleteQuestion={handleDeleteQuestion} onMoveQuestion={handleMoveQuestion} onCopyQuestion={handleCopyOneQuestion} onCopyAllQuestions={handleCopyAllQuestions} onExportAnalysis={handleExportAnalysis} onSaveBrief={handleSaveBrief} onDeleteBrief={handleDeleteSavedBrief} onClientReply={handleClientReply} unmatched={unmatched} lastApplied={lastApplied} onDismissUnmatched={handleDismissUnmatched} savedUrl={savedUrl} isSaving={saving} isReplying={replying} saveError={saveError} />}
        </div>
      </main>

      {showResultsPage && <div className="container feedback-wrap"><Feedback /></div>}
      <Footer />
      <Toast toast={toast} />
    </div>;
}
