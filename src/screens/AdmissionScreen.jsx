import { useState } from 'react';
import {
  Sparkles,
  Download,
  Plus,
  Trash2,
  Loader2,
  MessageCircle,
  Mail,
} from 'lucide-react';
import FileDropZone from '../components/FileDropZone';
import { parseUploadedFile } from '../services/fileParser';
import { extractAdmissionFormsWithAI } from '../services/gemini';
import { DEMO_ADMISSION_RECORDS } from '../services/analyzer';
import { exportSpreadsheet, openWhatsApp, openEmail } from '../utils/comms';

const EMPTY_ROW = {
  studentName: '',
  rollOrFormNo: '',
  className: '',
  section: '',
  dob: '',
  gender: '',
  fatherName: '',
  motherName: '',
  phone: '',
  email: '',
  address: '',
  previousSchool: '',
  admissionDate: '',
  feeStatus: '',
};

export default function AdmissionScreen({
  settings,
  records,
  onUpdateRecords,
  onAddHistory,
  notify,
}) {
  const [parsedFile, setParsedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState('');

  const handleFile = async (file) => {
    setLoading(true);
    setAiNote('');
    try {
      const parsed = await parseUploadedFile(file);
      setParsedFile(parsed);
      // If user uploads an Excel/CSV sheet, import rows directly offline!
      if (parsed.kind === 'table' && parsed.rows.length) {
        const imported = parsed.rows.map((r) => ({
          ...EMPTY_ROW,
          studentName: String(r.Name || r.studentName || r['Student Name'] || '').trim(),
          rollOrFormNo: String(r.RollNo || r.FormNo || r.rollOrFormNo || '').trim(),
          className: String(r.Class || r.className || '').trim(),
          section: String(r.Section || r.section || '').trim(),
          dob: String(r.DOB || r.dob || '').trim(),
          fatherName: String(r.FatherName || r['Father Name'] || r.fatherName || '').trim(),
          motherName: String(r.MotherName || r['Mother Name'] || r.motherName || '').trim(),
          phone: String(r.Phone || r.Mobile || r.phone || '').trim(),
          email: String(r.Email || r.email || '').trim(),
          address: String(r.Address || r.address || '').trim(),
          feeStatus: String(r.FeeStatus || r.Status || r.feeStatus || '').trim(),
        }));
        onUpdateRecords([...imported, ...records]);
        notify(`${imported.length} rows Excel se offline import ho gayi!`, 'success');
      } else {
        notify('Form photo/PDF ready — "Extract with Gemini AI" dabayein!', 'info');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExtract = async () => {
    if (!parsedFile) {
      notify('Pehle admission form ki photo ya PDF upload karein.', 'error');
      return;
    }
    if (!settings.geminiApiKey?.trim()) {
      notify('Photo/PDF form OCR ke liye Settings mein Gemini API key add karein.', 'error');
      return;
    }
    setAiLoading(true);
    setAiNote('');
    try {
      const res = await extractAdmissionFormsWithAI({
        text: parsedFile.rawText,
        inlineData: parsedFile.inlineData,
        settings,
      });
      const extracted = Array.isArray(res.records) ? res.records : [];
      if (!extracted.length) {
        notify('Is file se koi student form record nahi mila.', 'info');
      } else {
        onUpdateRecords([...extracted.map((x) => ({ ...EMPTY_ROW, ...x })), ...records]);
        setAiNote(res.notes || '');
        onAddHistory({
          module: 'admission',
          title: `Form Extract: ${parsedFile.name}`,
          subtitle: `${extracted.length} student records added to Excel table`,
        });
        notify(`${extracted.length} admission records extract ho gaye!`, 'success');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const loadDemo = () => {
    onUpdateRecords([...DEMO_ADMISSION_RECORDS, ...records]);
    notify('2 Demo admission records table mein add ho gaye!', 'success');
  };

  const addBlankRow = () => {
    onUpdateRecords([{ ...EMPTY_ROW }, ...records]);
  };

  const updateField = (idx, key, val) => {
    const next = records.map((row, i) => (i === idx ? { ...row, [key]: val } : row));
    onUpdateRecords(next);
  };

  const deleteRow = (idx) => {
    onUpdateRecords(records.filter((_, i) => i !== idx));
  };

  const handleExport = async (format = 'xlsx') => {
    if (!records.length) {
      notify('Export karne ke liye koi record nahi hai.', 'error');
      return;
    }
    const cleanRows = records.map((r, i) => ({
      SrNo: i + 1,
      FormNo: r.rollOrFormNo,
      StudentName: r.studentName,
      Class: r.className,
      Section: r.section,
      DOB: r.dob,
      Gender: r.gender,
      FatherName: r.fatherName,
      MotherName: r.motherName,
      Phone: r.phone,
      Email: r.email,
      Address: r.address,
      PreviousSchool: r.previousSchool,
      AdmissionDate: r.admissionDate,
      FeeStatus: r.feeStatus,
    }));
    try {
      const res = await exportSpreadsheet(cleanRows, 'Admission_Master_Sheet', format);
      notify(`${res.fileName} ready!`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const sendWelcome = (row, channel) => {
    const msg = `Namaste ${row.fatherName || 'Parent'},\n\n${settings.schoolName} mein *${row.studentName || 'Student'}* (Class ${row.className || '-'}) ka admission form receive ho gaya hai. Form No: ${row.rollOrFormNo || '-'}.\n\nDhanyavaad,\n${settings.senderName}\n${settings.schoolName}`;
    if (channel === 'whatsapp') {
      openWhatsApp(row.phone, msg, settings.countryCode);
    } else {
      openEmail(row.email, `Admission Confirmation - ${row.studentName || 'Student'}`, msg);
    }
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/*,.pdf,.docx,.xlsx,.xls,.csv"
        label="Admission Form Photo / PDF Scan Karein"
        hint="Handwritten ya printed forms → Master Excel (.xlsx)"
        selectedFile={parsedFile}
        onFileSelected={handleFile}
        onClear={() => setParsedFile(null)}
        onLoadDemo={loadDemo}
        demoLabel="Demo Forms"
        loading={loading}
      />

      {parsedFile && (
        <button
          type="button"
          onClick={handleExtract}
          disabled={aiLoading}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold shadow-sm disabled:opacity-60"
        >
          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {aiLoading ? 'AI Form Read Kar Raha Hai...' : 'Extract Form Data with Gemini AI'}
        </button>
      )}

      {aiNote && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
          <b>Check Note:</b> {aiNote}
        </div>
      )}

      {/* Action Bar */}
      <div className="card-surface p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-slate-900">Master Sheet ({records.length} Students)</p>
          <p className="text-[10px] text-slate-500">Multi-form scan karke yahan append karte jayein</p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={addBlankRow}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-bold"
          >
            <Plus className="w-3.5 h-3.5" /> Row
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-bold"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 text-white text-[11px] font-bold"
          >
            CSV
          </button>
        </div>
      </div>

      {/* Editable Cards */}
      {records.length === 0 ? (
        <div className="card-surface p-6 text-center space-y-1.5">
          <p className="text-sm font-bold text-slate-700">Abhi koi admission record nahi hai</p>
          <p className="text-xs text-slate-500">
            Camera se form ki photo lein, Excel import karein, ya <b>Demo Forms</b> dabakar try karein.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((row, idx) => (
            <div key={idx} className="card-surface p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  Student #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => deleteRow(idx)}
                  className="text-slate-400 hover:text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  value={row.studentName}
                  onChange={(e) => updateField(idx, 'studentName', e.target.value)}
                  placeholder="Student Name"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold"
                />
                <input
                  value={row.rollOrFormNo}
                  onChange={(e) => updateField(idx, 'rollOrFormNo', e.target.value)}
                  placeholder="Form / Roll No"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.className}
                  onChange={(e) => updateField(idx, 'className', e.target.value)}
                  placeholder="Class"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.section}
                  onChange={(e) => updateField(idx, 'section', e.target.value)}
                  placeholder="Section"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.fatherName}
                  onChange={(e) => updateField(idx, 'fatherName', e.target.value)}
                  placeholder="Father Name"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.motherName}
                  onChange={(e) => updateField(idx, 'motherName', e.target.value)}
                  placeholder="Mother Name"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.phone}
                  onChange={(e) => updateField(idx, 'phone', e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.email}
                  onChange={(e) => updateField(idx, 'email', e.target.value)}
                  placeholder="Email"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.dob}
                  onChange={(e) => updateField(idx, 'dob', e.target.value)}
                  placeholder="DOB"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <input
                  value={row.feeStatus}
                  onChange={(e) => updateField(idx, 'feeStatus', e.target.value)}
                  placeholder="Fee Status"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
              </div>

              <input
                value={row.address}
                onChange={(e) => updateField(idx, 'address', e.target.value)}
                placeholder="Address"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => sendWelcome(row, 'whatsapp')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Confirm WA
                </button>
                <button
                  type="button"
                  onClick={() => sendWelcome(row, 'email')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold"
                >
                  <Mail className="w-3.5 h-3.5" /> Confirm Email
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
