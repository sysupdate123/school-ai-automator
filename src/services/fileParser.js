import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_INLINE_BASE64_BYTES = 10 * 1024 * 1024; // ~10MB guard for mobile memory

export function detectFileCategory(file) {
  const name = (file?.name || '').toLowerCase();
  const type = (file?.type || '').toLowerCase();

  if (/\.(xlsx|xls|csv)$/i.test(name) || type.includes('spreadsheet') || type === 'text/csv') {
    return 'spreadsheet';
  }
  if (/\.docx$/i.test(name) || type.includes('wordprocessingml')) {
    return 'docx';
  }
  if (/\.pdf$/i.test(name) || type === 'application/pdf') {
    return 'pdf';
  }
  if (/\.(png|jpe?g|webp|bmp|heic)$/i.test(name) || type.startsWith('image/')) {
    return 'image';
  }
  return 'text';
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
 * Resize/compress large mobile camera photos so AI scans are fast & reliable.
 */
async function compressImageFile(file, maxDim = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl });
      };
      img.onerror = () => reject(new Error('Image load nahi ho payi.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Image file read fail hui.'));
    reader.readAsDataURL(file);
  });
}

function normalizeTableText(headers, rows, maxRows = 120) {
  if (!rows.length) return '';
  const slice = rows.slice(0, maxRows);
  const lines = [headers.join(' | ')];
  for (const r of slice) {
    lines.push(headers.map((h) => String(r[h] ?? '').replace(/\s+/g, ' ').trim()).join(' | '));
  }
  if (rows.length > maxRows) {
    lines.push(`... (${rows.length - maxRows} more rows omitted from prompt preview)`);
  }
  return lines.join('\n');
}

/**
 * Unified parser for Excel/CSV, Word (.docx), PDF, Images, and Text files.
 */
export async function parseUploadedFile(file) {
  if (!file) throw new Error('Koi file select nahi ki gayi.');

  const category = detectFileCategory(file);
  const baseMeta = {
    name: file.name,
    size: file.size,
    type: file.type,
    category,
  };

  if (category === 'spreadsheet') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetNames = workbook.SheetNames || [];
    const firstSheetName = sheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    const headers = rows.length ? Object.keys(rows[0]) : [];
    const rawText = normalizeTableText(headers, rows);

    return {
      ...baseMeta,
      kind: 'table',
      sheetNames,
      activeSheet: firstSheetName,
      headers,
      rows,
      rawText,
      isScanned: false,
      inlineData: null,
      previewUrl: null,
    };
  }

  if (category === 'docx') {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const rawText = (result.value || '').trim();
    return {
      ...baseMeta,
      kind: 'text',
      headers: [],
      rows: [],
      rawText,
      isScanned: rawText.length < 20,
      inlineData: null,
      previewUrl: null,
    };
  }

  if (category === 'pdf') {
    const buffer = await file.arrayBuffer();
    let extractedText = '';
    let pageCount = 0;

    try {
      const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
      const pdf = await loadingTask.promise;
      pageCount = pdf.numPages;
      const pagesToRead = Math.min(pageCount, 25);
      const chunks = [];
      for (let i = 1; i <= pagesToRead; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageStr = content.items.map((item) => item.str).join(' ');
        if (pageStr.trim()) {
          chunks.push(`--- Page ${i} ---\n${pageStr.trim()}`);
        }
      }
      extractedText = chunks.join('\n\n');
    } catch (err) {
      console.warn('PDF text extraction fallback to AI binary:', err);
    }

    const isScanned = extractedText.replace(/\s+/g, '').length < 60;
    let inlineData = null;
    if (buffer.byteLength <= MAX_INLINE_BASE64_BYTES) {
      inlineData = {
        mimeType: 'application/pdf',
        data: arrayBufferToBase64(buffer),
      };
    }

    return {
      ...baseMeta,
      kind: 'pdf',
      pageCount,
      headers: [],
      rows: [],
      rawText: extractedText,
      isScanned,
      inlineData,
      previewUrl: null,
    };
  }

  if (category === 'image') {
    const { base64, mimeType, previewUrl } = await compressImageFile(file);
    return {
      ...baseMeta,
      kind: 'image',
      headers: [],
      rows: [],
      rawText: '',
      isScanned: true,
      inlineData: {
        mimeType,
        data: base64,
      },
      previewUrl,
    };
  }

  // Fallback plain text
  const rawText = await file.text();
  return {
    ...baseMeta,
    kind: 'text',
    headers: [],
    rows: [],
    rawText: rawText.trim(),
    isScanned: false,
    inlineData: null,
    previewUrl: null,
  };
}

/**
 * Parse raw pasted CSV/TSV text into table rows offline.
 */
export function parsePastedTable(text) {
  const wb = XLSX.read(text, { type: 'string' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  const headers = rows.length ? Object.keys(rows[0]) : [];
  return { headers, rows };
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
