import { useState } from 'react';
import {
  Sparkles,
  Zap,
  Loader2,
  MessageCircle,
  Mail,
  Copy,
  Share2,
  Calendar,
  CheckSquare,
  FileText,
} from 'lucide-react';
import FileDropZone from '../components/FileDropZone';
import { parseUploadedFile } from '../services/fileParser';
import { analyzeNoticeOffline, DEMO_NOTICE_TEXT } from '../services/analyzer';
import { scanNoticeWithAI } from '../services/gemini';
import { openWhatsApp, openEmail, shareText, copyToClipboard } from '../utils/comms';

export default function NoticeScreen({ settings, onAddHistory, notify }) {
  const [parsedFile, setParsedFile] = useState(null);
  const [manualText, setManualText] = useState('');
  const [mode, setMode] = useState('summary'); // summary | question_paper | translate
  const [result, setResult] = useState(null);
  const [waDraft, setWaDraft] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const applyResult = (res, sourceLabel) => {
    setResult(res);
    setWaDraft(res.whatsappMessage || '');
    setEmailSubject(res.emailSubject || `${settings.schoolName} - Notice`);
    setEmailBody(res.emailBody || res.summary || '');
    onAddHistory({
      module: 'notice',
      title: res.title || sourceLabel,
      subtitle: `${res.category || 'Notice'} • ${res.offlineMode ? 'Offline Scan' : 'Gemini AI'}`,
    });
  };

  const handleFile = async (file) => {
    setLoading(true);
    setResult(null);
    try {
      const parsed = await parseUploadedFile(file);
      setParsedFile(parsed);
      if (parsed.rawText) {
        setManualText(parsed.rawText.slice(0, 12000));
        const off = analyzeNoticeOffline(parsed.rawText, settings.schoolName);
        applyResult(off, file.name);
        notify('Offline summary ready! Smart AI summary ke liye "Gemini AI Scan" dabayein.', 'success');
      } else {
        notify('Scanned photo/PDF loaded — ab "Gemini AI Scan" dabayein!', 'info');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadDemo = () => {
    setParsedFile(null);
    setManualText(DEMO_NOTICE_TEXT);
    const off = analyzeNoticeOffline(DEMO_NOTICE_TEXT, settings.schoolName);
    applyResult(off, 'Demo PTM Circular');
    notify('Demo circular load aur offline scan ho gaya!', 'success');
  };

  const handleOfflineScan = () => {
    const text = manualText.trim() || parsedFile?.rawText?.trim() || '';
    if (!text) {
      notify('Pehle text paste karein ya PDF/Word file upload karein.', 'error');
      return;
    }
    const off = analyzeNoticeOffline(text, settings.schoolName);
    applyResult(off, 'Manual Notice');
    notify('Offline scan complete!', 'success');
  };

  const handleAiScan = async () => {
    const text = manualText.trim() || parsedFile?.rawText?.trim() || '';
    const inlineData = parsedFile?.inlineData || null;

    if (!text && !inlineData) {
      notify('Pehle PDF/Word/Photo upload karein ya notice text paste karein.', 'error');
      return;
    }
    if (!settings.geminiApiKey?.trim()) {
      notify('Gemini API key Settings mein add karein (ya Offline Scan use karein).', 'error');
      return;
    }

    setAiLoading(true);
    try {
      const res = await scanNoticeWithAI({ text, inlineData, mode, settings });
      applyResult({ ...res, offlineMode: false }, parsedFile?.name || 'Notice');
      notify('AI scan & broadcast message taiyar!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(waDraft);
    notify(ok ? 'Message copy ho gaya!' : 'Copy fail hua.', ok ? 'success' : 'error');
  };

  const handleShare = async () => {
    const res = await shareText(emailSubject, waDraft);
    if (res.method === 'copied') notify('Share unavailable — message clipboard par copy ho gaya!', 'info');
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept=".pdf,.docx,.txt,image/*"
        label="Notice / Circular / Question Paper Scan Karein"
        hint="PDF, Word (.docx), ya handwritten/printed photo"
        selectedFile={parsedFile}
        onFileSelected={handleFile}
        onClear={() => {
          setParsedFile(null);
          setResult(null);
        }}
        onLoadDemo={loadDemo}
        demoLabel="Demo Notice"
        loading={loading}
      />

      {/* Mode Selector */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { id: 'summary', label: 'Summary' },
          { id: 'question_paper', label: 'Q-Paper Notes' },
          { id: 'translate', label: `${settings.language}` },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`py-2 px-2 rounded-xl text-[11px] font-bold border ${
              mode === m.id
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Text input box */}
      <div className="card-surface p-3.5 space-y-2">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-slate-500" />
          Notice Text (Paste ya Edit Karein)
        </label>
        <textarea
          rows={4}
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder="Yahan circular, notice ya question paper text paste karein..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleOfflineScan}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold active:scale-[0.98]"
          >
            <Zap className="w-3.5 h-3.5" /> Offline Scan
          </button>
          <button
            type="button"
            onClick={handleAiScan}
            disabled={aiLoading}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-bold active:scale-[0.98] disabled:opacity-60"
          >
            {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {aiLoading ? 'Scanning...' : 'Gemini AI Scan'}
          </button>
        </div>
      </div>

      {/* Result Card */}
      {result && (
        <div className="space-y-3">
          <div className="card-surface p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 leading-snug">{result.title}</h3>
              <span
                className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  result.offlineMode
                    ? 'bg-slate-100 text-slate-600'
                    : 'bg-indigo-100 text-indigo-700'
                }`}
              >
                {result.offlineMode ? 'Offline' : 'AI'} • {result.category || 'Notice'}
              </span>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-100">
              {result.summary}
            </p>

            {Array.isArray(result.keyDates) && result.keyDates.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" /> Key Dates / Deadlines
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.keyDates.map((d, i) => (
                    <span
                      key={i}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(result.actionItems) && result.actionItems.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1.5 flex items-center gap-1">
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> Action Items
                </p>
                <ul className="space-y-1 text-xs text-slate-700">
                  {result.actionItems.map((a, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(result.notes) && result.notes.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-slate-600 mb-1">Key Points / Notes</p>
                <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {result.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Ready Broadcast Card */}
          <div className="card-surface p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900">Ready WhatsApp & Email Broadcast</h3>
            <textarea
              rows={5}
              value={waDraft}
              onChange={(e) => setWaDraft(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openWhatsApp('', waDraft, settings.countryCode)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </button>
              <button
                type="button"
                onClick={() => openEmail('', emailSubject, emailBody || waDraft)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold active:scale-[0.98]"
              >
                <Mail className="w-4 h-4" /> Email
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                <Share2 className="w-3.5 h-3.5" /> Share App
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
