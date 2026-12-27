import {
  FileSpreadsheet,
  FileText,
  Send,
  UserPlus,
  Sparkles,
  WifiOff,
  Clock,
  ChevronRight,
  Trash2,
} from 'lucide-react';

export default function HomeScreen({
  settings,
  history,
  pendingRemindersCount,
  admissionsCount,
  onNavigate,
  onClearHistory,
}) {
  const aiReady = Boolean(settings.geminiApiKey?.trim());

  const modules = [
    {
      id: 'marksheet',
      title: 'Marksheet & Attendance',
      desc: 'Excel/CSV/PDF scan → Topper, Fail, Low Att & Fee report',
      badge: 'Offline + AI',
      color: 'bg-blue-600',
      softBg: 'bg-blue-50 text-blue-700',
      icon: FileSpreadsheet,
    },
    {
      id: 'notice',
      title: 'Notice & Paper Scanner',
      desc: 'Circular/Question paper photo → Summary, dates & broadcast',
      badge: 'PDF / Photo',
      color: 'bg-indigo-600',
      softBg: 'bg-indigo-50 text-indigo-700',
      icon: FileText,
    },
    {
      id: 'reminders',
      title: 'WhatsApp & Email Queue',
      desc: 'Fees, Absent, Homework alerts — 1-tap send & tracker',
      badge: `${pendingRemindersCount} Pending`,
      color: 'bg-emerald-600',
      softBg: 'bg-emerald-50 text-emerald-700',
      icon: Send,
    },
    {
      id: 'admission',
      title: 'Form → Excel Extractor',
      desc: 'Admission form photo scan karke master Excel banayein',
      badge: `${admissionsCount} Rows`,
      color: 'bg-amber-500',
      softBg: 'bg-amber-50 text-amber-800',
      icon: UserPlus,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white p-5 shadow-md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-blue-100 font-semibold">
              School Automation Suite
            </p>
            <h2 className="text-xl font-bold mt-0.5 leading-tight">
              {settings.schoolName || 'My Smart School'}
            </h2>
            <p className="text-xs text-blue-100 mt-1.5 leading-relaxed">
              Ghanto ka file work minto mein karein — Excel, PDF, Word aur handwritten photo scanning ke saath.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              aiReady
                ? 'bg-emerald-400/20 border-emerald-200/40 text-emerald-50'
                : 'bg-amber-400/20 border-amber-200/40 text-amber-50'
            }`}
          >
            {aiReady ? <Sparkles className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {aiReady ? 'AI Ready' : 'Offline Mode'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="rounded-xl bg-white/15 backdrop-blur-sm p-2.5 text-center">
            <p className="text-lg font-bold leading-none">{pendingRemindersCount}</p>
            <p className="text-[10px] text-blue-100 mt-1">Pending Alerts</p>
          </div>
          <div className="rounded-xl bg-white/15 backdrop-blur-sm p-2.5 text-center">
            <p className="text-lg font-bold leading-none">{admissionsCount}</p>
            <p className="text-[10px] text-blue-100 mt-1">Form Records</p>
          </div>
          <div className="rounded-xl bg-white/15 backdrop-blur-sm p-2.5 text-center">
            <p className="text-lg font-bold leading-none">{history.length}</p>
            <p className="text-[10px] text-blue-100 mt-1">Saved Scans</p>
          </div>
        </div>
      </div>

      {/* Setup Banner if no API Key */}
      {!aiReady && (
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="w-full card-surface p-3.5 flex items-center gap-3 text-left border-amber-200 bg-amber-50/70"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-amber-900">Free Gemini AI Key Connect Karein</p>
            <p className="text-[11px] text-amber-800/80 mt-0.5">
              Offline Excel/PDF/Word kaam abhi chalega. Photo OCR & smart AI summary ke liye Settings mein key daalein.
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-amber-700 shrink-0" />
        </button>
      )}

      {/* 4 Main Module Cards */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 px-1">
          Quick Tools
        </h3>
        <div className="grid grid-cols-1 gap-2.5">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate(m.id)}
                className="card-surface p-4 flex items-center gap-3.5 text-left active:scale-[0.99] transition"
              >
                <div
                  className={`w-12 h-12 rounded-2xl ${m.color} text-white flex items-center justify-center shrink-0 shadow-sm`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-slate-900">{m.title}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${m.softBg}`}>
                      {m.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-snug">{m.desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card-surface p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Recent Scans
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-[11px] font-semibold text-red-600 inline-flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Abhi koi scan save nahi hai. Upar kisi bhi tool se shuru karein!
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.module && onNavigate(item.module)}
                className="w-full py-2.5 flex items-center justify-between gap-2 text-left"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{item.title}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">
                  {new Date(item.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                  })}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
