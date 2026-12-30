let audioCtx: AudioContext | null = null;
let voiceWarned = false;
const MUTE_KEY = 'dmb_global_muted_v1';
let muted = false;
try {
  muted = typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === 'true';
} catch {}
export function isAppMuted(): boolean {
  return muted;
}
export function setAppMuted(value: boolean): void {
  muted = value;
  try {
    window.localStorage.setItem(MUTE_KEY, String(value));
  } catch {}
  if (value) {
    stopSpeech();
    if (audioCtx && audioCtx.state === 'running') void audioCtx.suspend().catch(() => {});
  }
}

export type SpeechStatus = 'idle' | 'playing' | 'paused';

export const SPEECH_RATES = [0.5, 1, 1.5] as const;
export type SpeechRate = (typeof SPEECH_RATES)[number];

export interface SpeechSnapshot {
  status: SpeechStatus;
  sourceId: string | null;
  text: string;
  lang: 'te-IN' | 'en-IN';
  chunkIndex: number;
  chunkCount: number;
  itemIndex: number;
  rate: SpeechRate;
}

export interface SpeakOptions {
  /** Stable identifier so a specific button/card can toggle Play → Stop cleanly. */
  sourceId?: string;
  /** If true (default false), tapping the same active source stops playback instead of restarting. */
  toggle?: boolean;
  /** If false, skip speaking when another voice clip is already playing or paused. */
  interrupt?: boolean;
  /** Optional local MP3 URL; falls back cleanly to speech synthesis if missing or unplayable. */
  audioSrc?: string;
  /** Optional list of logical lines/rows/words to keep speech.itemIndex synced 1:1 with the UI. */
  items?: string[];
}

const RATE_STORAGE_KEY = 'dmb_speech_rate_v1';
const VOICE_PREFS_STORAGE_KEY = 'dmb_voice_prefs_v1';
const CHUNK_GAP_MS = 240;

type VoicePrefs = {
  te?: string;
  en?: string;
};

function loadSavedRate(): SpeechRate {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(RATE_STORAGE_KEY);
    const num = Number(raw);
    if (SPEECH_RATES.includes(num as SpeechRate)) {
      return num as SpeechRate;
    }
  } catch {
    // Ignore storage errors
  }
  return 1;
}

