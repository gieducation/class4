import {Pause, Play, Volume2} from 'lucide-react';
import React, {useId} from 'react';
import {useSpeechState} from '../hooks/useSpeechState';
import {
  cycleSpeechRate,
  isAppMuted,
  isSpeechActiveFor,
  pauseSpeech,
  playChime,
  resumeSpeech,
  speakText,
  type SpeechRate,
} from '../lib/audio';
import {hasBilingualScript, pickSpeechSide} from '../lib/displayText';
import type {AppLang} from '../types/curriculum';
import type {ContentLang} from './LanguageToggle';

export interface KidVoiceBarProps {
  text?: string;
  items?: string[];
  lang?: AppLang;
  uiLang?: ContentLang;
  sourceId?: string;
  secondarySourceId?: string;
  labelTe?: string;
  labelEn?: string;
  onToast?: (msg: string) => void;
}

function getSpeedChipMeta(rate: SpeechRate, isEn: boolean) {
  if (rate <= 0.5) {
    return {
      label: isEn ? '🐢 Slow' : '🐢 నెమ్మది',
      toast: isEn ? '🐢 Speed: Slow' : '🐢 వేగం: నెమ్మది',
      cls: 'border-[#9ec8eb] bg-[#edf6ff] text-[#184f80]',
    };
  }
  if (rate >= 1.5) {
    return {
      label: isEn ? '🐇 Fast' : '🐇 వేగం',
      toast: isEn ? '🐇 Speed: Fast' : '🐇 వేగం: వేగం',
      cls: 'border-[#b9dfc6] bg-[#eefaf2] text-[#145a32]',
    };
  }
  return {
    label: isEn ? '▶ Normal' : '▶ సాధారణం',
    toast: isEn ? '▶ Speed: Normal' : '▶ వేగం: సాధారణం',
    cls: 'border-[#f0c64d] bg-[#fff9e6] text-[#5c3e00]',
  };
}

