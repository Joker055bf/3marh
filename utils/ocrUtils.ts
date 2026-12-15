// utils/ocrUtils.ts
import { createWorker } from 'tesseract.js';

// Convert Arabic-Indic numerals to standard Latin digits
export const normalizeArabicNumbers = (text: string): string => {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  
  let result = text;
  for (let i = 0; i < 10; i++) {
    result = result.replace(new RegExp(arabicDigits[i], 'g'), String(i));
    result = result.replace(new RegExp(persianDigits[i], 'g'), String(i));
  }
  return result;
};

// Resize and optimize image for OCR and local storage
export const preprocessImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1600;
        const MAX_HEIGHT = 1600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        // Draw image on canvas
        ctx.drawImage(img, 0, 0, width, height);

        // Export high quality compressed JPEG
        const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.90);
        resolve(optimizedDataUrl);
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

// Nationalities dictionary: English country/nationality to Arabic
const NATIONALITY_TRANSLATION_MAP: Record<string, string> = {
  // Common Asian nationalities
  'INDIA': 'هندي',
  'INDIAN': 'هندي',
  'PAKISTAN': 'باكستاني',
  'PAKISTANI': 'باكستاني',
  'BANGLADESH': 'بنجلاديشي',
  'BANGLADESHI': 'بنجلاديشي',
  'PHILIPPINES': 'فلبيني',
  'FILIPINO': 'فلبيني',
  'PHILIPPINE': 'فلبيني',
  'INDONESIA': 'إندونيسي',
  'INDONESIAN': 'إندونيسي',
  'NEPAL': 'نيبالي',
  'NEPALI': 'نيبالي',
  'NEPALESE': 'نيبالي',
  'SRI LANKA': 'سريلانكي',
  'SRI LANKAN': 'سريلانكي',
  'AFGHANISTAN': 'أفغاني',
  'AFGHAN': 'أفغاني',
  'MYANMAR': 'بورمي',
  'BURMESE': 'بورمي',

  // Arab nationalities
  'YEMEN': 'يمني',
  'YEMENI': 'يمني',
  'EGYPT': 'مصري',
  'EGYPTIAN': 'مصري',
  'SUDAN': 'سوداني',
  'SUDANESE': 'سوداني',
  'SYRIA': 'سوري',
  'SYRIAN': 'سوري',
  'JORDAN': 'أردني',
  'JORDANIAN': 'أردني',
  'PALESTINE': 'فلسطيني',
  'PALESTINIAN': 'فلسطيني',
  'LEBANON': 'لبناني',
  'LEBANESE': 'لبناني',
  'MOROCCO': 'مغربي',
  'MOROCCAN': 'مغربي',
  'TUNISIA': 'تونسي',
  'TUNISIAN': 'تونسي',
  'ALGERIA': 'جزائري',
  'ALGERIAN': 'جزائري',
  'IRAQ': 'عراقي',
  'IRAQI': 'عراقي',
  'SOMALIA': 'صومالي',
  'SOMALI': 'صومالي',
  'MAURITANIA': 'موريتاني',
  'MAURITANIAN': 'موريتاني',
  'SAUDI ARABIA': 'سعودي',
  'SAUDI': 'سعودي',
  'KUWAIT': 'كويتي',
  'KUWAITI': 'كويتي',
  'BAHRAIN': 'بحريني',
  'BAHRAINI': 'بحريني',
  'OMAN': 'عماني',
  'OMANI': 'عماني',
  'UNITED ARAB EMIRATES': 'إماراتي',
  'EMIRATES': 'إماراتي',
  'EMIRATI': 'إماراتي',
  'UAE': 'إماراتي',
  'QATAR': 'قطري',
  'QATARI': 'قطري',

  // African nationalities
  'ETHIOPIA': 'إثيوبي',
  'ETHIOPIAN': 'إثيوبي',
  'CHAD': 'تشادي',
  'CHADIAN': 'تشادي',
  'UGANDA': 'أوغندي',
  'UGANDAN': 'أوغندي',
  'KENYA': 'كيني',
  'KENYAN': 'كيني',
  'NIGERIA': 'نيجيري',
  'NIGERIAN': 'نيجيري',
  'GHANA': 'غاني',
  'GHANAIAN': 'غاني',
  'ERITREA': 'إريتري',
  'ERITREAN': 'إريتري',
  'MALI': 'مالي',
  'MALIAN': 'مالي',
  'NIGER': 'نيجري',
  'NIGERIEN': 'نيجري',

  // Other nationalities
  'TURKEY': 'تركي',
  'TURKISH': 'تركي',
  'UNITED KINGDOM': 'بريطاني',
  'BRITISH': 'بريطاني',
  'UNITED STATES': 'أمريكي',
  'AMERICAN': 'أمريكي',
  'CANADA': 'كندي',
  'CANADIAN': 'كندي',
};