function loadVoicePrefs(): VoicePrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VOICE_PREFS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      return {
        te: typeof obj.te === 'string' && obj.te.trim() ? obj.te : undefined,
        en: typeof obj.en === 'string' && obj.en.trim() ? obj.en : undefined,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function saveVoicePrefs(prefs: VoicePrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

function langKey(lang: 'te-IN' | 'en-IN'): 'te' | 'en' {
  return lang.startsWith('te') ? 'te' : 'en';
}

export function getTtsRateFor(rate: SpeechRate): number {
  if (rate <= 0.5) return 0.55;
  if (rate >= 1.5) return 1.1;
  return 0.8;
}

function applyPreservesPitch(audio: HTMLAudioElement): void {
  const anyAudio = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  try {
    anyAudio.preservesPitch = true;
    anyAudio.mozPreservesPitch = true;
    anyAudio.webkitPreservesPitch = true;
  } catch {
    // Ignore browser quirks
  }
}

let currentRate: SpeechRate = loadSavedRate();
let voicePrefs: VoicePrefs = loadVoicePrefs();
let voicesLoaded = false;

const IDLE_SNAPSHOT: SpeechSnapshot = {
  status: 'idle',
  sourceId: null,
  text: '',
  lang: 'te-IN',
  chunkIndex: 0,
  chunkCount: 0,
  itemIndex: -1,
  rate: currentRate,
};

let snapshot: SpeechSnapshot = IDLE_SNAPSHOT;
const listeners = new Set<() => void>();
const voiceListeners = new Set<() => void>();

// Internal playback queue & generation guard so cancel() callbacks never leak into the next session.
let sessionId = 0;
let chunks: string[] = [];
let chunkToItem: number[] = [];
let currentChunk = 0;
let currentLang: 'te-IN' | 'en-IN' = 'te-IN';
let currentText = '';
let currentSourceId: string | null = null;
let activeFallback: ((message: string) => void) | undefined;
let activeAudio: HTMLAudioElement | null = null;
let activeAudioSrc: string | null = null;
let pauseKeepAliveTimer: number | null = null;
let listenersAttached = false;

function disposeActiveAudio(): void {
  if (!activeAudio) return;
  const el = activeAudio;
  activeAudio = null;
  activeAudioSrc = null;
  try {
    el.onended = null;
    el.onerror = null;
    el.pause();
    el.currentTime = 0;
    el.removeAttribute('src');
    el.load();
  } catch {
    // Ignore media teardown quirks
  }
}

function emit(): void {
  listeners.forEach((cb) => cb());
}

function emitVoices(): void {
  voiceListeners.forEach((cb) => cb());
}

function setSnapshot(next: SpeechSnapshot): void {
  snapshot = next;
  emit();
}

export function getSpeechSnapshot(): SpeechSnapshot {
  return snapshot;
}

export function getSpeechRate(): SpeechRate {
  return currentRate;
}

export function setSpeechRate(rate: SpeechRate): void {
  if (!SPEECH_RATES.includes(rate)) return;
  currentRate = rate;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(rate));
    }
  } catch {
    // Ignore storage errors
  }

  if (activeAudio) {
    try {
      applyPreservesPitch(activeAudio);
      activeAudio.playbackRate = currentRate;
    } catch {
      // Ignore
    }
    setSnapshot({
      ...snapshot,
      rate: currentRate,
    });
    return;
  }

  if (snapshot.status === 'playing' && chunks.length > 0) {
    // Smoothly restart the current sentence chunk at the new speed without losing place.
    sessionId += 1;
    const activeSession = sessionId;
    clearPauseTimer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    speakChunkAt(currentChunk, activeSession);
    return;
  }

  setSnapshot({
    ...snapshot,
    rate: currentRate,
  });
}

export function cycleSpeechRate(): SpeechRate {
  const idx = SPEECH_RATES.indexOf(currentRate);
  const next = SPEECH_RATES[(idx + 1) % SPEECH_RATES.length];
  setSpeechRate(next);
  return next;
}

export function subscribeSpeech(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeVoices(listener: () => void): () => void {
  attachGlobalLifecycleListeners();
  voiceListeners.add(listener);
  return () => {
    voiceListeners.delete(listener);
  };
}

export function isSpeechActiveFor(
  state: SpeechSnapshot,
  sourceId: string,
  text: string,
  lang: 'te-IN' | 'en-IN',
): boolean {
  if (state.status === 'idle') return false;
  if (state.sourceId && sourceId) {
    return state.sourceId === sourceId;
  }
  return state.text === text && state.lang === lang;
}

function clearPauseTimer(): void {
  if (pauseKeepAliveTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pauseKeepAliveTimer);
    pauseKeepAliveTimer = null;
  }
}

export function scoreVoice(voice: SpeechSynthesisVoice, lang: 'te-IN' | 'en-IN'): number {
  const vLang = (voice.lang || '').toLowerCase().replace('_', '-');
  const target = lang.toLowerCase();
  const targetPrefix = target.startsWith('te') ? 'te' : 'en';
  const name = (voice.name || '').toLowerCase();

  let score = 0;

  if (vLang === target) {
    score += 100;
  } else if (targetPrefix === 'en' && (vLang === 'en-gb' || vLang === 'en-us')) {
    score += 45;
  } else if (vLang.startsWith(targetPrefix)) {
    score += 40;
  } else {
    return -1;
  }

  if (name.includes('google')) {
    score += 30;
  }
  if (name.includes('natural') || name.includes('neural') || name.includes('enhanced')) {
    score += 20;
  }

  return score;
}

export function areVoicesLoaded(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const list = window.speechSynthesis.getVoices();
  if (list.length > 0) voicesLoaded = true;
  return voicesLoaded;
}

export interface VoiceCheckSummary {
  supported: boolean;
  total: number;
  teCount: number;
  enCount: number;
  bestTeLabel: string;
  bestEnLabel: string;
}

