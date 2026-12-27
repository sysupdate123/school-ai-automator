import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import * as XLSX from 'xlsx';

/**
 * Clean a phone number for WhatsApp wa.me links.
 * Prepends default country code (e.g., 91 for India) when 10 digits are supplied.
 */
export function normalizePhone(rawPhone, countryCode = '91') {
  if (!rawPhone) return '';
  let digits = String(rawPhone).replace(/\D/g, '');
  if (!digits) return '';
  // Remove leading zeros
  digits = digits.replace(/^0+/, '');
  const cc = String(countryCode || '91').replace(/\D/g, '') || '91';
  if (digits.length === 10) {
    return `${cc}${digits}`;
  }
  if (digits.length >= 11) {
    return digits;
  }
  return '';
}

/**
 * Open WhatsApp with pre-filled message (1-tap free deep link).
 */
export function openWhatsApp(phone, message, countryCode = '91') {
  const cleanPhone = normalizePhone(phone, countryCode);
  const encoded = encodeURIComponent(message || '');
  const url = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;

  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

/**
 * Open default Email app with pre-filled to, subject, and body.
 */
export function openEmail(to, subject, body) {
  const cleanTo = String(to || '').trim();
  const params = [];
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  const query = params.length ? `?${params.join('&')}` : '';
  const url = `mailto:${encodeURIComponent(cleanTo)}${query}`;

  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

/**
 * Native share sheet (Android Share) with clipboard fallback.
 */
export async function shareText(title, text) {
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({
        title: title || 'SchoolAI Automator',
        text: text || '',
        dialogTitle: 'Share via WhatsApp / Email / Apps',
      });
      return { ok: true, method: 'native' };
    }
    if (navigator.share) {
      await navigator.share({ title: title || 'SchoolAI', text: text || '' });
      return { ok: true, method: 'web-share' };
    }
  } catch {
    // user cancelled or unavailable
  }
  try {
    await navigator.clipboard.writeText(text || '');
    return { ok: true, method: 'copied' };
  } catch {
    return { ok: false, method: 'none' };
  }
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text || '');
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text || '';
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      document.body.removeChild(ta);
      return false;
    }
  }
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Save & share an Excel (.xlsx) or CSV file on both Android (Capacitor) and Web.
 */
export async function exportSpreadsheet(rows, filenameBase = 'school-report', format = 'xlsx') {
  if (!rows || !rows.length) {
    throw new Error('Export karne ke liye koi data nahi hai.');
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  // Auto-size columns gently
  const cols = Object.keys(rows[0] || {});
  ws['!cols'] = cols.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...rows.slice(0, 60).map((r) => String(r[key] ?? '').length)
    );
    return { wch: Math.min(Math.max(maxLen + 3, 12), 40) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Report');

  const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]/g, '_');
  const ext = format === 'csv' ? 'csv' : 'xlsx';
  const fileName = `${safeName}_${new Date().toISOString().slice(0, 10)}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    let base64Data;
    if (ext === 'csv') {
      const csvStr = XLSX.utils.sheet_to_csv(ws);
      const encoder = new TextEncoder();
      base64Data = arrayBufferToBase64(encoder.encode(csvStr).buffer);
    } else {
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      base64Data = arrayBufferToBase64(out);
    }

    const writeRes = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache,
    });

    await Share.share({
      title: fileName,
      url: writeRes.uri,
      dialogTitle: 'Save or Share File (WhatsApp / Email / Drive)',
    });
    return { ok: true, fileName, native: true };
  }

  // Web browser fallback download
  if (ext === 'csv') {
    const csvStr = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    triggerBrowserDownload(blob, fileName);
  } else {
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([out], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    triggerBrowserDownload(blob, fileName);
  }
  return { ok: true, fileName, native: false };
}

function triggerBrowserDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}
