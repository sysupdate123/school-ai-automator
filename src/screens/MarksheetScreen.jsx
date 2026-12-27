import { useState } from 'react';
import {
  Sparkles,
  Download,
  Send,
  Mail,
  MessageCircle,
  Loader2,
  Trophy,
  AlertTriangle,
  CalendarX,
  IndianRupee,
  BarChart3,
  PlusCircle,
} from 'lucide-react';
import FileDropZone from '../components/FileDropZone';
import { parseUploadedFile } from '../services/fileParser';
import { analyzeSchoolTable, DEMO_MARKSHEET_ROWS } from '../services/analyzer';
import { analyzeMarksheetWithAI } from '../services/gemini';
import { buildMessage } from '../utils/templates';
import { exportSpreadsheet, openWhatsApp, openEmail } from '../utils/comms';

export default function MarksheetScreen({
  settings,
  onAddReminders,
  onAddHistory,
  notify,
  onNavigate,
}) {
  const [parsedFile, setParsedFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const handleFile = async (file) => {
    setLoading(true);
    setAiResult(null);
    setAnalysis(null);
    try {
      const parsed = await parseUploadedFile(file);
      setParsedFile(parsed);

      if (parsed.kind === 'table' && parsed.rows.length) {
        const res = analyzeSchoolTable(parsed.headers, parsed.rows, {
          passPercent: settings.passPercent,
          minAttendance: settings.minAttendance,
        });
        setAnalysis(res);
        setActiveTab('overview');
        onAddHistory({
          module: 'marksheet',
          title: `Marksheet: ${file.name}`,
          subtitle: `${res.totalStudents} students • Avg ${res.classAvg ?? '-'}% • ${res.failCount} alerts`,
        });
        notify(`Offline scan done! ${res.totalStudents} students analyzed.`, 'success');
      } else {
        notify(
          parsed.isScanned
            ? 'Scanned photo/PDF loaded — ab "AI Deep Scan" dabayein!'
            : 'File text ready — ab "AI Deep Scan" dabayein!',
          'info'
        );
      }
    } catch (err) {
      notify(err.message || 'File read karne mein error aayi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadDemo = () => {
    const headers = Object.keys(DEMO_MARKSHEET_ROWS[0]);
    const res = analyzeSchoolTable(headers, DEMO_MARKSHEET_ROWS, {
      passPercent: settings.passPercent,
      minAttendance: settings.minAttendance,
    });
    setParsedFile({
      name: 'Demo_Class_10A_Marksheet.xlsx',
      size: 18420,
      category: 'spreadsheet',
      kind: 'table',
      headers,
      rows: DEMO_MARKSHEET_ROWS,
      rawText: [
        headers.join(' | '),
        ...DEMO_MARKSHEET_ROWS.map((r) => headers.map((h) => r[h]).join(' | ')),
      ].join('\n'),
      isScanned: false,
    });
    setAnalysis(res);
    setAiResult(null);
    setActiveTab('overview');
    notify('Demo Class 10-A sheet load ho gayi!', 'success');
  };

  const runAiScan = async () => {
    if (!parsedFile) {
      notify('Pehle file upload karein ya Demo load karein.', 'error');
      return;
    }
    if (!settings.geminiApiKey?.trim()) {
      notify('AI Scan ke liye Settings mein free Gemini API key add karein.', 'error');
      return;
    }
    setAiLoading(true);
    try {
      const result = await analyzeMarksheetWithAI({
        text: parsedFile.rawText,
        inlineData: parsedFile.inlineData,
        settings,
      });
      setAiResult(result);

      // If scanned image/PDF yielded student rows and no Excel analysis exists, synthesize table analysis!
      if (!analysis && Array.isArray(result.students) && result.students.length > 0) {
        const mappedRows = result.students.map((s, idx) => ({
          RollNo: s.rollNo || idx + 1,
          Name: s.name || `Student ${idx + 1}`,
          Class: s.className || '',
          Phone: s.phone || '',
          Email: s.email || '',
          Percentage: s.percentage ?? '',
          Attendance: s.attendance ?? '',
          FeeDue: s.feeDue ?? '',
          Result: s.status || '',
        }));
        const res = analyzeSchoolTable(Object.keys(mappedRows[0]), mappedRows, {
          passPercent: settings.passPercent,
          minAttendance: settings.minAttendance,
        });
        setAnalysis(res);
      }

      onAddHistory({
        module: 'marksheet',
        title: `AI Marksheet Scan: ${parsedFile.name}`,
        subtitle: result.headline || 'AI insights generated',
      });
      notify('Gemini AI deep report taiyar hai!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const sendStudentReminder = (student, type, channel) => {
    const msg = buildMessage({
      type,
      student,
      schoolName: settings.schoolName,
      senderName: settings.senderName,
      language: settings.language,
    });
    if (channel === 'whatsapp') {
      openWhatsApp(student.phone, msg.body, settings.countryCode);
    } else {
      openEmail(student.email, msg.subject, msg.body);
    }
  };

  const queueAllAlerts = () => {
    if (!analysis) return;
    const queueItems = [];
    const seen = new Set();

    const pushItem = (s, type, tag) => {
      const key = `${s.name}-${type}`;
      if (seen.has(key)) return;
      seen.add(key);
      const msg = buildMessage({
        type,
        student: s,
        schoolName: settings.schoolName,
        senderName: settings.senderName,
        language: settings.language,
      });
      queueItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        studentName: s.name,
        className: s.className,
        rollNo: s.rollNo,
        phone: s.phone,
        email: s.email,
        type,
        tag,
        subject: msg.subject,
        message: msg.body,
        sentWhatsApp: false,
        sentEmail: false,
        createdAt: new Date().toISOString(),
      });
    };

    analysis.failedStudents.forEach((s) => pushItem(s, 'result_alert', 'Weak / Fail'));
    analysis.lowAttendanceStudents.forEach((s) => pushItem(s, 'low_attendance', `Att ${s.attendance}%`));
    analysis.feeDefaulters.forEach((s) =>
      pushItem(s, 'fee', s.feeDue ? `Fee ₹${s.feeDue}` : 'Fee Due')
    );

    if (!queueItems.length) {
      notify('Koi Fail, Low Attendance ya Fee alert nahi mila!', 'info');
      return;
    }
    onAddReminders(queueItems);
    notify(`${queueItems.length} parent alerts WhatsApp/Email Queue mein add ho gaye!`, 'success');
    onNavigate('reminders');
  };

  const handleExport = async (format = 'xlsx') => {
    if (!analysis?.students?.length) return;
    const rows = analysis.students.map((s) => ({
      RollNo: s.rollNo,
      Name: s.name,
      Class: s.className,
      Phone: s.phone,
      Email: s.email,
      Percentage: s.percentage ?? '',
      Attendance: s.attendance ?? '',
      FeeDue: s.feeDue ?? '',
      WeakSubjects: s.weakSubjects.join(', '),
      Status: s.isFail ? 'Needs Attention' : 'Pass',
      LowAttendance: s.isLowAttendance ? 'Yes' : 'No',
    }));
    try {
      const res = await exportSpreadsheet(rows, 'Marksheet_Analysis_Report', format);
      notify(`${res.fileName} exported!`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const renderStudentAlertCard = (s, type, badgeText, badgeClass) => (
    <div key={`${type}-${s.id}`} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">
            {s.name} {s.rollNo ? <span className="text-slate-400 font-normal">#{s.rollNo}</span> : null}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {s.className || 'Class -'}
            {s.phone ? ` • ${s.phone}` : ' • No Phone'}
          </p>
          {type === 'result_alert' && s.weakSubjects.length > 0 && (
            <p className="text-[11px] text-red-600 mt-0.5">Weak: {s.weakSubjects.join(', ')}</p>
          )}
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badgeClass}`}>
          {badgeText}
        </span>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => sendStudentReminder(s, type, 'whatsapp')}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold active:scale-[0.98]"
        >
          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
        </button>
        <button
          type="button"
          onClick={() => sendStudentReminder(s, type, 'email')}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold active:scale-[0.98]"
        >
          <Mail className="w-3.5 h-3.5" /> Email
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <FileDropZone
        accept=".xlsx,.xls,.csv,.pdf,.docx,image/*"
        label="Marksheet / Attendance / Fee File Scan Karein"
        hint="Excel/CSV offline 1 sec mein • PDF/Photo ke liye AI scan"
        selectedFile={parsedFile}
        onFileSelected={handleFile}
        onClear={() => {
          setParsedFile(null);
          setAnalysis(null);
          setAiResult(null);
        }}
        onLoadDemo={loadDemo}
        demoLabel="Demo Class"
        loading={loading}
      />

      {loading && (
        <div className="card-surface p-4 flex items-center justify-center gap-2 text-xs text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          File scan ho rahi hai...
        </div>
      )}

      {parsedFile && (
        <button
          type="button"
          onClick={runAiScan}
          disabled={aiLoading}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-bold shadow-sm active:scale-[0.99] disabled:opacity-60"
        >
          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {aiLoading ? 'Gemini AI Analyze Kar Raha Hai...' : 'Run Gemini AI Deep Insights'}
        </button>
      )}

      {/* AI Summary Card */}
      {aiResult && (
        <div className="card-surface p-4 border-indigo-200 bg-indigo-50/40 space-y-2.5">
          <div className="flex items-center gap-1.5 text-indigo-700 text-xs font-bold">
            <Sparkles className="w-4 h-4" /> AI Deep Insights
          </div>
          {aiResult.headline && (
            <p className="text-sm font-bold text-slate-900">{aiResult.headline}</p>
          )}
          {Array.isArray(aiResult.insights) && aiResult.insights.length > 0 && (
            <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
              {aiResult.insights.map((it, i) => (
                <li key={i}>{it}</li>
              ))}
            </ul>
          )}
          {aiResult.parentBroadcast && (
            <div className="pt-2 border-t border-indigo-100">
              <p className="text-[11px] font-bold text-indigo-800 mb-1">Class Broadcast Draft:</p>
              <p className="text-xs text-slate-700 whitespace-pre-wrap bg-white rounded-xl p-2.5 border border-indigo-100">
                {aiResult.parentBroadcast}
              </p>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => openWhatsApp('', aiResult.parentBroadcast, settings.countryCode)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openEmail('', `${settings.schoolName} - Class Update`, aiResult.parentBroadcast)
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold"
                >
                  <Mail className="w-3.5 h-3.5" /> Share on Email
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Offline Instant Analysis Report */}
      {analysis && (
        <div className="space-y-3">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="card-surface p-3">
              <p className="text-[11px] text-slate-500 font-medium">Total Students</p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">{analysis.totalStudents}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                {analysis.passRate !== null ? `Pass Rate: ${analysis.passRate}%` : 'Table Loaded'}
              </p>
            </div>
            <div className="card-surface p-3">
              <p className="text-[11px] text-slate-500 font-medium">Class Average</p>
              <p className="text-2xl font-bold text-blue-600 mt-0.5">
                {analysis.classAvg !== null ? `${analysis.classAvg}%` : '-'}
              </p>
              <p className="text-[10px] text-red-600 font-semibold mt-0.5">
                {analysis.failCount} Needs Attention
              </p>
            </div>
            <div className="card-surface p-3">
              <p className="text-[11px] text-slate-500 font-medium">Low Attendance (&lt;{settings.minAttendance}%)</p>
              <p className="text-2xl font-bold text-amber-600 mt-0.5">
                {analysis.lowAttendanceStudents.length}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Students flagged</p>
            </div>
            <div className="card-surface p-3">
              <p className="text-[11px] text-slate-500 font-medium">Total Fee Due</p>
              <p className="text-xl font-bold text-rose-600 mt-0.5">
                ₹{analysis.totalFeeDue.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {analysis.feeDefaulters.length} defaulters
              </p>
            </div>
          </div>

          {/* Primary Automation Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={queueAllAlerts}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm active:scale-[0.98]"
            >
              <PlusCircle className="w-4 h-4" /> Queue All Alerts
            </button>
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm active:scale-[0.98]"
            >
              <Download className="w-4 h-4" /> Export Excel
            </button>
          </div>

          {/* Sub-tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'overview', label: 'Subjects', icon: BarChart3 },
              { id: 'toppers', label: `Toppers (${analysis.toppers.length})`, icon: Trophy },
              { id: 'fail', label: `Weak (${analysis.failedStudents.length})`, icon: AlertTriangle },
              { id: 'att', label: `Low Att (${analysis.lowAttendanceStudents.length})`, icon: CalendarX },
              { id: 'fees', label: `Fees (${analysis.feeDefaulters.length})`, icon: IndianRupee },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-bold border ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>

          {/* Tab Panels */}
          <div className="card-surface p-4 space-y-2.5">
            {activeTab === 'overview' && (
              <>
                <h3 className="text-xs font-bold text-slate-700">Subject Performance (Weakest First)</h3>
                {analysis.subjectStats.length === 0 ? (
                  <p className="text-xs text-slate-400">Is file mein subject score columns detect nahi hue.</p>
                ) : (
                  <div className="space-y-2.5">
                    {analysis.subjectStats.map((st) => (
                      <div key={st.subject}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-slate-800">{st.subject}</span>
                          <span className="text-slate-600">
                            Avg {st.avg}/{st.outOf} ({st.avgPercent}%)
                            {st.failCount > 0 && (
                              <span className="text-red-600 font-semibold"> • {st.failCount} weak</span>
                            )}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              st.avgPercent < 50
                                ? 'bg-red-500'
                                : st.avgPercent < 70
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(4, st.avgPercent))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => handleExport('csv')}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                >
                  <Download className="w-3 h-3" /> Also download as CSV
                </button>
              </>
            )}

            {activeTab === 'toppers' && (
              <>
                <h3 className="text-xs font-bold text-slate-700">Top Performers — Send Appreciation!</h3>
                {analysis.toppers.length === 0 ? (
                  <p className="text-xs text-slate-400">No percentage data available.</p>
                ) : (
                  analysis.toppers.map((s, idx) =>
                    renderStudentAlertCard(
                      s,
                      'topper',
                      `#${idx + 1} • ${s.percentage}%`,
                      'bg-emerald-100 text-emerald-800'
                    )
                  )
                )}
              </>
            )}

            {activeTab === 'fail' && (
              <>
                <h3 className="text-xs font-bold text-slate-700">Needs Attention / Fail Students</h3>
                {analysis.failedStudents.length === 0 ? (
                  <p className="text-xs text-emerald-600 font-semibold">Sabhi students pass hain!</p>
                ) : (
                  analysis.failedStudents.map((s) =>
                    renderStudentAlertCard(
                      s,
                      'result_alert',
                      s.percentage !== null ? `${s.percentage}%` : 'Alert',
                      'bg-red-100 text-red-700'
                    )
                  )
                )}
              </>
            )}

            {activeTab === 'att' && (
              <>
                <h3 className="text-xs font-bold text-slate-700">
                  Low Attendance (&lt;{settings.minAttendance}%)
                </h3>
                {analysis.lowAttendanceStudents.length === 0 ? (
                  <p className="text-xs text-emerald-600 font-semibold">Sabhi ki attendance healthy hai!</p>
                ) : (
                  analysis.lowAttendanceStudents.map((s) =>
                    renderStudentAlertCard(
                      s,
                      'low_attendance',
                      `${s.attendance}%`,
                      'bg-amber-100 text-amber-800'
                    )
                  )
                )}
              </>
            )}

            {activeTab === 'fees' && (
              <>
                <h3 className="text-xs font-bold text-slate-700">Pending Fee Defaulters</h3>
                {analysis.feeDefaulters.length === 0 ? (
                  <p className="text-xs text-emerald-600 font-semibold">Koi fee due pending nahi hai!</p>
                ) : (
                  analysis.feeDefaulters.map((s) =>
                    renderStudentAlertCard(
                      s,
                      'fee',
                      s.feeDue ? `₹${s.feeDue}` : 'Pending',
                      'bg-rose-100 text-rose-700'
                    )
                  )
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
