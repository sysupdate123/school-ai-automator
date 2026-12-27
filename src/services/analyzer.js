/**
 * Pure offline school file analyzer (Marksheets, Attendance, Fee sheets, Notices).
 * Works 100% locally with ZERO API key or internet required.
 */

const IGNORE_NUMERIC_COLS = /(roll|id|sr|s\.?no|adm|phone|mobile|contact|whatsapp|tel|pin|zip|year|age|date|dob|fee|due|paid|total|max|percent|%|att|rank)/i;
const NAME_COL_RE = /^(student|student[\s_]*name|name|full[\s_]*name|pupil|vidyarthi)/i;
const ROLL_COL_RE = /(roll|sr\.?no|s\.?no|adm|id|reg)/i;
const CLASS_COL_RE = /(class|grade|std|sec|section|batch)/i;
const PHONE_COL_RE = /(phone|mobile|contact|whatsapp|parent[\s_]*no|mob|tel|number)/i;
const EMAIL_COL_RE = /(email|e-mail|mail)/i;
const ATT_COL_RE = /(attendance|att[\s_%]*|present[\s_%]*)/i;
const FEE_DUE_COL_RE = /(fee[\s_]*due|due[\s_]*fee|pending|balance|outstanding|due|dues|fee[\s_]*balance)/i;
const FEE_STATUS_COL_RE = /(fee[\s_]*status|payment[\s_]*status|paid[\s_]*status|status)/i;
const PERCENT_COL_RE = /(percent|percentage|pct|%)/i;
const RESULT_COL_RE = /(result|grade|pass\/fail|remark)/i;

function findHeader(headers, regex, fallbackIncludes = []) {
  const exact = headers.find((h) => regex.test(String(h).trim()));
  if (exact) return exact;
  for (const key of fallbackIncludes) {
    const m = headers.find((h) => String(h).toLowerCase().includes(key));
    if (m) return m;
  }
  return null;
}