export const KidVoiceBar: React.FC<KidVoiceBarProps> = ({
  text = '',
  items,
  lang = 'te-IN',
  uiLang = 'both',
  sourceId,
  secondarySourceId,
  labelTe = 'TE',
  labelEn = 'EN',
  onToast,
}) => {
  const autoId = useId();
  const speech = useSpeechState();
  const primaryId = sourceId ?? `kvb-${autoId}`;
  const altId = secondarySourceId ?? `${primaryId}-alt`;

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
    else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
    }
  };

  const isEnUi = uiLang === 'en' || (uiLang !== 'te' && lang === 'en-IN');

  const isBi =
    (items && items.some((it) => hasBilingualScript(it))) || (!items && hasBilingualScript(text));

  const enItems = items ? items.map((it) => pickSpeechSide(it, 'en')) : undefined;
  const teItems = items ? items.map((it) => pickSpeechSide(it, 'te')) : undefined;
  const hasEnItems = enItems ? enItems.some((x) => x.trim().length > 0) : false;
  const hasTeItems = teItems ? teItems.some((x) => x.trim().length > 0) : false;

  const showDualBi =
    isBi &&
    uiLang === 'both' &&
    (items ? hasEnItems && hasTeItems : pickSpeechSide(text, 'en') && pickSpeechSide(text, 'te'));

  const handlePlay = (
    targetId: string,
    targetLang: AppLang,
    targetText: string,
    targetItems?: string[],
  ) => {
    if (isAppMuted()) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('dmb-sound-muted'));
      }
      notify(
        targetLang === 'en-IN'
          ? '🔇 Turn on the speaker button at the top!'
          : '🔇 పైనున్న స్పీకర్ బటన్ ఆన్ చేయండి!',
      );
      return;
    }

    const active = isSpeechActiveFor(speech, targetId, targetText, targetLang);
    if (active && speech.status === 'playing') {
      pauseSpeech();
      return;
    }
    if (active && speech.status === 'paused') {
      resumeSpeech();
      return;
    }

    playChime('tap');
    speakText(targetText, targetLang, notify, {
      sourceId: targetId,
      toggle: false,
      items: targetItems,
    });
  };

  const renderSpeakerState = (targetId: string, targetText: string, targetLang: AppLang) => {
    const active = isSpeechActiveFor(speech, targetId, targetText, targetLang);
    const playing = active && speech.status === 'playing';
    const paused = active && speech.status === 'paused';
    const icon = playing ? (
      <Pause className="h-4 w-4 shrink-0 fill-current" />
    ) : paused ? (
      <Play className="h-4 w-4 shrink-0 fill-current" />
    ) : (
      <Volume2 className="h-4 w-4 shrink-0" />
    );
    return {playing, paused, icon};
  };

  const speed = getSpeedChipMeta(speech.rate, isEnUi);

  if (showDualBi) {
    const enText = items ? (enItems?.filter(Boolean).join('. ') ?? '') : pickSpeechSide(text, 'en');
    const teText = items ? (teItems?.filter(Boolean).join('. ') ?? '') : pickSpeechSide(text, 'te');
    const enState = renderSpeakerState(primaryId, enText, 'en-IN');
    const teState = renderSpeakerState(altId, teText, 'te-IN');

    return (
      <div className="inline-flex shrink-0 flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => handlePlay(primaryId, 'en-IN', enText, enItems)}
          aria-pressed={enState.playing || enState.paused}
          aria-label={enState.playing ? 'Pause English' : enState.paused ? 'Resume English' : 'Listen English'}
          className={`inline-flex h-10 items-center gap-1 rounded-full px-3 text-xs font-extrabold text-white shadow-[0_2px_0_rgba(0,0,0,0.18)] active:translate-y-0.5 transition cursor-pointer whitespace-nowrap ${
            enState.playing
              ? 'bg-[#c97a16] ring-2 ring-[#f0c64d]'
              : enState.paused
                ? 'bg-[#2466a8] ring-2 ring-[#9ec8eb]'
                : 'bg-[#2466a8]'
          }`}
        >
          {enState.icon}
          <span>{enState.playing ? 'Pause' : enState.paused ? 'Resume' : labelEn}</span>
        </button>

        <button
          type="button"
          onClick={() => handlePlay(altId, 'te-IN', teText, teItems)}
          aria-pressed={teState.playing || teState.paused}
          aria-label={teState.playing ? 'తెలుగు ఆపండి' : teState.paused ? 'తెలుగు కొనసాగించండి' : 'తెలుగులో వినండి'}
          className={`inline-flex h-10 items-center gap-1 rounded-full px-3 text-xs font-extrabold text-white shadow-[0_2px_0_rgba(0,0,0,0.18)] active:translate-y-0.5 transition cursor-pointer whitespace-nowrap ${
            teState.playing
              ? 'bg-[#c97a16] ring-2 ring-[#f0c64d]'
              : teState.paused
                ? 'bg-[#2466a8] ring-2 ring-[#9ec8eb]'
                : 'bg-[#1b7a45]'
          }`}
        >
          {teState.icon}
          <span>{teState.playing ? 'ఆపండి' : teState.paused ? 'వినండి' : labelTe}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const next = cycleSpeechRate();
            playChime('tap');
            notify(getSpeedChipMeta(next, isEnUi).toast);
          }}
          aria-label={isEnUi ? 'Change reading speed' : 'చదివే వేగం మార్చండి'}
          className={`inline-flex h-10 items-center justify-center rounded-full border-2 px-2.5 text-[11px] font-extrabold active:scale-95 transition whitespace-nowrap shadow-[0_2px_0_rgba(0,0,0,0.06)] cursor-pointer ${speed.cls}`}
        >
          {speed.label}
        </button>
      </div>
    );
  }

  const singleLang: AppLang = isBi ? (uiLang === 'en' ? 'en-IN' : 'te-IN') : lang;
  const singleItems =
    items && isBi ? (singleLang === 'en-IN' ? enItems : teItems) : items;
  const singleText = text.trim()
    ? isBi
      ? pickSpeechSide(text, singleLang === 'en-IN' ? 'en' : 'te') || text
      : text
    : singleItems?.filter(Boolean).join('. ') ?? '';
  const singleState = renderSpeakerState(primaryId, singleText, singleLang);

  return (
    <div className="inline-flex shrink-0 flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => handlePlay(primaryId, singleLang, singleText, singleItems)}
        aria-pressed={singleState.playing || singleState.paused}
        aria-label={
          singleState.playing
            ? singleLang === 'en-IN'
              ? 'Pause reading'
              : 'ఆపండి'
            : singleState.paused
              ? singleLang === 'en-IN'
                ? 'Resume reading'
                : 'కొనసాగించండి'
              : singleLang === 'en-IN'
                ? 'Listen'
                : 'వినండి'
        }
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-[0_2px_0_rgba(0,0,0,0.18)] active:translate-y-0.5 transition cursor-pointer ${
          singleState.playing
            ? 'bg-[#c97a16] ring-2 ring-[#f0c64d]'
            : singleState.paused
              ? 'bg-[#2466a8] ring-2 ring-[#9ec8eb]'
              : 'bg-[#1b7a45]'
        }`}
      >
        {singleState.icon}
      </button>

      <button
        type="button"
        onClick={() => {
          const next = cycleSpeechRate();
          playChime('tap');
          notify(getSpeedChipMeta(next, singleLang === 'en-IN').toast);
        }}
        aria-label={singleLang === 'en-IN' ? 'Change reading speed' : 'చదివే వేగం మార్చండి'}
        className={`inline-flex h-10 items-center justify-center rounded-full border-2 px-2.5 text-[11px] font-extrabold active:scale-95 transition whitespace-nowrap shadow-[0_2px_0_rgba(0,0,0,0.06)] cursor-pointer ${getSpeedChipMeta(speech.rate, singleLang === 'en-IN').cls}`}
      >
        {getSpeedChipMeta(speech.rate, singleLang === 'en-IN').label}
      </button>
    </div>
  );
};