export function getAvailableVoices(lang: 'te-IN' | 'en-IN'): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) voicesLoaded = true;
  return voices
    .map((voice) => ({voice, score: scoreVoice(voice, lang)}))
    .filter((item) => item.score >= 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.voice.localService) - Number(a.voice.localService) ||
        a.voice.name.localeCompare(b.voice.name),
    )
    .map((item) => item.voice);
}

export function refreshVoicesAndCheck(): VoiceCheckSummary {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  if (!supported) {
    emitVoices();
    return {
      supported: false,
      total: 0,
      teCount: 0,
      enCount: 0,
      bestTeLabel: '',
      bestEnLabel: '',
    };
  }

  const all = window.speechSynthesis.getVoices();
  if (all.length > 0) voicesLoaded = true;
  const teVoices = getAvailableVoices('te-IN');
  const enVoices = getAvailableVoices('en-IN');

  if (teVoices.length > 0) {
    voiceWarned = false;
  }

  emitVoices();

  return {
    supported: true,
    total: all.length,
    teCount: teVoices.length,
    enCount: enVoices.length,
    bestTeLabel: teVoices.length > 0 ? getBestVoiceLabel('te-IN') : '',
    bestEnLabel: enVoices.length > 0 ? getBestVoiceLabel('en-IN') : '',
  };
}

export function getPreferredVoiceURI(lang: 'te-IN' | 'en-IN'): string {
  return voicePrefs[langKey(lang)] ?? '';
}

export function setPreferredVoiceURI(lang: 'te-IN' | 'en-IN', uri: string): void {
  const key = langKey(lang);
  const cleaned = uri.trim();
  if (cleaned) {
    voicePrefs = {...voicePrefs, [key]: cleaned};
  } else {
    const next = {...voicePrefs};
    delete next[key];
    voicePrefs = next;
  }
  saveVoicePrefs(voicePrefs);
  emitVoices();
}

function getBestVoice(lang: 'te-IN' | 'en-IN'): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const available = getAvailableVoices(lang);
  if (available.length === 0) return undefined;

  const preferredUri = getPreferredVoiceURI(lang);
  if (preferredUri) {
    const manual = available.find((v) => v.voiceURI === preferredUri);
    if (manual) return manual;
  }

  return available[0];
}

export function getBestVoiceLabel(lang: 'te-IN' | 'en-IN'): string {
  const best = getBestVoice(lang);
  if (!best) return lang.startsWith('te') ? 'తెలుగు వాయిస్ లేదు' : 'Default Voice';
  return `${best.name} (${best.lang})`;
}

export function normalizeSpeechText(rawText: string, lang: 'te-IN' | 'en-IN'): string {
  let text = rawText;

  // Clean poetic separators that TTS engines stumble on.
  text = text
    .replace(/॥[^॥]*॥/g, '. ')
    .replace(/[।॥]/g, '. ')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\s*·\s*/g, ', ');

  // Pronounce Telugu math symbols clearly for children.
  if (lang.startsWith('te')) {
    text = text
      .replace(/\+/g, ' ప్లస్ ')
      .replace(/[−–]/g, ' మైనస్ ')
      .replace(/×/g, ' ఇంటూ ')
      .replace(/÷/g, ' భాగించు ')
      .replace(/=/g, ' సమానం ');
  }

  return text
    .replace(/[^\S\r\n]+/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function attachGlobalLifecycleListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  if ('speechSynthesis' in window) {
    // Pre-warm voices on Android Chrome so the first tap finds Telugu voices reliably.
    const initialList = window.speechSynthesis.getVoices();
    if (initialList.length > 0) voicesLoaded = true;
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      const updated = window.speechSynthesis.getVoices();
      if (updated.length > 0) voicesLoaded = true;
      if (getAvailableVoices('te-IN').length > 0) {
        voiceWarned = false;
      }
      emitVoices();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (snapshot.status !== 'idle') {
        stopSpeech();
      }
      return;
    }
    refreshVoicesAndCheck();
  });
  window.addEventListener('focus', () => {
    refreshVoicesAndCheck();
  });
  window.addEventListener('pagehide', () => stopSpeech());
  window.addEventListener('beforeunload', () => stopSpeech());
}

