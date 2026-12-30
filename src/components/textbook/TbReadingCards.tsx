import {ChevronDown, ChevronUp} from 'lucide-react';
import React, {useState} from 'react';
import {useSpeechState} from '../../hooks/useSpeechState';
import {assetUrl} from '../../lib/assetUrl';
import {isSpeechActiveFor, playChime, speakText} from '../../lib/audio';
import {uiLabel} from '../../lib/bilingual';
import {stripPrintPageRefs} from '../../lib/displayText';
import type {AppLang} from '../../types/curriculum';
import type {TextbookCard} from '../../types/textbook';
import {KidVoiceBar} from '../KidVoiceBar';
import type {ContentLang} from '../LanguageToggle';
import {SpeakButton} from '../SpeakButton';
import {SuriCheerSticker} from '../SuriCheerSticker';

type RhymeProps = {
  card: Extract<TextbookCard, {type: 'rhyme'}>;
  lang: AppLang;
  uiLang?: ContentLang;
  onComplete: () => void;
  isDone: boolean;
  onToast: (msg: string) => void;
};

function cleanVerseForSpeech(line: string): string {
  return line
    .replace(/^\s*\d+\.\s*/, '')
    .replace(/॥[^॥]*॥/g, '')
    .replace(/[।॥]/g, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const RhymeCard: React.FC<RhymeProps> = ({
  card,
  lang,
  uiLang = 'te',
  onComplete,
  isDone,
  onToast,
}) => {
  const [showOutcomes, setShowOutcomes] = useState(false);
  const speech = useSpeechState();
  const poemSourceId = `rhyme-full-${card.title}`;
  const speechLines = card.lines.map(cleanVerseForSpeech);
  const isPoemPlaying = speech.sourceId === poemSourceId && speech.status !== 'idle';
  const focusPrefix = lang === 'en-IN' ? 'Focus: ' : 'అక్షరాలు: ';
  const isEn = lang === 'en-IN' || uiLang === 'en';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#1b7a45]">
            {focusPrefix}
            {card.focusLetters.join(', ')}
          </p>
          <h3 className="text-xl font-extrabold text-[#17302b]">{stripPrintPageRefs(card.title)}</h3>
        </div>
        <KidVoiceBar
          items={speechLines}
          lang={lang}
          uiLang={uiLang}
          sourceId={poemSourceId}
          onToast={onToast}
        />
      </div>

      <SuriCheerSticker
        compact
        tone="hint"
        text={
          isEn
            ? 'Follow the glowing line as I sing, or tap any line!'
            : 'మెరుస్తున్న పంక్తిని చూస్తూ వినండి! ఏ పంక్తినైనా నొక్కి మళ్ళీ వినవచ్చు.'
        }
      />

      {/* Collapsible Learning Outcomes (clean for kids, available for teachers/parents) */}
      <div className="rounded-2xl border border-[#d6e8dc] bg-[#f6fbf7]">
        <button
          type="button"
          onClick={() => setShowOutcomes((v) => !v)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-extrabold text-[#2b5240] cursor-pointer"
        >
          <span>
            {uiLabel(
              uiLang,
              `అభ్యసన ఫలితాలు (${card.outcomes.length})`,
              `Learning Outcomes (${card.outcomes.length})`,
              `అభ్యసన ఫలితాలు (Learning Outcomes · ${card.outcomes.length})`,
            )}
          </span>
          {showOutcomes ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </button>
        {showOutcomes && (
          <ul className="space-y-1 border-t border-[#dcece2] px-4 py-3 text-xs leading-relaxed text-[#2f4d3f]">
            {card.outcomes.map((o, i) => (
              <li key={i} className="whitespace-pre-line">• {o}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Rhyme verses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-2xl border border-[#eadfbe] bg-[#fffdf7] p-4">
        {card.lines.map((line, idx) => {
          const lineSourceId = `rhyme-${card.title}-${idx}`;
          const lineSpeech = speechLines[idx];
          const isActive =
            (isPoemPlaying && idx === speech.itemIndex) ||
            isSpeechActiveFor(speech, lineSourceId, lineSpeech, lang);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                playChime('tap');
                speakText(lineSpeech || line, lang, onToast, {
                  sourceId: lineSourceId,
                  toggle: true,
                });
              }}
              aria-pressed={isActive}
              className={`text-left rounded-xl px-2.5 py-2 text-sm sm:text-base font-bold transition cursor-pointer whitespace-pre-line min-h-[44px] ${
                isActive
                  ? 'bg-[#ffefb3] text-[#4f3300] ring-2 ring-[#e6b422]'
                  : 'text-[#17302b] hover:bg-[#fff3cc] active:scale-[0.99]'
              }`}
            >
              {isActive ? '🔊 ' : ''}
              {line}
            </button>
          );
        })}
      </div>

      {card.image && (
        <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-1.5">
          <img
            src={assetUrl(card.image)}
            alt={card.imageCaption ?? card.title}
            referrerPolicy="no-referrer"
            className="mx-auto max-h-72 w-full rounded-xl object-contain"
          />
          {card.imageCaption && (
            <p className="mt-1.5 text-center text-xs font-extrabold text-[#1b7a45] whitespace-pre-line">
              {card.imageCaption}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onComplete}
        className="w-full rounded-2xl bg-[#1b7a45] py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 cursor-pointer"
      >
        {isDone
          ? uiLabel(uiLang, '✅ పూర్తయింది', '✅ Completed', '✅ పూర్తయింది (Done)')
          : uiLabel(uiLang, 'చదివాను · పూర్తయింది ⭐', 'Mark as Read ⭐', 'చదివాను · Read ⭐')}
      </button>
    </div>
  );
};

type ListenStoryProps = {
  card: Extract<TextbookCard, {type: 'listen-story'}>;
  lang: AppLang;
  uiLang?: ContentLang;
  onComplete: () => void;
  isDone: boolean;
  onToast: (msg: string) => void;
};

export const ListenStoryCard: React.FC<ListenStoryProps> = ({
  card,
  lang,
  uiLang = 'te',
  onComplete,
  isDone,
  onToast,
}) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const speech = useSpeechState();
  const storyLines = card.story ?? [];
  const storySourceId = `listen-story-${card.title}`;
  const storyAltId = `${storySourceId}-te`;
  const isStoryReading =
    (speech.sourceId === storySourceId || speech.sourceId === storyAltId) &&
    speech.status !== 'idle';
  const isEn = lang === 'en-IN' || uiLang === 'en';

  const handleSelect = (qId: string, idx: number, correctIdx: number) => {
    setAnswers((prev) => ({...prev, [qId]: idx}));
    if (idx === correctIdx) {
      playChime('success');
      onToast(uiLabel(uiLang, 'శభాష్! సరైన సమాధానం 🌟', 'Great job! Correct answer 🌟', 'శభాష్! Correct 🌟'));
    } else {
      playChime('retry');
      onToast(uiLabel(uiLang, 'మళ్ళీ కథ చదివి ప్రయత్నించండి!', 'Read the story again and retry!', 'మళ్ళీ ప్రయత్నించండి / Try again!'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 flex-1 text-lg font-extrabold text-[#17302b]">
          {stripPrintPageRefs(card.title)}
        </h3>
        <KidVoiceBar
          items={storyLines.length > 0 ? storyLines : card.prompts}
          lang={lang}
          uiLang={uiLang}
          sourceId={storySourceId}
          secondarySourceId={storyAltId}
          onToast={onToast}
        />
      </div>

      <SuriCheerSticker
        compact
        tone="hint"
        text={
          isEn
            ? 'Tap the speaker and follow the glowing line as you listen!'
            : 'స్పీకర్ నొక్కి మెరుస్తున్న పంక్తిని చూస్తూ వినండి!'
        }
      />

      <ul className="space-y-1.5 rounded-2xl border border-[#e3efe7] bg-[#f6fbf7] p-3.5 text-sm font-semibold text-[#234135]">
        {card.prompts.map((p, i) => {
          const isPromptActive =
            isStoryReading && storyLines.length === 0 && i === speech.itemIndex;
          return (
            <li
              key={i}
              className={`whitespace-pre-line rounded-xl px-2 py-1 transition ${
                isPromptActive ? 'bg-[#ffefb3] text-[#4f3300] ring-2 ring-[#e6b422]' : ''
              }`}
            >
              {isPromptActive ? '🔊 ' : '• '}
              {p}
            </li>
          );
        })}
      </ul>

      {card.image && (
        <div className="overflow-hidden rounded-2xl border border-[#d6e8dc] bg-white p-1.5">
          <img
            src={assetUrl(card.image)}
            alt={card.imageAlt ?? card.title}
            referrerPolicy="no-referrer"
            className="mx-auto max-h-64 w-full rounded-xl object-contain"
          />
        </div>
      )}

      {storyLines.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-[#eadfbe] bg-[#fffdf7] p-4">
          <h4 className="text-sm font-extrabold text-[#7d5200]">
            {uiLabel(uiLang, 'చిత్రకథ', 'Picture Story', 'చిత్రకథ / Story')}
          </h4>
          {storyLines.map((line, i) => {
            const isActive = isStoryReading && i === speech.itemIndex;
            return (
              <p
                key={i}
                className={`rounded-xl px-2.5 py-1.5 text-sm sm:text-base leading-relaxed whitespace-pre-line transition ${
                  isActive
                    ? 'bg-[#ffefb3] text-[#4f3300] font-bold ring-2 ring-[#e6b422]'
                    : 'text-[#17302b]'
                }`}
              >
                {isActive ? '🔊 ' : ''}
                {line}
              </p>
            );
          })}
        </div>
      )}

      {card.questions && card.questions.length > 0 && (
        <div className="space-y-3">
          {card.questions.map((q) => {
            const picked = answers[q.id];
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#d6e8dc] bg-white p-3.5 space-y-2"
              >
                <p className="text-sm font-extrabold text-[#17302b] whitespace-pre-line">{q.prompt}</p>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt, idx) => {
                    const isPicked = picked === idx;
                    const isCorrect = idx === q.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelect(q.id, idx, q.correctIndex)}
                        className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold border transition cursor-pointer min-h-[40px] ${
                          isPicked && isCorrect
                            ? 'bg-[#e6f4ea] border-[#1b7a45] text-[#11522e]'
                            : isPicked && !isCorrect
                              ? 'bg-[#fdecef] border-[#c93b63] text-[#8d1e3e]'
                              : 'bg-[#f6fbf7] border-[#cfe4d6] text-[#17302b] hover:bg-[#e6f4ea]'
                        }`}
                      >
                        {isPicked ? (isCorrect ? '✓ ' : '✗ ') : ''}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={onComplete}
        className="w-full rounded-2xl bg-[#1b7a45] py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 cursor-pointer"
      >
        {isDone
          ? uiLabel(uiLang, '✅ పూర్తయింది', '✅ Completed', '✅ పూర్తయింది (Done)')
          : uiLabel(uiLang, 'మాట్లాడాను · పూర్తి ⭐', 'Discussed · Complete ⭐', 'మాట్లాడాను · Complete ⭐')}
      </button>
    </div>
  );
};

type ReadCircleProps = {
  card: Extract<TextbookCard, {type: 'read-circle'}>;
  lang: AppLang;
  uiLang?: ContentLang;
  onComplete: () => void;
  isDone: boolean;
  onToast: (msg: string) => void;
};

export const ReadCircleCard: React.FC<ReadCircleProps> = ({
  card,
  lang,
  uiLang = 'te',
  onComplete,
  isDone,
  onToast,
}) => {
  const [found, setFound] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-[#17302b]">{card.title}</h3>
          <p className="text-xs font-medium text-[#4f6a5c] mt-0.5">{card.instruction}</p>
        </div>
        <SpeakButton text={card.instruction} lang={lang} onToast={onToast} size="sm" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {card.sentences.map((s, si) => {
          const words = s.text.split(' ');
          return (
            <div
              key={si}
              className="rounded-2xl border border-[#d6e8dc] bg-[#fffdf7] p-3 space-y-2.5"
            >
              <img
                src={assetUrl(s.image)}
                alt={s.alt}
                referrerPolicy="no-referrer"
                className="mx-auto h-40 w-full rounded-xl object-contain bg-white border border-[#e6efe9]"
              />
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {words.map((w, wi) => {
                  const clean = w.replace(/[.,!?]/g, '');
                  const isTarget = card.targetWords.includes(clean);
                  const key = `${si}-${wi}`;
                  const circled = !!found[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        speakText(clean, lang, onToast);
                        if (isTarget) {
                          setFound((prev) => ({...prev, [key]: true}));
                          playChime('success');
                          onToast(
                            uiLabel(
                              uiLang,
                              `చక్కగా గుర్తించావు: ${clean} ⭕`,
                              `Great find: ${clean} ⭕`,
                              `చక్కగా గుర్తించావు: ${clean} ⭕`,
                            ),
                          );
                        } else {
                          playChime('tap');
                        }
                      }}
                      className={`px-2 py-1 text-base font-extrabold transition cursor-pointer ${
                        circled
                          ? 'rounded-full border-2 border-[#c93b63] bg-[#ffeef3] text-[#a32248]'
                          : 'rounded-lg text-[#17302b] hover:bg-[#eef7f1]'
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="w-full rounded-2xl bg-[#1b7a45] py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 cursor-pointer"
      >
        {isDone
          ? uiLabel(uiLang, '✅ పూర్తయింది', '✅ Completed', '✅ పూర్తయింది (Done)')
          : uiLabel(uiLang, 'అన్నీ గుర్తించాను ⭐', 'Found All ⭐', 'అన్నీ గుర్తించాను · Done ⭐')}
      </button>
    </div>
  );
};