const COMMON_ARABIC_NATIONALITIES = [
  'سعودي', 'سعودية', 'يمني', 'يمنية', 'مصري', 'مصرية', 'سوداني', 'سودانية', 
  'سوري', 'سورية', 'أردني', 'أردنية', 'فلسطيني', 'فلسطينية', 'لبناني', 'لبنانية', 
  'باكستاني', 'باكستانية', 'هندي', 'هندية', 'بنجلاديشي', 'بنجلاديشية', 'فلبيني', 'فلبينية', 
  'إندونيسي', 'إندونيسية', 'مغربي', 'مغربية', 'تونسي', 'تونسية', 'جزائري', 'جزائرية', 
  'إثيوبي', 'إثيوبية', 'تشادي', 'تشادية', 'أفغاني', 'أفغانية', 'نيبالي', 'نيبالية', 
  'سريلانكي', 'سريلانكية', 'أوغندي', 'أوغندية', 'كيني', 'كينية', 'نيجيري', 'نيجيرية',
  'غاني', 'غانية', 'تركي', 'تركية', 'صومالي', 'صومالية', 'إريتري', 'إريترية',
  'بورمي', 'بورمية', 'مالي', 'مالية', 'موريتاني', 'موريتانية', 'عراقي', 'عراقية',
  'كويتي', 'كويتية', 'بحريني', 'بحرينية', 'عماني', 'عمانية', 'إماراتي', 'إماراتية', 'قطري', 'قطرية'
];

const IGNORE_PATTERNS_ARABIC = [
  /المملكة/i,
  /العربية/i,
  /السعودية/i,
  /وزارة/i,
  /الداخلية/i,
  /الأحوال/i,
  /المدنية/i,
  /الهوية/i,
  /الوطنية/i,
  /الإقامة/i,
  /الاقامة/i,
  /مقيم/i,
  /بطاقة/i,
  /رخصة/i,
  /تاريخ/i,
  /الميلاد/i,
  /الانتهاء/i,
  /الإصدار/i,
  /الاصدار/i,
  /المهنة/i,
  /الديانة/i,
  /صاحب العمل/i,
  /مكان/i,
  /الرقم/i,
  /الجنسية/i,
  /الاسم/i,
  /الكامل/i,
  /الجوازات/i,
  /المديرية/i,
  /العامة/i,
  /منشأة/i,
  /المنشأة/i,
  /صلاحية/i,
];

const IGNORE_PATTERNS_ENGLISH = [
  /\bKINGDOM\b/i,
  /\bSAUDI\b/i,
  /\bARABIA\b/i,
  /\bMINISTRY\b/i,
  /\bINTERIOR\b/i,
  /\bIDENTITY\b/i,
  /\bRESIDENT\b/i,
  /\bRESIDENCY\b/i,
  /\bMUQEEM\b/i,
  /\bIQAMA\b/i,
  /\bPASSPORT\b/i,
  /\bPASSPORTS\b/i,
  /\bDIRECTORATE\b/i,
  /\bCIVIL\b/i,
  /\bAFFAIRS\b/i,
  /\bBIRTH\b/i,
  /\bEXPIRY\b/i,
  /\bEXPIRATION\b/i,
  /\bISSUE\b/i,
  /\bOCCUPATION\b/i,
  /\bEMPLOYER\b/i,
  /\bSPONSOR\b/i,
  /\bNATIONALITY\b/i,
  /\bNAME\b/i,
  /\bNUMBER\b/i,
  /\bCARD\b/i,
  /\bDATE\b/i,
  /\bSEX\b/i,
  /\bRELIGION\b/i,
  /\bESTABLISHMENT\b/i,
  /\bVERSION\b/i,
];

export interface ExtractedTenantInfo {
  name?: string;
  nationality?: string;
  idNumber?: string;
  rawText: string;
}

// Clean and format English names to Title Case
const formatEnglishName = (name: string): string => {
  return name
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 0)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

