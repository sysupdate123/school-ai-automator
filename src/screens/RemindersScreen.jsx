import { useState } from 'react';
import {
  MessageCircle,
  Mail,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Download,
  Sparkles,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { MESSAGE_TYPES, buildMessage } from '../utils/templates';
import { openWhatsApp, openEmail, exportSpreadsheet } from '../utils/comms';
import { polishMessageWithAI } from '../services/gemini';

export default function RemindersScreen({
  settings,
  reminders,
  onUpdateReminders,
  onAddReminders,
  notify,
}) {
  const [filter, setFilter] = useState('all'); // all | pending | sent | fee | absent | low_attendance | result_alert
  const [showAdd, setShowAdd] = useState(false);
  const [polishingId, setPolishingId] = useState(null);

  const [newForm, setNewForm] = useState({
    type: 'fee',
    studentName: '',
    className: '',
    phone: '',
    email: '',
    feeDue: '',
    customNote: '',
  });

  const sentCount = reminders.filter((r) => r.sentWhatsApp || r.sentEmail).length;
  const pctDone = reminders.length ? Math.round((sentCount / reminders.length) * 100) : 0;

  const filtered = reminders.filter((r) => {
    const isSent = r.sentWhatsApp || r.sentEmail;
    if (filter === 'pending') return !isSent;
    if (filter === 'sent') return isSent;
    if (['fee', 'absent', 'low_attendance', 'result_alert', 'homework', 'ptm'].includes(filter)) {
      return r.type === filter;
    }
    return true;
  });

  const handleAddManual = (e) => {
    e.preventDefault();
    if (!newForm.studentName.trim()) {
      notify('Student ya Group name likhna zaroori hai.', 'error');
      return;
    }
    const msg = buildMessage({
      type: newForm.type,
      student: {
        name: newForm.studentName.trim(),
        className: newForm.className.trim(),
        feeDue: newForm.feeDue.trim(),
      },
      schoolName: settings.schoolName,
      senderName: settings.senderName,
      language: settings.language,
      customNote: newForm.customNote,
    });

    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      studentName: newForm.studentName.trim(),
      className: newForm.className.trim(),
      phone: newForm.phone.trim(),
      email: newForm.email.trim(),
      type: newForm.type,
      tag: MESSAGE_TYPES.find((m) => m.id === newForm.type)?.label || 'Reminder',
      subject: msg.subject,
      message: msg.body,
      sentWhatsApp: false,
      sentEmail: false,
      createdAt: new Date().toISOString(),
    };
    onAddReminders([item]);
    setNewForm({
      type: newForm.type,
      studentName: '',
      className: '',
      phone: '',
      email: '',
      feeDue: '',
      customNote: '',
    });
    setShowAdd(false);
    notify('Reminder queue mein add ho gaya!', 'success');
  };

  const handleSend = (item, channel) => {
    if (channel === 'whatsapp') {
      openWhatsApp(item.phone, item.message, settings.countryCode);
      onUpdateReminders(
        reminders.map((r) => (r.id === item.id ? { ...r, sentWhatsApp: true } : r))
      );
    } else {
      openEmail(item.email, item.subject, item.message);
      onUpdateReminders(
        reminders.map((r) => (r.id === item.id ? { ...r, sentEmail: true } : r))
      );
    }
  };

  const toggleDone = (id) => {
    onUpdateReminders(
      reminders.map((r) => {
        if (r.id !== id) return r;
        const done = r.sentWhatsApp || r.sentEmail;
        return { ...r, sentWhatsApp: !done, sentEmail: !done ? r.sentEmail : false };
      })
    );
  };

  const updateMessageText = (id, text) => {
    onUpdateReminders(reminders.map((r) => (r.id === id ? { ...r, message: text } : r)));
  };

  const removeItem = (id) => {
    onUpdateReminders(reminders.filter((r) => r.id !== id));
  };

  const clearSent = () => {
    const remaining = reminders.filter((r) => !(r.sentWhatsApp || r.sentEmail));
    onUpdateReminders(remaining);
    notify('Sent reminders clear ho gaye.', 'info');
  };

  const handleAiPolish = async (item) => {
    if (!settings.geminiApiKey?.trim()) {
      notify('AI Polish ke liye Settings mein Gemini API key add karein.', 'error');
      return;
    }
    setPolishingId(item.id);
    try {
      const polished = await polishMessageWithAI({
        draft: item.message,
        purpose: item.tag,
        language: settings.language,
        settings,
      });
      updateMessageText(item.id, polished);
      notify('Message AI se polish ho gaya!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setPolishingId(null);
    }
  };

  const handleExport = async () => {
    if (!reminders.length) {
      notify('Export karne ke liye koi reminder nahi hai.', 'error');
      return;
    }
    const rows = reminders.map((r) => ({
      Student: r.studentName,
      Class: r.className || '',
      Phone: r.phone || '',
      Email: r.email || '',
      Type: r.tag || r.type,
      WhatsAppSent: r.sentWhatsApp ? 'Yes' : 'No',
      EmailSent: r.sentEmail ? 'Yes' : 'No',
      Message: r.message,
    }));
    try {
      const res = await exportSpreadsheet(rows, 'Parent_Reminders_Log', 'xlsx');
      notify(`${res.fileName} exported!`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Progress Summary */}
      <div className="card-surface p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">1-Tap Parent Alert Queue</h2>
            <p className="text-[11px] text-slate-500">
              {sentCount} of {reminders.length} messages marked sent
            </p>
          </div>
          <span className="text-sm font-bold text-emerald-600">{pctDone}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${pctDone}%` }}
          />
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            Add Reminder
            {showAdd ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            <Download className="w-4 h-4" /> Excel
          </button>
        </div>
      </div>

      {/* Add Manual Form */}
      {showAdd && (
        <form onSubmit={handleAddManual} className="card-surface p-4 space-y-2.5 border-blue-200">
          <h3 className="text-xs font-bold text-slate-800">Naya Reminder / Homework Message Banayein</h3>
          <select
            value={newForm.type}
            onChange={(e) => setNewForm((f) => ({ ...f, type: e.target.value }))}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
          >
            {MESSAGE_TYPES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Student / Class Name *"
              value={newForm.studentName}
              onChange={(e) => setNewForm((f) => ({ ...f, studentName: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Class (e.g. 10-A)"
              value={newForm.className}
              onChange={(e) => setNewForm((f) => ({ ...f, className: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="tel"
              placeholder="Parent WhatsApp No."
              value={newForm.phone}
              onChange={(e) => setNewForm((f) => ({ ...f, phone: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />
            <input
              type="email"
              placeholder="Parent Email"
              value={newForm.email}
              onChange={(e) => setNewForm((f) => ({ ...f, email: e.target.value }))}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>

          {newForm.type === 'fee' && (
            <input
              type="number"
              placeholder="Fee Due Amount (₹)"
              value={newForm.feeDue}
              onChange={(e) => setNewForm((f) => ({ ...f, feeDue: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
            />
          )}

          <textarea
            rows={2}
            placeholder="Optional extra note / homework details..."
            value={newForm.customNote}
            onChange={(e) => setNewForm((f) => ({ ...f, customNote: e.target.value }))}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            Add to Queue
          </button>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'all', label: `All (${reminders.length})` },
          { id: 'pending', label: `Pending (${reminders.length - sentCount})` },
          { id: 'sent', label: `Sent (${sentCount})` },
          { id: 'fee', label: 'Fees' },
          { id: 'absent', label: 'Absent' },
          { id: 'low_attendance', label: 'Low Att' },
          { id: 'result_alert', label: 'Result' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border ${
              filter === f.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
        {sentCount > 0 && (
          <button
            type="button"
            onClick={clearSent}
            className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200"
          >
            Clear Sent
          </button>
        )}
      </div>

      {/* Queue List */}
      {filtered.length === 0 ? (
        <div className="card-surface p-6 text-center space-y-1.5">
          <p className="text-sm font-bold text-slate-700">Queue khaali hai</p>
          <p className="text-xs text-slate-500">
            Marksheet module se <b>"Queue All Alerts"</b> dabayein ya upar <b>"Add Reminder"</b> se naya alert banayein.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isSent = item.sentWhatsApp || item.sentEmail;
            return (
              <div
                key={item.id}
                className={`card-surface p-3.5 space-y-2.5 ${
                  isSent ? 'opacity-75 bg-slate-50/80 border-emerald-200' : ''
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleDone(item.id)}
                    className="mt-0.5 text-emerald-600 shrink-0"
                    aria-label="Toggle sent"
                  >
                    {isSent ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5 text-slate-300" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`text-xs font-bold ${isSent ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                        {item.studentName}
                      </p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        {item.tag || item.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {item.className ? `${item.className} • ` : ''}
                      {item.phone || 'No Phone'} {item.email ? `• ${item.email}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-slate-400 hover:text-red-600 p-1"
                    aria-label="Delete reminder"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={item.message}
                  onChange={(e) => updateMessageText(item.id, e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-[11px] leading-snug focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSend(item, 'whatsapp')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold active:scale-[0.98]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    {item.sentWhatsApp ? 'Sent WA' : 'WhatsApp'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSend(item, 'email')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold active:scale-[0.98]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {item.sentEmail ? 'Sent Mail' : 'Email'}
                  </button>
                  <button
                    type="button"
                    disabled={polishingId === item.id}
                    onClick={() => handleAiPolish(item)}
                    className="px-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200"
                    title="Polish with AI"
                  >
                    {polishingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
