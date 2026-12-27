// Local storage keys & defaults
const SETTINGS_KEY = 'schoolai_settings_v1';
const HISTORY_KEY = 'schoolai_history_v1';
const REMINDERS_KEY = 'schoolai_reminders_v1';
const ADMISSIONS_KEY = 'schoolai_admissions_v1';

export const DEFAULT_SETTINGS = {
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  schoolName: 'My Smart School',
  senderName: 'Principal / Class Teacher',
  countryCode: '91',
  language: 'Hinglish', // 'Hinglish' | 'English' | 'Hindi'
  passPercent: 33,
  minAttendance: 75,
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addHistoryItem(item) {
  try {
    const list = loadHistory();
    const next = [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        ...item,
      },
      ...list,
    ].slice(0, 40);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
  return [];
}

export function loadReminders() {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveReminders(items) {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

export function loadAdmissions() {
  try {
    const raw = localStorage.getItem(ADMISSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveAdmissions(rows) {
  try {
    localStorage.setItem(ADMISSIONS_KEY, JSON.stringify(rows));
  } catch {
    // ignore quota errors
  }
}