// ---------------------------------------------------------------------------------------------
// Reading Saudi ID cards and iqamas.
// Phone photos of cards are hard for OCR: patterned backgrounds, holograms, small print, and cards
// photographed sideways or upside down. So: the image is cleaned up first (enlarged, grey,
// contrast stretched, and a black-and-white copy), the ID number gets its own digits-only pass,
// numbers are checked with the Saudi ID check digit, and sideways/upside-down photos are turned.
// ---------------------------------------------------------------------------------------------

/** Saudi national ID (starts with 1) and iqama (starts with 2) numbers end in a Luhn check digit. */
export const isValidSaudiId = (id: string): boolean => {
  if (!/^[12]\d{9}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let d = Number(id[i]);
    if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
};

/** Letters OCR often reads in place of digits. */
const DIGIT_LOOKALIKES: Record<string, string> = { O: '0', o: '0', D: '0', Q: '0', I: '1', l: '1', '|': '1', i: '1', Z: '2', z: '2', S: '5', s: '5', B: '8', G: '6', b: '6', g: '9', q: '9', T: '7' };

/** All 10-digit ID/iqama numbers that can be read out of OCR text, best first. */
export const findIdNumbers = (text: string): string[] => {
  const normalized = normalizeArabicNumbers(text);
  const found = new Set<string>();
  // Runs of digits and look-alikes, allowing single spaces/dashes between them.
  const runs = normalized.match(/[0-9OoDQIl|iZzSsBGbgqT](?:[\s\-.]?[0-9OoDQIl|iZzSsBGbgqT]){8,}/g) || [];
  for (const run of runs) {
    const hasDigit = (run.match(/\d/g) || []).length >= 7; // mostly digits, not a word
    if (!hasDigit) continue;
    const digits = run.replace(/[\s\-.]/g, '').split('').map(c => DIGIT_LOOKALIKES[c] ?? c).join('');
    for (let i = 0; i + 10 <= digits.length; i++) found.add(digits.slice(i, i + 10));
  }
  const all = [...found].filter(n => /^\d{10}$/.test(n));
  const score = (n: string) => (isValidSaudiId(n) ? 4 : 0) + (/^[12]/.test(n) ? 2 : 0) + (n.startsWith('2') ? 1 : 0);
  return all.sort((a, b) => score(b) - score(a));
};

const loadImage = (src: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Failed to load image'));
  img.src = src;
});

/**
 * Cleaned-up copies of the photo for OCR (the stored photo is not changed):
 * enlarged to ~2000px, turned by `rotate` degrees, grey with stretched contrast, and a
 * black-and-white copy (Otsu threshold) that strips most of the card's background pattern.
 */
export const prepareForOcr = async (dataUrl: string, rotate = 0): Promise<{ gray: string; bw: string }> => {
  const img = await loadImage(dataUrl);
  const target = 2000;
  const scale = Math.min(3, target / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
  const sideways = rotate === 90 || rotate === 270;
  const canvas = document.createElement('canvas');
  canvas.width = sideways ? h : w;
  canvas.height = sideways ? w : h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { gray: dataUrl, bw: dataUrl };
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotate * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const n = px.length / 4;
  const lum = new Uint8ClampedArray(n);
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const v = Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]);
    lum[i] = v;
    hist[v]++;
  }
  // Contrast stretch between the 2nd and 98th percentiles.
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.02) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.02) { hi = v; break; } }
  const range = Math.max(1, hi - lo);
  const stretched = new Uint8ClampedArray(n);
  const hist2 = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const v = Math.max(0, Math.min(255, Math.round(((lum[i] - lo) * 255) / range)));
    stretched[i] = v;
    hist2[v]++;
  }
  // Otsu threshold for the black-and-white copy.
  let sumAll = 0;
  for (let v = 0; v < 256; v++) sumAll += v * hist2[v];
  let sumB = 0, wB = 0, best = 0, threshold = 128;
  for (let v = 0; v < 256; v++) {
    wB += hist2[v];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sumB += v * hist2[v];
    const between = wB * wF * (sumB / wB - (sumAll - sumB) / wF) ** 2;
    if (between > best) { best = between; threshold = v; }
  }
  for (let i = 0; i < n; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = stretched[i]; }
  ctx.putImageData(data, 0, 0);
  const gray = canvas.toDataURL('image/png');
  for (let i = 0; i < n; i++) { const v = stretched[i] > threshold ? 255 : 0; px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; }
  ctx.putImageData(data, 0, 0);
  const bw = canvas.toDataURL('image/png');
  return { gray, bw };
};