/**
 * Splits longer passages into short sentence/verse chunks so Android Chrome never drops
 * long utterances after ~15s and Pause / Resume / Replay respond cleanly.
 */
function splitIntoChunks(rawText: string): string[] {
  const normalized = rawText.replace(/[^\S\r\n]+/g, ' ').trim();
  if (!normalized) return [];

  const parts = normalized
    .split(/(?<=[.!?।॥])\s+|\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const result: string[] = [];
  for (const part of parts) {
    if (part.length <= 150) {
      result.push(part);
      continue;
    }
    const subParts = part.split(/(?<=[,;:])\s+/);
    let buffer = '';
    for (const sub of subParts) {
      if (buffer && buffer.length + sub.length + 1 > 150) {
        result.push(buffer.trim());
        buffer = sub;
      } else {
        buffer = buffer ? `${buffer} ${sub}` : sub;
      }
    }
    if (buffer.trim()) result.push(buffer.trim());
  }

  return result.length > 0 ? result : [normalized];
}

function speakChunkAt(index: number, activeSession: number): void {
  if (activeSession !== sessionId) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    stopSpeech();
    return;
  }

  if (index >= chunks.length) {
    clearPauseTimer();
    chunks = [];
    chunkToItem = [];
    currentChunk = 0;
    setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    return;
  }

  const synth = window.speechSynthesis;
  const match = getBestVoice(currentLang);
  currentChunk = index;

  setSnapshot({
    status: 'playing',
    sourceId: currentSourceId,
    text: currentText,
    lang: currentLang,
    chunkIndex: index,
    chunkCount: chunks.length,
    itemIndex: index < chunkToItem.length ? chunkToItem[index] : index,
    rate: currentRate,
  });

  const scheduleNext = (nextIndex: number) => {
    clearPauseTimer();
    if (nextIndex >= chunks.length) {
      speakChunkAt(nextIndex, activeSession);
      return;
    }
    pauseKeepAliveTimer = window.setTimeout(() => {
      pauseKeepAliveTimer = null;
      if (activeSession !== sessionId) return;
      if (snapshot.status === 'paused') return;
      speakChunkAt(nextIndex, activeSession);
    }, CHUNK_GAP_MS);
  };

  try {
    const utter = new SpeechSynthesisUtterance(chunks[index]);
    utter.lang = match ? match.lang : currentLang;
    if (match) utter.voice = match;
    utter.rate = getTtsRateFor(currentRate);
    utter.pitch = 1;

    utter.onend = () => {
      if (activeSession !== sessionId) return;
      if (snapshot.status === 'paused') return;
      scheduleNext(index + 1);
    };

    utter.onerror = (event) => {
      if (activeSession !== sessionId) return;
      if (event.error === 'canceled' || event.error === 'interrupted') return;
      if (index + 1 < chunks.length) {
        scheduleNext(index + 1);
      } else {
        stopSpeech();
      }
    };

    synth.speak(utter);
  } catch {
    playChime('tap');
    stopSpeech();
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChime(type: 'tap' | 'success' | 'retry' | 'star' = 'tap'): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playNote = (
    freq: number,
    start: number,
    duration: number,
    gainVal: number,
    wave: OscillatorType,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (type === 'tap') {
    playNote(520, now, 0.08, 0.05, 'sine');
  } else if (type === 'success') {
    playNote(523.25, now, 0.14, 0.08, 'triangle');
    playNote(659.25, now + 0.08, 0.16, 0.08, 'triangle');
    playNote(783.99, now + 0.16, 0.24, 0.09, 'triangle');
  } else if (type === 'star') {
    playNote(587.33, now, 0.12, 0.08, 'triangle');
    playNote(739.99, now + 0.07, 0.14, 0.08, 'triangle');
    playNote(880, now + 0.14, 0.16, 0.08, 'triangle');
    playNote(1174.66, now + 0.22, 0.3, 0.09, 'sine');
  } else if (type === 'retry') {
    playNote(280, now, 0.14, 0.06, 'sine');
    playNote(230, now + 0.1, 0.18, 0.06, 'sine');
  }
}

export function stopSpeech(): void {
  sessionId += 1;
  clearPauseTimer();
  chunks = [];
  chunkToItem = [];
  currentChunk = 0;
  disposeActiveAudio();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser quirks
    }
  }

  if (snapshot.status !== 'idle') {
    setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
  }
}

