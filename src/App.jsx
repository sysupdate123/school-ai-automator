import { useState, useCallback, useRef } from 'react';
import {
  Home,
  FileSpreadsheet,
  FileText,
  Send,
  UserPlus,
  Settings,
  GraduationCap,
} from 'lucide-react';
import HomeScreen from './screens/HomeScreen';
import MarksheetScreen from './screens/MarksheetScreen';
import NoticeScreen from './screens/NoticeScreen';
import RemindersScreen from './screens/RemindersScreen';
import AdmissionScreen from './screens/AdmissionScreen';
import SettingsScreen from './screens/SettingsScreen';
import Toast from './components/Toast';
import {
  loadSettings,
  saveSettings,
  loadHistory,
  addHistoryItem,
  clearHistory,
  loadReminders,
  saveReminders,
  loadAdmissions,
  saveAdmissions,
} from './utils/storage';

const TAB_TITLES = {
  home: 'SchoolAI Automator',
  marksheet: 'Marksheet & Attendance',
  notice: 'Notice & Paper Scanner',
  reminders: 'WhatsApp & Email Queue',
  admission: 'Form → Excel Extractor',
  settings: 'Settings & AI Key',
};

export default function App() {
  const [tab, setTab] = useState('home');
  const [settings, setSettings] = useState(loadSettings);
  const [history, setHistory] = useState(loadHistory);
  const [reminders, setReminders] = useState(loadReminders);
  const [admissions, setAdmissions] = useState(loadAdmissions);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((message, type = 'info') => {
    setToast({ message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const handleSaveSettings = (next) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleAddHistory = (item) => {
    setHistory(addHistoryItem(item));
  };

  const handleClearHistory = () => {
    setHistory(clearHistory());
    notify('History clear ho gayi.', 'info');
  };

  const handleUpdateReminders = (next) => {
    setReminders(next);
    saveReminders(next);
  };

  const handleAddReminders = (items) => {
    const next = [...items, ...reminders];
    setReminders(next);
    saveReminders(next);
  };

  const handleUpdateAdmissions = (next) => {
    setAdmissions(next);
    saveAdmissions(next);
  };

  const pendingRemindersCount = reminders.filter((r) => !(r.sentWhatsApp || r.sentEmail)).length;

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'marksheet', label: 'Marks', icon: FileSpreadsheet },
    { id: 'notice', label: 'Notice', icon: FileText },
    { id: 'reminders', label: 'Alerts', icon: Send, badge: pendingRemindersCount },
    { id: 'admission', label: 'Forms', icon: UserPlus },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col max-w-lg mx-auto shadow-xl bg-white relative">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 safe-top px-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-slate-900 truncate leading-tight">
              {TAB_TITLES[tab]}
            </h1>
            <p className="text-[10px] text-slate-500 truncate">
              {settings.schoolName || 'Smart School Automation'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
            tab === 'settings'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
          aria-label="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 bg-slate-50 px-3.5 py-4 pb-24 overflow-y-auto">
        {tab === 'home' && (
          <HomeScreen
            settings={settings}
            history={history}
            pendingRemindersCount={pendingRemindersCount}
            admissionsCount={admissions.length}
            onNavigate={setTab}
            onClearHistory={handleClearHistory}
          />
        )}

        {tab === 'marksheet' && (
          <MarksheetScreen
            settings={settings}
            onAddReminders={handleAddReminders}
            onAddHistory={handleAddHistory}
            notify={notify}
            onNavigate={setTab}
          />
        )}

        {tab === 'notice' && (
          <NoticeScreen
            settings={settings}
            onAddHistory={handleAddHistory}
            notify={notify}
          />
        )}

        {tab === 'reminders' && (
          <RemindersScreen
            settings={settings}
            reminders={reminders}
            onUpdateReminders={handleUpdateReminders}
            onAddReminders={handleAddReminders}
            notify={notify}
          />
        )}

        {tab === 'admission' && (
          <AdmissionScreen
            settings={settings}
            records={admissions}
            onUpdateRecords={handleUpdateAdmissions}
            onAddHistory={handleAddHistory}
            notify={notify}
          />
        )}

        {tab === 'settings' && (
          <SettingsScreen
            settings={settings}
            onSave={handleSaveSettings}
            notify={notify}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto z-30 bg-white/95 backdrop-blur border-t border-slate-200 safe-bottom px-2 pt-1.5">
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active ? 'text-blue-600 bg-blue-50/80' : 'text-slate-500'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <Toast toast={toast} />
    </div>
  );
}