/** Name and nationality (and an ID number, if the digits pass found none) from OCR text. */
export const parseIdText = (rawText: string): Omit<ExtractedTenantInfo, 'rawText'> => {
  const normalizedText = normalizeArabicNumbers(rawText);
  let idNumber: string | undefined;
  let nationality: string | undefined;
  let name: string | undefined;

  // -------------------------------------------------------------
  // 1. EXTRACT 10-DIGIT ID / IQAMA NUMBER
  // -------------------------------------------------------------
  // In Saudi Arabia:
  // Iqama starts with 2 (e.g. 2xxxxxxxxx)
  // National ID starts with 1 (e.g. 1xxxxxxxxx)
  // Border number starts with 3 or 4

  // Check for separated digits (e.g. 2 4 5 1 2 3 4 5 6 7)
  const collapsedSpacesText = normalizedText.replace(/(\d)\s+(\d)/g, '$1$2').replace(/(\d)\s+(\d)/g, '$1$2');

  // Priority 1: Match 10 digits starting with 2 (Iqama) or 1 (National ID)
  const primaryMatches = collapsedSpacesText.match(/\b([12]\d{9})\b/g) || normalizedText.match(/\b([12]\d{9})\b/g);
  if (primaryMatches && primaryMatches.length > 0) {
    // If multiple, prefer one starting with 2 for resident cards, or the first one found
    const iqamaMatch = primaryMatches.find(m => m.startsWith('2'));
    idNumber = iqamaMatch || primaryMatches[0];
  } else {
    // Priority 2: Look around keywords for Iqama / ID
    const keywordRegex = /(?:الإقامة|الاقامة|هوية\s*مقيم|مقيم|Iqama|Residency|Identity|ID)[\s:]*([0-9\s]{10,15})/i;
    const kwMatch = normalizedText.match(keywordRegex);
    if (kwMatch && kwMatch[1]) {
      const digitsOnly = kwMatch[1].replace(/\D/g, '');
      if (digitsOnly.length >= 10) {
        idNumber = digitsOnly.slice(0, 10);
      }
    }
    
    // Priority 3: Relaxed search for any 10 consecutive digits
    if (!idNumber) {
      const any10 = collapsedSpacesText.match(/\b(\d{10})\b/) || normalizedText.match(/\b(\d{10})\b/);
      if (any10) {
        idNumber = any10[1];
      }
    }
  }

  // -------------------------------------------------------------
  // 2. EXTRACT NATIONALITY (Arabic first, English if no Arabic)
  // -------------------------------------------------------------
  // If Saudi ID (starts with 1), nationality is Saudi
  if (idNumber && idNumber.startsWith('1')) {
    nationality = 'سعودي';
  } else {
    // Check after "الجنسية" keyword in Arabic
    const arNatRegex = /الجنسية\s*[:\s-]?\s*([^\n\r,./;]+)/i;
    const arMatch = normalizedText.match(arNatRegex);
    if (arMatch && arMatch[1]) {
      const potential = arMatch[1].trim();
      for (const nat of COMMON_ARABIC_NATIONALITIES) {
        if (potential.includes(nat)) {
          nationality = nat;
          break;
        }
      }
      if (!nationality) {
        // Check if it's an English nationality written after "الجنسية" or "الجنسية / Nationality"
        const upperPotential = potential.toUpperCase();
        for (const [enKey, arVal] of Object.entries(NATIONALITY_TRANSLATION_MAP)) {
          if (upperPotential.includes(enKey)) {
            nationality = arVal;
            break;
          }
        }
      }
    }

    // Check after "Nationality" keyword in English
    if (!nationality) {
      const enNatRegex = /Nationality\s*[:\s-]?\s*([^\n\r,./;]+)/i;
      const enMatch = normalizedText.match(enNatRegex);
      if (enMatch && enMatch[1]) {
        const upperPotential = enMatch[1].trim().toUpperCase();
        for (const [enKey, arVal] of Object.entries(NATIONALITY_TRANSLATION_MAP)) {
          if (upperPotential.includes(enKey)) {
            nationality = arVal;
            break;
          }
        }
        // If not translated to Arabic, keep the cleaned English word
        if (!nationality) {
          const cleanEn = enMatch[1].replace(/[^A-Za-z\s]/g, '').trim();
          if (cleanEn.length >= 3 && cleanEn.length <= 25) {
            nationality = formatEnglishName(cleanEn);
          }
        }
      }
    }

    // Search anywhere in text for common Arabic nationalities
    if (!nationality) {
      for (const nat of COMMON_ARABIC_NATIONALITIES) {
        // Use word boundary for short Arabic words
        const regex = new RegExp(`(^|\\s)${nat}(\\s|$)`);
        if (regex.test(normalizedText)) {
          nationality = nat;
          break;
        }
      }
    }

    // Search anywhere in text for English nationalities (translate to Arabic)
    if (!nationality) {
      const upperText = normalizedText.toUpperCase();
      for (const [enKey, arVal] of Object.entries(NATIONALITY_TRANSLATION_MAP)) {
        const regex = new RegExp(`\\b${enKey}\\b`, 'i');
        if (regex.test(upperText)) {
          nationality = arVal;
          break;
        }
      }
    }
  }

  // -------------------------------------------------------------
  // 3. EXTRACT NAME (Arabic first, English if no Arabic)
  // -------------------------------------------------------------
  const lines = normalizedText
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);

  // Step 3A: Search for ARABIC Name
  // Pattern 1: Look for "الاسم" or "الاسم الكامل" or "اسم المقيم" line
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/الاسم|الاسم الكامل|اسم المقيم|اسم صاحب الهوية/i.test(line)) {
      let cleanName = line
        .replace(/الاسم\s*الكامل|الاسم|اسم\s*المقيم|اسم\s*صاحب\s*الهوية/gi, '')
        .replace(/[:\-–—/]/g, '')
        .trim();
      // Remove non-Arabic or punctuation noise
      const arOnly = cleanName.replace(/[^\u0600-\u06FF\s]/g, '').trim();
      const words = arOnly.split(/\s+/).filter(w => w.length > 1);
      if (words.length >= 2) {
        name = words.join(' ');
        break;
      } else if (i + 1 < lines.length) {
        // Check if the Arabic name is on the next line
        const nextLineAr = lines[i + 1].replace(/[^\u0600-\u06FF\s]/g, '').trim();
        const nextWords = nextLineAr.split(/\s+/).filter(w => w.length > 1);
        if (nextWords.length >= 2 && !IGNORE_PATTERNS_ARABIC.some(pat => pat.test(nextLineAr))) {
          name = nextWords.join(' ');
          break;
        }
      }
    }
  }

  // Pattern 2: Fallback scan for candidate Arabic name lines with 2-5 words
  if (!name) {
    for (const line of lines) {
      const arOnly = line.replace(/[^\u0600-\u06FF\s]/g, '').trim();
      const words = arOnly.split(/\s+/).filter(w => w.length > 1);
      if (words.length >= 2 && words.length <= 5) {
        const isIgnored = IGNORE_PATTERNS_ARABIC.some(pat => pat.test(arOnly));
        if (!isIgnored) {
          name = words.join(' ');
          break;
        }
      }
    }
  }

  // Step 3B: If NO Arabic name found -> Search for ENGLISH Name
  // (User requirement: "ابغى يعرف كل الاقامات الليتي يراها بلعربي اذا مافي عربي بلانجليزي")
  if (!name) {
    // Look for lines after "Name" or lines containing "Name:"
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/\bName\b/i.test(line)) {
        let cleanEn = line
          .replace(/\bName\b/gi, '')
          .replace(/[:\-–—/]/g, '')
          .trim();
        // Remove non-Latin characters
        cleanEn = cleanEn.replace(/[^A-Za-z\s]/g, '').trim();
        const words = cleanEn.split(/\s+/).filter(w => w.length > 1);
        if (words.length >= 2) {
          const isIgnored = IGNORE_PATTERNS_ENGLISH.some(pat => pat.test(cleanEn));
          if (!isIgnored) {
            name = formatEnglishName(words.join(' '));
            break;
          }
        } else if (i + 1 < lines.length) {
          // Check next line for English name
          const nextLineEn = lines[i + 1].replace(/[^A-Za-z\s]/g, '').trim();
          const nextWords = nextLineEn.split(/\s+/).filter(w => w.length > 1);
          if (nextWords.length >= 2) {
            const isIgnored = IGNORE_PATTERNS_ENGLISH.some(pat => pat.test(nextLineEn));
            if (!isIgnored) {
              name = formatEnglishName(nextWords.join(' '));
              break;
            }
          }
        }
      }
    }

    // Fallback: scan lines for 2 to 5 Latin words that don't match ignore words
    if (!name) {
      for (const line of lines) {
        const latinOnly = line.replace(/[^A-Za-z\s]/g, '').trim();
        const words = latinOnly.split(/\s+/).filter(w => w.length > 1);
        if (words.length >= 2 && words.length <= 5) {
          const isIgnored = IGNORE_PATTERNS_ENGLISH.some(pat => pat.test(latinOnly));
          if (!isIgnored) {
            name = formatEnglishName(words.join(' '));
            break;
          }
        }
      }
    }
  }

  return { name: cleanName(name), nationality, idNumber };
};