export function pauseSpeech(): void {
  if (snapshot.status !== 'playing') return;

  if (activeAudio) {
    try {
      activeAudio.pause();
    } catch {
      // Ignore
    }
    setSnapshot({
      ...snapshot,
      status: 'paused',
      rate: currentRate,
    });
    return;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  sessionId += 1;
  clearPauseTimer();
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
  setSnapshot({
    ...snapshot,
    status: 'paused',
    chunkIndex: currentChunk,
    itemIndex: currentChunk < chunkToItem.length ? chunkToItem[currentChunk] : currentChunk,
    rate: currentRate,
  });
}

export function resumeSpeech(): void {
  if (snapshot.status !== 'paused') return;

  if (activeAudio) {
    const el = activeAudio;
    const activeSession = sessionId;
    try {
      applyPreservesPitch(el);
      el.playbackRate = currentRate;
    } catch {
      // Ignore
    }
    setSnapshot({
      ...snapshot,
      status: 'playing',
      rate: currentRate,
    });
    el.play().catch(() => {
      if (activeSession !== sessionId) return;
      disposeActiveAudio();
      startSpeechSynthesis(currentText, currentLang, currentSourceId, activeFallback);
    });
    return;
  }

  if (chunks.length === 0) return;
  sessionId += 1;
  const activeSession = sessionId;
  speakChunkAt(currentChunk, activeSession);
}

export function replaySpeech(): void {
  if (!currentText || snapshot.status === 'idle') return;

  if (activeAudio && activeAudioSrc) {
    try {
      activeAudio.currentTime = 0;
      applyPreservesPitch(activeAudio);
      activeAudio.playbackRate = currentRate;
      activeAudio.play().catch(() => {
        disposeActiveAudio();
        startSpeechSynthesis(currentText, currentLang, currentSourceId, activeFallback);
      });
      setSnapshot({
        ...snapshot,
        status: 'playing',
        rate: currentRate,
      });
      return;
    } catch {
      disposeActiveAudio();
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  sessionId += 1;
  clearPauseTimer();
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
  if (chunks.length === 0) {
    chunks = splitIntoChunks(normalizeSpeechText(currentText, currentLang));
    chunkToItem = chunks.map((_, idx) => idx);
  }
  currentChunk = 0;
  speakChunkAt(0, sessionId);
}

function startSpeechSynthesis(
  clean: string,
  lang: 'te-IN' | 'en-IN',
  sourceId: string | null,
  onFallback?: (message: string) => void,
  items?: string[],
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    playChime('tap');
    if (onFallback) {
      onFallback('ఈ పరికరంలో వాయిస్ సదుపాయం అందుబాటులో లేదు.');
    }
    if (snapshot.status !== 'idle') {
      setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    }
    return;
  }

  const synth = window.speechSynthesis;
  const match = getBestVoice(lang);
  if (!match && lang.startsWith('te')) {
    playChime('tap');
    if (!voiceWarned && onFallback) {
      voiceWarned = true;
      onFallback(
        'తెలుగు వాయిస్ కోసం: Settings → Text-to-speech → Google → Install voice data → తెలుగు ఇన్‌స్టాల్ చేయండి.',
      );
    }
    if (snapshot.status !== 'idle') {
      setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    }
    return;
  }

  sessionId += 1;
  const activeSession = sessionId;
  clearPauseTimer();
  try {
    synth.cancel();
  } catch {
    // Ignore
  }

  const nextChunks: string[] = [];
  const nextMap: number[] = [];

  if (items && items.length > 0) {
    for (let i = 0; i < items.length; i += 1) {
      const subChunks = splitIntoChunks(items[i] ?? '');
      for (const sc of subChunks) {
        const norm = normalizeSpeechText(sc, lang);
        if (norm) {
          nextChunks.push(norm);
          nextMap.push(i);
        }
      }
    }
  } else {
    const normalized = normalizeSpeechText(clean, lang);
    if (normalized) {
      const split = splitIntoChunks(normalized);
      split.forEach((sc, idx) => {
        nextChunks.push(sc);
        nextMap.push(idx);
      });
    }
  }

  if (nextChunks.length === 0) {
    chunks = [];
    chunkToItem = [];
    currentChunk = 0;
    if (snapshot.status !== 'idle') {
      setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    }
    return;
  }

  currentText = clean;
  currentLang = lang;
  currentSourceId = sourceId;
  activeFallback = onFallback;
  chunks = nextChunks;
  chunkToItem = nextMap;
  currentChunk = 0;

  speakChunkAt(0, activeSession);
}

function startAudioFile(
  audioSrc: string,
  clean: string,
  lang: 'te-IN' | 'en-IN',
  sourceId: string | null,
  onFallback?: (message: string) => void,
): void {
  sessionId += 1;
  const activeSession = sessionId;
  clearPauseTimer();
  disposeActiveAudio();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }

  currentText = clean;
  currentLang = lang;
  currentSourceId = sourceId;
  activeFallback = onFallback;
  chunks = [];
  chunkToItem = [];
  currentChunk = 0;

  try {
    const audio = new Audio(audioSrc);
    audio.preload = 'auto';
    applyPreservesPitch(audio);
    audio.playbackRate = currentRate;
    activeAudio = audio;
    activeAudioSrc = audioSrc;

    let fellBack = false;
    const fallbackToTts = () => {
      if (fellBack || activeSession !== sessionId) return;
      fellBack = true;
      disposeActiveAudio();
      startSpeechSynthesis(clean, lang, sourceId, onFallback);
    };

    audio.onended = () => {
      if (activeSession !== sessionId) return;
      disposeActiveAudio();
      setSnapshot({...IDLE_SNAPSHOT, rate: currentRate});
    };

    audio.onerror = () => {
      fallbackToTts();
    };

    setSnapshot({
      status: 'playing',
      sourceId,
      text: clean,
      lang,
      chunkIndex: 0,
      chunkCount: 1,
      itemIndex: 0,
      rate: currentRate,
    });

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (activeSession !== sessionId) return;
        if ((err as DOMException)?.name === 'AbortError') return;
        fallbackToTts();
      });
    }
  } catch {
    disposeActiveAudio();
    startSpeechSynthesis(clean, lang, sourceId, onFallback);
  }
}

