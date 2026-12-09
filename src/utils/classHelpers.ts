const ROMAN_TO_NUM: Record<string, string> = {
  vi: '6',
  v: '5',
  iv: '4',
  iii: '3',
  ii: '2',
  i: '1'
};

/**
 * Normalizes student class labels from CSV/Excel/JSON uploads
 * without forcing valid classes (like "4A", "Kelas 4", "IV B", "3C") into "Kelas 1A".
 */
export const normalizeStudentClass = (raw: string): string => {
  const trimmed = (raw || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Kelas 1A';

  let body = trimmed
    .replace(/^(kelas|kls|rombel|rombongan belajar|tingkat)\s*[:.-]?\s*/i, '')
    .trim();
  if (!body) return 'Kelas 1A';

  // Convert leading Roman numerals (I..VI) e.g. "IV A", "IV-B", "VI", "IIIA"
  const romanMatch = body.match(/^(vi|iv|iii|ii|i|v)(?=[\s\-_.]*[a-z]?$|[\s\-_.]+)/i);
  if (romanMatch) {
    const roman = romanMatch[1].toLowerCase();
    const rest = body.slice(romanMatch[0].length).trim();
    body = `${ROMAN_TO_NUM[roman]}${rest ? ` ${rest}` : ''}`.trim();
  }

  // Match "<grade 1-6><optional sep><section letter>" e.g. "4A", "4 A", "4-B", "3C"
  const gradeSectionMatch = body.match(/^([1-6])\s*[-_.]?\s*([a-z])$/i);
  if (gradeSectionMatch) {
    return `Kelas ${gradeSectionMatch[1]}${gradeSectionMatch[2].toUpperCase()}`;
  }

  // Match grade digit only e.g. "4" -> "Kelas 4"
  if (/^[1-6]$/.test(body)) {
    return `Kelas ${body}`;
  }

  // Match grade + custom suffix e.g. "4 Ibnu Sina" -> "Kelas 4 Ibnu Sina"
  if (/^[1-6]\s+/.test(body)) {
    return `Kelas ${body}`;
  }

  return /^kelas\b/i.test(trimmed) ? trimmed : trimmed;
};

/**
 * Natural sort for class labels (Kelas 1, Kelas 1A, Kelas 2A, ..., Kelas 6B)
 */
export const sortClassNames = (classes: string[]): string[] => {
  return [...classes].sort((a, b) =>
    a.localeCompare(b, 'id-ID', { numeric: true, sensitivity: 'base' })
  );
};
