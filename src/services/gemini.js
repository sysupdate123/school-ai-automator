/**
 * Google Gemini REST client (works directly on Android Capacitor & Web).
 * User supplies their own free Gemini API key in Settings.
 */

function extractJson(text) {
  if (!text) throw new Error('AI se khaali response aaya.');
  const trimmed = text.trim();
  // Remove markdown code fences if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    // Try finding first { ... } or [ ... ]
    const firstObj = candidate.indexOf('{');
    const lastObj = candidate.lastIndexOf('}');
    if (firstObj !== -1 && lastObj > firstObj) {
      return JSON.parse(candidate.slice(firstObj, lastObj + 1));
    }
    const firstArr = candidate.indexOf('[');
    const lastArr = candidate.lastIndexOf(']');
    if (firstArr !== -1 && lastArr > firstArr) {
      return JSON.parse(candidate.slice(firstArr, lastArr + 1));
    }
    throw new Error('AI response JSON parse nahi ho paya.');
  }
}

export async function callGemini({
  apiKey,
  model = 'gemini-2.5-flash',
  prompt,
  inlineData = null,
  expectJson = false,
  temperature = 0.2,
}) {
  const key = (apiKey || '').trim();
  if (!key) {
    throw new Error('Gemini API key missing hai. Settings mein jaakar apni free key add karein.');
  }

  const safeModel = (model || 'gemini-2.5-flash').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    safeModel
  )}:generateContent?key=${encodeURIComponent(key)}`;

  const parts = [{ text: prompt }];
  if (inlineData?.data && inlineData?.mimeType) {
    parts.push({
      inline_data: {
        mime_type: inlineData.mimeType,
        data: inlineData.data,
      },
    });
  }

  const body = {
    contents: [{ parts }],
    generationConfig: {
      temperature,
      ...(expectJson ? { responseMimeType: 'application/json' } : {}),
    },
  };

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Internet connection check karein — Gemini API reach nahi ho pa rahi.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const apiMsg = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Gemini Error: ${apiMsg}`);
  }

  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('\n')
      .trim() || '';

  if (!text) {
    throw new Error('Gemini ne koi text return nahi kiya.');
  }

  return expectJson ? extractJson(text) : text;
}

export async function testGeminiKey(apiKey, model = 'gemini-2.5-flash') {
  const reply = await callGemini({
    apiKey,
    model,
    prompt: 'Reply with exactly: OK - SchoolAI Connected',
    temperature: 0,
  });
  return reply;
}

export async function analyzeMarksheetWithAI({ text, inlineData, settings }) {
  const lang = settings.language || 'Hinglish';
  const prompt = `You are a smart school assistant AI for "${settings.schoolName || 'School'}".
Analyze this marksheet / attendance / fee sheet carefully.
Reply in ${lang}.

Return ONLY valid JSON with this exact shape:
{
  "headline": "Short 1-line summary",
  "insights": ["bullet 1", "bullet 2", "bullet 3", "bullet 4"],
  "actionItems": ["urgent action 1", "action 2", "action 3"],
  "parentBroadcast": "Ready WhatsApp message for class parents summarizing update",
  "students": [
    {
      "name": "",
      "rollNo": "",
      "className": "",
      "phone": "",
      "email": "",
      "percentage": null,
      "attendance": null,
      "feeDue": null,
      "status": "Pass/Fail/Low Attendance/Fee Due"
    }
  ]
}
Include up to 30 students in "students" only if data is clearly visible in image/PDF (otherwise return []).

DATA:
${text ? text.slice(0, 18000) : '[See attached file/image]'}`;

  return callGemini({
    apiKey: settings.geminiApiKey,
    model: settings.geminiModel,
    prompt,
    inlineData,
    expectJson: true,
  });
}

export async function scanNoticeWithAI({ text, inlineData, mode = 'summary', settings }) {
  const lang = settings.language || 'Hinglish';
  const modeInstruction =
    mode === 'question_paper'
      ? 'This is a Question Paper / Study Sheet. Extract exam title, total marks, key topics, difficult questions, easy revision notes, and a short student briefing.'
      : mode === 'translate'
      ? `Translate and simplify this notice/circular cleanly into ${lang} so every parent understands easily.`
      : 'This is a School Notice / Circular / Document. Extract summary, key dates/deadlines, who needs to act, and required documents/fees.';

  const prompt = `You are an expert AI school office assistant for "${settings.schoolName || 'School'}".
${modeInstruction}
Write the output in clear, respectful ${lang}.

Return ONLY valid JSON with this exact shape:
{
  "title": "Short title",
  "category": "Circular / Exam / Holiday / Fee / Question Paper / Other",
  "summary": "3-4 line clear summary",
  "keyDates": ["Date/Deadline 1", "Date/Deadline 2"],
  "actionItems": ["Action 1", "Action 2", "Action 3"],
  "notes": ["Detailed point or revision note 1", "point 2", "point 3"],
  "whatsappMessage": "Ready formatted WhatsApp broadcast message with emojis and school name",
  "emailSubject": "Clear email subject line",
  "emailBody": "Polite full email body"
}

DOCUMENT CONTENT:
${text ? text.slice(0, 22000) : '[Read from attached scanned PDF/image]'}`;

  return callGemini({
    apiKey: settings.geminiApiKey,
    model: settings.geminiModel,
    prompt,
    inlineData,
    expectJson: true,
  });
}

export async function extractAdmissionFormsWithAI({ text, inlineData, settings }) {
  const prompt = `You are a precision OCR & data entry AI for Indian schools.
Extract ALL student admission form / student list records from the attached document, handwritten photo, scanned PDF, or text.
Clean phone numbers to digits only. Keep missing fields as empty string "".

Return ONLY valid JSON with this exact shape:
{
  "records": [
    {
      "studentName": "",
      "rollOrFormNo": "",
      "className": "",
      "section": "",
      "dob": "",
      "gender": "",
      "fatherName": "",
      "motherName": "",
      "phone": "",
      "email": "",
      "address": "",
      "previousSchool": "",
      "admissionDate": "",
      "feeStatus": ""
    }
  ],
  "notes": "Any handwriting uncertainty or missing fields to double-check"
}

TEXT (if available):
${text ? text.slice(0, 18000) : '[Read directly from attached image/PDF]'}`;

  return callGemini({
    apiKey: settings.geminiApiKey,
    model: settings.geminiModel,
    prompt,
    inlineData,
    expectJson: true,
  });
}

export async function polishMessageWithAI({ draft, purpose, language, settings }) {
  const prompt = `Rewrite this school message for parents in polite, clear ${language || settings.language || 'Hinglish'}.
School Name: ${settings.schoolName || 'School'}
Purpose: ${purpose || 'Parent Communication'}
Sender: ${settings.senderName || 'School Office'}

Keep it concise, ready to send on WhatsApp/Email, and do not invent fake dates/amounts.
Draft:
${draft}`;

  return callGemini({
    apiKey: settings.geminiApiKey,
    model: settings.geminiModel,
    prompt,
    expectJson: false,
    temperature: 0.4,
  });
}