export function speakText(
  text: string,
  lang: 'te-IN' | 'en-IN' = 'te-IN',
  onFallback?: (message: string) => void,
  options?: SpeakOptions,
): void {
  attachGlobalLifecycleListeners();
  if (muted) {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('dmb-sound-muted'));
    return;
  }
  const clean = text.trim() || (options?.items?.filter((x) => x.trim()).join(' ') ?? '');
  if (!clean) return;

  const sourceId = options?.sourceId ?? null;

  const isSameActive =
    snapshot.status !== 'idle' && isSpeechActiveFor(snapshot, sourceId ?? '', clean, lang);

  if (options?.toggle !== false && isSameActive) {
    if (snapshot.status === 'playing') {
      pauseSpeech();
      return;
    }
    if (snapshot.status === 'paused') {
      resumeSpeech();
      return;
    }
  }

  if (options?.interrupt === false && snapshot.status !== 'idle') {
    return;
  }

  if (options?.audioSrc) {
    startAudioFile(options.audioSrc, clean, lang, sourceId, onFallback);
    return;
  }

  disposeActiveAudio();
  startSpeechSynthesis(clean, lang, sourceId, onFallback, options?.items);
}

export function splitTeluguGraphemes(word: string): string[] {
  if (!word) return [];
  const clean = word.trim();
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter('te', {granularity: 'grapheme'});
    return [...seg.segment(clean)].map((part) => part.segment);
  }
  return Array.from(clean);
}

attachGlobalLifecycleListeners();
