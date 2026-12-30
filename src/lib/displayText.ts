import type {ContentLang} from '../components/LanguageToggle';
import {pickBilingualText} from './bilingual';

export const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;
export const LATIN_SCRIPT_RE = /[A-Za-z]/;

export function hasBilingualScript(text: string): boolean {
  return !!text && TELUGU_SCRIPT_RE.test(text) && LATIN_SCRIPT_RE.test(text);
}

export function hasTeluguScript(text: string): boolean {
  return !!text && TELUGU_SCRIPT_RE.test(text);
}

/**
 * Strips noisy AP SCERT print page references from display headings only.
 * Never mutates curriculum source data files.
 */
export function stripPrintPageRefs(text: string): string {
  if (!text) return text;
  return text
    .replace(/\s*\((?:TB|WB|WS|pp?\.?|pages?|పేజీలు)[^)]*\)/gi, '')
    .replace(/\s*[—–·-]\s*(?:TB|WB|WS)?\s*(?:pp?\.?|pages?|పేజీలు)\s*[0-9–—\-, ]+/gi, '')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Extracts a single language side cleanly for TTS while keeping empty strings
 * when that language isn't present so callers preserve array indices.
 */
export function pickSpeechSide(text: string, side: 'en' | 'te'): string {
  const clean = text.trim();
  if (!clean) return '';
  const hasTe = TELUGU_SCRIPT_RE.test(clean);
  const hasEn = LATIN_SCRIPT_RE.test(clean);

  if (side === 'te') {
    if (!hasTe) return '';
    return hasEn ? pickBilingualText(clean, 'te') : clean;
  }

  // English side
  if (!hasEn) return '';
  return hasTe ? pickBilingualText(clean, 'en') : clean;
}

export function formatBiForSpeech(enPart: string, tePart: string): string {
  const e = enPart.trim();
  const t = tePart.trim();
  if (e && t) return `${e} (${t})`;
  return e || t;
}

export function resolveUiSide(uiLang: ContentLang | undefined, lang: 'te-IN' | 'en-IN'): 'en' | 'te' {
  if (uiLang === 'en') return 'en';
  if (uiLang === 'te') return 'te';
  return lang === 'en-IN' ? 'en' : 'te';
}