/** Drops field labels OCR leaves on the name ("الإسم", "اسم", "Name", misread "Neme"...). */
const NAME_LABEL = /^(?:ال)?[اإأآ]?سم[:：]?$|^(?:الكامل|الاسم\S*|name|neme|nane|narne|nam|nme)[:：.]?$/i;
const cleanName = (name?: string): string | undefined => {
  if (!name) return undefined;
  const words = name.split(/\s+/).filter(w => w && !NAME_LABEL.test(w));
  return words.length >= 2 ? words.join(' ') : undefined;
};

export const extractIdDataFromImage = async (
  imageData: string,
  onProgress?: (progress: number) => void
): Promise<ExtractedTenantInfo> => {
  let textWorker: any = null;
  let digitWorker: any = null;
  try {
    [textWorker, digitWorker] = await Promise.all([createWorker('ara+eng'), createWorker('eng')]);
    try {
      await digitWorker.setParameters({ tessedit_char_whitelist: '0123456789', tessedit_pageseg_mode: '11' as any });
    } catch (_) { /* older engines */ }

    const img = await loadImage(imageData);
    const portrait = img.height > img.width * 1.1;
    // Cards are landscape: a portrait photo is most likely sideways. Upside down is tried last.
    const rotations = portrait ? [90, 270, 0] : [0, 180];

    let best: { idNumber?: string; name?: string; nationality?: string; rawText: string; score: number } = { rawText: '', score: -1 };
    for (let r = 0; r < rotations.length; r++) {
      const { gray, bw } = await prepareForOcr(imageData, rotations[r]);
      const [digitsBw, digitsGray] = [
        (await digitWorker.recognize(bw)).data.text || '',
        (await digitWorker.recognize(gray)).data.text || '',
      ];
      try { await textWorker.setParameters({ tessedit_pageseg_mode: '3' as any }); } catch (_) {}
      let text = (await textWorker.recognize(gray)).data.text || '';
      let parsed = parseIdText(text);
      if (!parsed.name) {
        // Sparse-text mode picks up short labelled fields that page mode can miss.
        try { await textWorker.setParameters({ tessedit_pageseg_mode: '11' as any }); } catch (_) {}
        const sparse = (await textWorker.recognize(bw)).data.text || '';
        const p2 = parseIdText(sparse);
        parsed = { name: parsed.name || p2.name, nationality: parsed.nationality || p2.nationality, idNumber: parsed.idNumber || p2.idNumber };
        text = `${text}\n${sparse}`;
      }
      const ids = findIdNumbers(`${digitsBw}\n${digitsGray}\n${text}`);
      const idNumber = ids.find(isValidSaudiId) || ids.find(n => /^[12]/.test(n)) || parsed.idNumber;
      let nationality = parsed.nationality;
      if (idNumber?.startsWith('1') && isValidSaudiId(idNumber)) nationality = 'سعودي';
      const score = (idNumber && isValidSaudiId(idNumber) ? 4 : idNumber ? 1 : 0) + (parsed.name ? 2 : 0) + (nationality ? 1 : 0);
      if (score > best.score) best = { idNumber, name: parsed.name, nationality, rawText: text, score };
      onProgress?.((r + 1) / rotations.length);
      // A checked ID number plus a name: good enough, no need to try other turns.
      if (idNumber && isValidSaudiId(idNumber) && parsed.name) break;
    }
    return { name: best.name, nationality: best.nationality, idNumber: best.idNumber, rawText: best.rawText };
  } catch (error) {
    console.error('OCR Processing error:', error);
    return { rawText: '' };
  } finally {
    await Promise.all([textWorker?.terminate().catch(() => {}), digitWorker?.terminate().catch(() => {})]);
  }
};

// Re-encode an image data URL at a smaller size for storage (OCR still uses the full-size image).
export const shrinkDataUrl = (dataUrl: string, maxSide: number, quality: number): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(dataUrl); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};