function toNum(val) {
  if (val === null || val === undefined || val === '') return null;
  const cleaned = String(val).replace(/[₹$,%\s]/g, '').replace(/,/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function detectSubjectColumns(headers, rows, excludeSet) {
  const candidates = [];
  for (const h of headers) {
    if (excludeSet.has(h)) continue;
    if (IGNORE_NUMERIC_COLS.test(h)) continue;
    const nums = rows.map((r) => toNum(r[h])).filter((v) => v !== null);
    if (nums.length >= Math.max(1, Math.floor(rows.length * 0.4))) {
      const maxVal = Math.max(...nums);
      const minVal = Math.min(...nums);
      if (minVal >= 0 && maxVal <= 200) {
        candidates.push({ header: h, outOf: maxVal > 100 ? 200 : 100 });
      }
    }
  }
  return candidates;
}

/**
 * Analyze an Excel/CSV rows array offline and produce complete reports + alert queues.
 */
export function analyzeSchoolTable(headers, rows, options = {}) {
  const passPercent = Number(options.passPercent ?? 33);
  const minAttendance = Number(options.minAttendance ?? 75);

  if (!rows?.length || !headers?.length) {
    return null;
  }

  const nameCol = findHeader(headers, NAME_COL_RE, ['name', 'student']);
  const rollCol = findHeader(headers, ROLL_COL_RE, ['roll', 'sr', 'adm']);
  const classCol = findHeader(headers, CLASS_COL_RE, ['class', 'sec']);
  const phoneCol = findHeader(headers, PHONE_COL_RE, ['phone', 'mob', 'whatsapp', 'contact']);
  const emailCol = findHeader(headers, EMAIL_COL_RE, ['mail']);
  const attCol = findHeader(headers, ATT_COL_RE, ['att', 'present']);
  const feeDueCol = findHeader(headers, FEE_DUE_COL_RE, ['due', 'pending', 'balance']);
  const feeStatusCol = findHeader(headers, FEE_STATUS_COL_RE, ['status']);
  const pctCol = findHeader(headers, PERCENT_COL_RE, ['percent', '%']);
  const resultCol = findHeader(headers, RESULT_COL_RE, ['result']);

  const excludeSet = new Set(
    [nameCol, rollCol, classCol, phoneCol, emailCol, attCol, feeDueCol, feeStatusCol, pctCol, resultCol].filter(Boolean)
  );
  const subjectCols = detectSubjectColumns(headers, rows, excludeSet);

  const students = rows.map((row, idx) => {
    const name = String((nameCol && row[nameCol]) || `Student ${idx + 1}`).trim();
    const rollNo = String((rollCol && row[rollCol]) ?? idx + 1).trim();
    const className = String((classCol && row[classCol]) || '').trim();
    const phone = String((phoneCol && row[phoneCol]) || '').trim();
    const email = String((emailCol && row[emailCol]) || '').trim();

    let attendance = attCol ? toNum(row[attCol]) : null;
    if (attendance !== null && attendance > 0 && attendance <= 1 && String(row[attCol]).indexOf('%') === -1) {
      attendance = Math.round(attendance * 1000) / 10;
    }

    const feeDue = feeDueCol ? toNum(row[feeDueCol]) : null;
    const feeStatus = feeStatusCol ? String(row[feeStatusCol] || '').trim() : '';

    const subjectScores = {};
    let obtainedTotal = 0;
    let maxTotal = 0;
    const weakSubjects = [];

    for (const sc of subjectCols) {
      const val = toNum(row[sc.header]);
      if (val !== null) {
        subjectScores[sc.header] = val;
        obtainedTotal += val;
        maxTotal += sc.outOf;
        if ((val / sc.outOf) * 100 < passPercent) {
          weakSubjects.push(`${sc.header} (${val})`);
        }
      }
    }

    let percentage = pctCol ? toNum(row[pctCol]) : null;
    if (percentage !== null && percentage > 0 && percentage <= 1 && String(row[pctCol]).indexOf('%') === -1) {
      percentage = Math.round(percentage * 1000) / 10;
    }
    if (percentage === null && maxTotal > 0) {
      percentage = Math.round((obtainedTotal / maxTotal) * 1000) / 10;
    }

    const resultText = resultCol ? String(row[resultCol] || '').trim() : '';
    const isFail =
      percentage !== null
        ? percentage < passPercent || weakSubjects.length > 0
        : /fail|absent|detain/i.test(resultText);

    const isLowAttendance = attendance !== null && attendance < minAttendance;
    const hasFeeDue = (feeDue !== null && feeDue > 0) || /pending|due|unpaid/i.test(feeStatus);

    return {
      id: `${rollNo}-${idx}`,
      name,
      rollNo,
      className,
      phone,
      email,
      attendance,
      feeDue,
      feeStatus,
      percentage,
      obtainedTotal,
      maxTotal,
      subjectScores,
      weakSubjects,
      isFail,
      isLowAttendance,
      hasFeeDue,
      resultText: resultText || (percentage !== null ? (isFail ? 'Needs Attention' : 'Pass') : '-'),
    };
  });

  // Subject averages
  const subjectStats = subjectCols.map((sc) => {
    const vals = students
      .map((s) => s.subjectScores[sc.header])
      .filter((v) => v !== undefined && v !== null);
    const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    const failCount = vals.filter((v) => (v / sc.outOf) * 100 < passPercent).length;
    return {
      subject: sc.header,
      avg: Math.round(avg * 10) / 10,
      avgPercent: Math.round((avg / sc.outOf) * 1000) / 10,
      failCount,
      outOf: sc.outOf,
    };
  });
  subjectStats.sort((a, b) => a.avgPercent - b.avgPercent);

  const studentsWithPct = students.filter((s) => s.percentage !== null);
  const classAvg = studentsWithPct.length
    ? Math.round((studentsWithPct.reduce((a, s) => a + s.percentage, 0) / studentsWithPct.length) * 10) / 10
    : null;

  const toppers = [...studentsWithPct].sort((a, b) => b.percentage - a.percentage).slice(0, 5);
  const failedStudents = students.filter((s) => s.isFail);
  const lowAttendanceStudents = students.filter((s) => s.isLowAttendance);
  const feeDefaulters = students.filter((s) => s.hasFeeDue);
  const totalFeeDue = feeDefaulters.reduce((sum, s) => sum + (s.feeDue || 0), 0);

  const passCount = studentsWithPct.length ? studentsWithPct.length - failedStudents.length : 0;
  const passRate = studentsWithPct.length ? Math.round((passCount / studentsWithPct.length) * 1000) / 10 : null;

  return {
    totalStudents: students.length,
    detectedColumns: {
      nameCol,
      rollCol,
      classCol,
      phoneCol,
      emailCol,
      attCol,
      feeDueCol,
      pctCol,
      subjects: subjectCols.map((s) => s.header),
    },
    classAvg,
    passCount,
    failCount: failedStudents.length,
    passRate,
    toppers,
    subjectStats,
    failedStudents,
    lowAttendanceStudents,
    feeDefaulters,
    totalFeeDue,
    students,
    hasMarks: studentsWithPct.length > 0 || subjectCols.length > 0,
    hasAttendance: students.some((s) => s.attendance !== null),
    hasFees: feeDefaulters.length > 0 || Boolean(feeDueCol),
  };
}

/**
 * Offline Notice/Circular analyzer when Gemini API key is not configured.
 */
export function analyzeNoticeOffline(text = '', schoolName = 'School') {
  const clean = text.replace(/\r/g, '').trim();
  const lines = clean
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3);

  const dateRegex =
    /\b(?:\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{0,4}|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi;
  const foundDates = [...new Set(clean.match(dateRegex) || [])].slice(0, 8);

  const amountRegex = /(?:₹|rs\.?|inr)\s*\d[\d,]*(?:\.\d+)?/gi;
  const foundAmounts = [...new Set(clean.match(amountRegex) || [])].slice(0, 5);

  const actionLines = lines
    .filter((l) => /(submit|bring|pay|last date|mandatory|required|attend|come|note|important|timing|uniform|bring|collect|report)/i.test(l))
    .slice(0, 6);

  const title = lines[0]?.slice(0, 72) || 'School Notice Summary';
  const summaryLines = lines.slice(0, 4).join(' ');

  const notes = [
    ...lines.slice(0, 6).map((l) => (l.length > 180 ? `${l.slice(0, 177)}...` : l)),
  ];
  if (foundAmounts.length) {
    notes.push(`Detected Fee/Amounts: ${foundAmounts.join(', ')}`);
  }

  const waLines = [
    `*${schoolName} — Important Notice*`,
    ``,
    `*${title}*`,
    summaryLines.slice(0, 380),
  ];
  if (foundDates.length) {
    waLines.push(``, `📅 *Key Dates:* ${foundDates.slice(0, 4).join(', ')}`);
  }
  if (actionLines.length) {
    waLines.push(``, `✅ *Action Required:*`, ...actionLines.slice(0, 3).map((a) => `• ${a}`));
  }
  waLines.push(``, `Regards,`, schoolName);

  return {
    title,
    category: /exam|question|paper|marks/i.test(clean)
      ? 'Question Paper / Exam'
      : /fee|rs\.|₹/i.test(clean)
      ? 'Fee Notice'
      : /holiday|closed|vacation/i.test(clean)
      ? 'Holiday'
      : 'Circular / Notice',
    summary: summaryLines.slice(0, 420) || 'Text extracted offline.',
    keyDates: foundDates,
    actionItems: actionLines.length ? actionLines : ['Poora notice dhyan se padhein aur parents ko share karein.'],
    notes,
    whatsappMessage: waLines.join('\n'),
    emailSubject: `[${schoolName}] ${title}`,
    emailBody: `Dear Parents / Students,\n\n${clean.slice(0, 1200)}\n\nRegards,\n${schoolName}`,
    offlineMode: true,
  };
}

/**
 * Sample demo datasets so user can test every module in 1 tap.
 */
export const DEMO_MARKSHEET_ROWS = [
  { RollNo: '101', Name: 'Aarav Sharma', Class: '10-A', Phone: '9876543210', Email: 'aarav.parent@example.com', Math: 92, Science: 88, English: 85, Hindi: 90, Attendance: 94, FeeDue: 0 },
  { RollNo: '102', Name: 'Priya Verma', Class: '10-A', Phone: '9876543211', Email: 'priya.parent@example.com', Math: 95, Science: 96, English: 91, Hindi: 89, Attendance: 97, FeeDue: 0 },
  { RollNo: '103', Name: 'Rohan Kumar', Class: '10-A', Phone: '9876543212', Email: 'rohan.parent@example.com', Math: 24, Science: 31, English: 45, Hindi: 52, Attendance: 64, FeeDue: 3500 },
  { RollNo: '104', Name: 'Sneha Patel', Class: '10-A', Phone: '9876543213', Email: 'sneha.parent@example.com', Math: 74, Science: 68, English: 79, Hindi: 82, Attendance: 88, FeeDue: 1500 },
  { RollNo: '105', Name: 'Kabir Singh', Class: '10-A', Phone: '9876543214', Email: 'kabir.parent@example.com', Math: 29, Science: 55, English: 48, Hindi: 60, Attendance: 71, FeeDue: 4200 },
  { RollNo: '106', Name: 'Ananya Gupta', Class: '10-A', Phone: '9876543215', Email: 'ananya.parent@example.com', Math: 86, Science: 81, English: 90, Hindi: 88, Attendance: 92, FeeDue: 0 },
  { RollNo: '107', Name: 'Vikram Yadav', Class: '10-A', Phone: '9876543216', Email: 'vikram.parent@example.com', Math: 38, Science: 28, English: 41, Hindi: 49, Attendance: 68, FeeDue: 2800 },
  { RollNo: '108', Name: 'Meera Joshi', Class: '10-A', Phone: '9876543217', Email: 'meera.parent@example.com', Math: 79, Science: 84, English: 82, Hindi: 80, Attendance: 91, FeeDue: 0 },
];

export const DEMO_NOTICE_TEXT = `ANNUAL SCIENCE EXHIBITION & PTM CIRCULAR
Date: 10/01/2027

Dear Parents,
Our school is organizing the Annual Science Exhibition and Parent-Teacher Meeting (PTM) on Saturday, 18/01/2027 from 9:00 AM to 1:00 PM in the Main Auditorium.

Important Instructions:
1. All students of Class 6 to 10 must bring their project models by 16/01/2027.
2. Attendance of parents is mandatory to collect Half-Yearly Report Cards.
3. Pending Term-2 tuition fee of Rs. 2,500 (if applicable) must be paid before 15/01/2027 at the school office.
4. Students must come in proper winter school uniform with ID card.

For queries, contact School Office.
Principal`;

export const DEMO_ADMISSION_RECORDS = [
  {
    studentName: 'Arjun Mehta',
    rollOrFormNo: 'ADM-2027-01',
    className: '6',
    section: 'A',
    dob: '14/05/2015',
    gender: 'Male',
    fatherName: 'Rajesh Mehta',
    motherName: 'Sunita Mehta',
    phone: '9811223344',
    email: 'rajesh.mehta@example.com',
    address: 'Sector 14, Jaipur',
    previousSchool: 'Sunrise Public School',
    admissionDate: '27/12/2026',
    feeStatus: 'Paid',
  },
  {
    studentName: 'Diya Nair',
    rollOrFormNo: 'ADM-2027-02',
    className: '6',
    section: 'B',
    dob: '03/09/2015',
    gender: 'Female',
    fatherName: 'Suresh Nair',
    motherName: 'Kavita Nair',
    phone: '9822334455',
    email: 'suresh.nair@example.com',
    address: 'Model Town, Jaipur',
    previousSchool: 'Little Flower Academy',
    admissionDate: '27/12/2026',
    feeStatus: 'Pending ₹2000',
  },
];
