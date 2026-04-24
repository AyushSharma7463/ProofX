import crypto from 'crypto';

export interface ExtractedProfile {
  name: string;
  dob: string;
  degree: string;
  documentHash: string;
  sourceSummary: string[];
}

interface UploadLikeFile {
  originalname?: string;
  buffer?: Buffer;
}

interface ExtractionInput {
  files?: UploadLikeFile[];
  fallbackName?: string;
  fallbackDob?: string;
  fallbackDegree?: string;
}

const degreePatterns = [
  { pattern: /b\.?\s?tech/i, value: 'B.Tech' },
  { pattern: /m\.?\s?tech/i, value: 'M.Tech' },
  { pattern: /b\.?\s?sc/i, value: 'B.Sc' },
  { pattern: /m\.?\s?sc/i, value: 'M.Sc' },
  { pattern: /mba/i, value: 'MBA' },
  { pattern: /bca/i, value: 'BCA' },
];

function inferDegree(text: string, fallback?: string) {
  if (fallback?.trim()) {
    return fallback.trim();
  }

  for (const entry of degreePatterns) {
    if (entry.pattern.test(text)) {
      return entry.value;
    }
  }

  return 'B.Tech';
}

function inferDob(text: string, fallback?: string) {
  if (fallback?.trim()) {
    return fallback.trim();
  }

  const isoDateMatch = text.match(/\b(19|20)\d{2}[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])\b/);
  if (isoDateMatch) {
    return isoDateMatch[0].replace(/\//g, '-');
  }

  return '2000-05-10';
}

function inferName(text: string, fallback?: string) {
  if (fallback?.trim()) {
    return fallback.trim();
  }

  const cleaned = text
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(photo|certificate|degree|resume|document|proofx)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const tokens = cleaned.split(' ').filter(Boolean);
  if (tokens.length >= 2) {
    return tokens
      .slice(0, 2)
      .map((token) => token.charAt(0).toUpperCase() + token.slice(1).toLowerCase())
      .join(' ');
  }

  return 'Rahul Sharma';
}

export async function extractProfileFromDocuments(input: ExtractionInput = {}): Promise<ExtractedProfile> {
  const files = input.files || [];
  const text = files.map((file) => file.originalname || '').join(' ');
  const hash = crypto
    .createHash('sha256')
    .update(files.map((file) => file.buffer || Buffer.from(file.originalname || '')).reduce((acc, item) => Buffer.concat([acc, item]), Buffer.alloc(0)))
    .digest('hex');

  const profile = {
    name: inferName(text, input.fallbackName),
    dob: inferDob(text, input.fallbackDob),
    degree: inferDegree(text, input.fallbackDegree),
    documentHash: hash || crypto.createHash('sha256').update(text || 'proofx-demo').digest('hex'),
    sourceSummary: files.length > 0 ? files.map((file) => file.originalname || 'uploaded-document') : ['demo-document'],
  };

  return profile;
}
