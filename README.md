# SchoolAI Automator (Android APK + PWA)

School ki daily file scanning, analysis aur parent communication ko minto mein karne ke liye complete hybrid AI tool.

## Features
1. **Marksheet & Attendance Analyzer** — Excel (`.xlsx/.xls/.csv`), PDF, Word, Photo scan → Class average, Pass %, Toppers, Weak Subjects, Low Attendance (`<75%`), Fee Defaulters + **1-tap Queue All Alerts** & **Export Excel**.
2. **Notice / Circular / Question Paper Scanner** — Summary, key dates/deadlines, action items, notes, Hinglish/Hindi/English translation + ready WhatsApp & Email broadcast.
3. **WhatsApp & Email Reminder Queue** — Fees, Absent, Low Attendance, Result, Homework, PTM alerts with **1-tap pre-filled WhatsApp & Email**, sent progress tracker, AI polish, & Excel log export.
4. **Admission Form → Excel Extractor** — Handwritten/printed admission form camera scan → editable table → master `.xlsx` / `.csv` export + confirmation WhatsApp/Email.
5. **Hybrid Engine** — Offline parsing (Excel/CSV/DOCX/digital PDF) bina internet + Free **Gemini AI API key** se high-accuracy OCR & smart summaries.

---

## APK Kaise Banayein?

### Method 1: Free Cloud APK Build (Sabse Fast — ~3 Minutes, GitHub Actions)
1. GitHub.com par ek free account / new repository banayein (e.g. `school-ai-automator`).
2. Is project ki saari files (including `.github/workflows/build-apk.yml`) upload/push karein (`node_modules` aur `dist` upload mat karein).
3. GitHub repo mein **Actions** tab kholein → **Build Android APK** automatic chalega (ya **Run workflow** dabayein).
4. Complete hone par **Artifacts → SchoolAI-Automator-APK** se **`SchoolAI-Automator-debug.apk`** download karein aur apne Android phone mein install karein!

### Method 2: Local PC par APK Compile (Fast Wi-Fi / Android Studio ke saath)
1. Android Studio (or Android SDK + JDK 21) install karein.
2. PowerShell mein is folder mein jakar chalayein:
   ```powershell
   .\build-apk.ps1
   ```
3. Ready APK yahin milegi: `SchoolAI-Automator-debug.apk`.

---

## Gemini Free API Key Setup (1 Minute)
1. App kholein → top-right **Settings** icon tap karein.
2. [Google AI Studio](https://aistudio.google.com/apikey) se free API key banayein.
3. Key paste karke **Test Gemini API Key** dabayein → **Save Settings**.
