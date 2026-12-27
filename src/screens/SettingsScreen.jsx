import { useState } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  School,
  ExternalLink,
} from 'lucide-react';
import { testGeminiKey } from '../services/gemini';

export default function SettingsScreen({ settings, onSave, notify }) {
  const [form, setForm] = useState({ ...settings });
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSave = (e) => {
    e.preventDefault();
    onSave(form);
    notify('Settings save ho gayi!', 'success');
  };

  const handleTest = async () => {
    if (!form.geminiApiKey?.trim()) {
      setTestResult({ ok: false, message: 'Pehle Gemini API key enter karein.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const reply = await testGeminiKey(form.geminiApiKey, form.geminiModel);
      onSave(form);
      setTestResult({ ok: true, message: `Connected! (${reply.slice(0, 40)})` });
      notify('Gemini AI successfully connected!', 'success');
    } catch (err) {
      setTestResult({ ok: false, message: err.message });
      notify(err.message, 'error');
    } finally {
      setTesting(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="card-surface p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Gemini AI Configuration</h2>
            <p className="text-[11px] text-slate-500">
              Free tier API key — sirf aapke phone mein save hoti hai
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Gemini API Key
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={showKey ? 'text' : 'password'}
                value={form.geminiApiKey}
                onChange={(e) => update('geminiApiKey', e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 pr-10 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">AI Model</label>
          <select
            value={form.geminiModel}
            onChange={(e) => update('geminiModel', e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended • Fast & Smart)</option>
            <option value="gemini-2.0-flash">gemini-2.0-flash (Backup Fast)</option>
            <option value="gemini-2.5-pro">gemini-2.5-pro (Extra Deep Analysis)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleTest}
          disabled={testing}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-60"
        >
          {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          {testing ? 'Testing Connection...' : 'Test Gemini API Key'}
        </button>

        {testResult && (
          <div
            className={`p-2.5 rounded-xl text-xs flex items-start gap-2 ${
              testResult.ok
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-[11px] text-blue-900 space-y-1">
          <p className="font-bold">Free API Key Kaise Banayein (1 minute):</p>
          <p>1. Google AI Studio website kholein (neeche link hai)</p>
          <p>2. Gmail se login karein → <b>Get API key → Create API key</b></p>
          <p>3. Key copy karke upar paste karein aur <b>Test</b> dabayein</p>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-blue-700 underline pt-1"
          >
            Open Google AI Studio <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* School Profile */}
      <div className="card-surface p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <School className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">School Profile & Defaults</h2>
            <p className="text-[11px] text-slate-500">WhatsApp & Email messages mein automatically use hoga</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">School Name</label>
          <input
            type="text"
            value={form.schoolName}
            onChange={(e) => update('schoolName', e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Name / Designation</label>
          <input
            type="text"
            value={form.senderName}
            onChange={(e) => update('senderName', e.target.value)}
            placeholder="Principal / Class Teacher"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message Language</label>
            <select
              value={form.language}
              onChange={(e) => update('language', e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs"
            >
              <option value="Hinglish">Hinglish</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिंदी)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Country Code</label>
            <input
              type="text"
              value={form.countryCode}
              onChange={(e) => update('countryCode', e.target.value.replace(/\D/g, ''))}
              placeholder="91"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Pass Marks %</label>
            <input
              type="number"
              min="1"
              max="100"
              value={form.passPercent}
              onChange={(e) => update('passPercent', Number(e.target.value) || 33)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Min Attendance %</label>
            <input
              type="number"
              min="1"
              max="100"
              value={form.minAttendance}
              onChange={(e) => update('minAttendance', Number(e.target.value) || 75)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold shadow-md active:scale-[0.99]"
      >
        <Save className="w-4 h-4" /> Save Settings
      </button>
    </form>
  );
}
