import {ArrowLeft, BookOpen, PencilLine, X} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {BooksSuriGuide} from '../components/BooksSuriGuide';
import {BrandCompactFooter} from '../components/brand/SignatureFooter';
import {IndianFlagIcon} from '../components/IndianFlagIcon';
import {LanguageToggle, type ContentLang} from '../components/LanguageToggle';
import {SpeakButton} from '../components/SpeakButton';
import {SuriCheerSticker} from '../components/SuriCheerSticker';
import {getTextbookLesson, getTextbookStepCount} from '../data/textbookIndex';
import {playChime} from '../lib/audio';
import {getTbLessonTe, pickBilingualText, uiLabel} from '../lib/bilingual';
import {stripPrintPageRefs} from '../lib/displayText';
import {getLessonCoverUrl} from '../lib/lessonCovers';
import {SUBJECT_COVERS} from '../lib/subjectCovers';
import type {SelfCheckLevel, SemesterId, SubjectId, UnitLesson} from '../types/curriculum';

interface SubjectHubViewProps {
  subject: SubjectId;
  lessons: UnitLesson[];
  misconceptionCount?: number;
  completedMap: Record<string, boolean>;
  levels: Record<string, SelfCheckLevel>;
  contentLang?: ContentLang;
  onChangeContentLang?: (lang: ContentLang) => void;
  onSelectLesson: (lesson: UnitLesson, mode: 'tb' | 'wb') => void;
  onOpenFrontMatter?: (sectionId: string) => void;
  onOpenMisconceptions: (subject: SubjectId) => void;
  onBackToBooks: () => void;
  totalStars: number;
  onToast?: (msg: string) => void;
  banner?: React.ReactNode;
}

const META: Record<
  SubjectId,
  {
    title: string;
    shortTitle: string;
    subtitle: string;
    emoji: string;
    accent: string;
    cardStrip: string;
    welcomeText: string;
    welcomeLang: 'te-IN' | 'en-IN';
  }
> = {
  telugu: {
    title: 'తెలుగు — 4వ తరగతి',
    shortTitle: 'తెలుగు',
    subtitle: 'తెలుగు వికాసం',
    emoji: '📖',
    accent: 'from-[#1b7a45] to-[#269658]',
    cardStrip: 'from-[#fff4e4] to-[#ffe6c4]',
    welcomeText: '4వ తరగతి తెలుగు వికాసం! పాఠాలు చదువుతూ, పద్యాలు వింటూ, వర్క్‌బుక్ ఆటలు ఆడుతూ నేర్చుకుందాం.',
    welcomeLang: 'te-IN',
  },
  english: {
    title: 'English — Class 4',
    shortTitle: 'English',
    subtitle: 'Blossoms – 4',
    emoji: '🔤',
    accent: 'from-[#2466a8] to-[#3480cb]',
    cardStrip: 'from-[#edf4ff] to-[#dbe9fc]',
    welcomeText: 'Welcome to Class 4 English Blossoms! Choose a unit and explore the Text Book and Work Book.',
    welcomeLang: 'en-IN',
  },
  maths: {
    title: 'గణితం · Maths',
    shortTitle: 'గణితం · Maths',
    subtitle: 'Maths Magic',
    emoji: '🔢',
    accent: 'from-[#d43f73] to-[#e45c8a]',
    cardStrip: 'from-[#fff0f6] to-[#fce1ec]',
    welcomeText: '4వ తరగతి గణితం ప్రపంచానికి స్వాగతం! తెలుగు మరియు ఇంగ్లీష్‌లో లెక్కలు ఆడుతూ నేర్చుకుందాం.',
    welcomeLang: 'te-IN',
  },
  evs: {
    title: 'EVS · పరిసరాల విజ్ఞానం',
    shortTitle: 'EVS · పరిసరాలు',
    subtitle: 'Our Wonderful World',
    emoji: '🌿',
    accent: 'from-[#0f766e] to-[#14b8a6]',
    cardStrip: 'from-[#eafaf7] to-[#d5f1ec]',
    welcomeText: '4వ తరగతి పరిసరాల విజ్ఞానం! మన చుట్టూ ఉన్న ప్రపంచం గురించి సరదాగా తెలుసుకుందాం.',
    welcomeLang: 'te-IN',
  },
};

const LEVEL_EMOJI: Record<SelfCheckLevel, string> = {
  stream: '🌊',
  mountain: '⛰️',
  sky: '☁️',
};

function getFrontMatterItems(
  subject: SubjectId,
): {id: string; emoji: string; te: string; en: string}[] {
  if (subject === 'telugu') {
    return [
      {id: 'cover', emoji: '📘', te: 'ముఖచిత్రం', en: 'Cover'},
      {id: 'index', emoji: '🗂️', te: 'విషయసూచిక', en: 'Index'},
      {id: 'telugu-talli', emoji: '🪔', te: 'మా తెలుగు తల్లి', en: 'Telugu Talli'},
      {id: 'mindmap-te', emoji: '🧠', te: 'భావనాపటం', en: 'Mind Map'},
      {id: 'preface', emoji: '⚖️', te: 'రాజ్యాంగం & RTE', en: 'Constitution & RTE'},
      {id: 'songs', emoji: 'flag', te: 'గీతాలు, ప్రతిజ్ఞ', en: 'Songs & Pledge'},
      {id: 'gandhi', emoji: '🕊️', te: 'NEP & గాంధీజీ', en: 'NEP & Gandhi'},
      {id: 'goals', emoji: '🎯', te: 'పాఠ్య లక్ష్యాలు', en: 'Goals'},
      {id: 'outcomes', emoji: '🌟', te: 'అభ్యసన ఫలితాలు', en: 'Outcomes'},
    ];
  }
  if (subject === 'english') {
    return [
      {id: 'en-index', emoji: '📑', te: 'Contents', en: 'Contents'},
      {id: 'en-goals', emoji: '🎯', te: 'NEP & Goals', en: 'NEP & Goals'},
      {id: 'en-mindmap', emoji: '🧠', te: 'Mind Map', en: 'Mind Map'},
      {id: 'en-duties', emoji: '⚖️', te: 'Duties & RTE', en: 'Duties & RTE'},
      {id: 'songs', emoji: 'flag', te: 'Songs & Pledge', en: 'Songs & Pledge'},
    ];
  }
  if (subject === 'maths') {
    return [
      {id: 'ma-index', emoji: '📑', te: 'విషయసూచిక', en: 'Contents'},
      {id: 'ma-goals', emoji: '🎯', te: 'NEP & లక్ష్యాలు', en: 'NEP & Goals'},
      {id: 'ma-mindmap', emoji: '🧠', te: 'భావనాపటం', en: 'Mind Map'},
      {id: 'songs', emoji: 'flag', te: 'గీతాలు & ప్రతిజ్ఞ', en: 'Songs & Pledge'},
    ];
  }
  return [
    {id: 'evs-index', emoji: '📑', te: 'విషయసూచిక', en: 'Contents'},
    {id: 'evs-mindmap', emoji: '🧠', te: 'భావనాపటం & పోస్టర్లు', en: 'Mind Map & Posters'},
    {id: 'songs', emoji: 'flag', te: 'గీతాలు & ప్రతిజ్ఞ', en: 'Songs & Pledge'},
  ];
}

export const SubjectHubView: React.FC<SubjectHubViewProps> = ({
  subject,
  lessons,
  misconceptionCount = 0,
  completedMap,
  levels,
  contentLang = 'both',
  onChangeContentLang,
  onSelectLesson,
  onOpenFrontMatter,
  onOpenMisconceptions,
  onBackToBooks,
  totalStars,
  onToast,
  banner,
}) => {
  const [semester, setSemester] = useState<SemesterId>('sem2');
  const [sheetOpen, setSheetOpen] = useState(false);

  const showLangToggle = (subject === 'maths' || subject === 'evs') && !!onChangeContentLang;
  const effectiveLang: ContentLang = showLangToggle ? contentLang : 'both';
  const uiLang: ContentLang = showLangToggle ? effectiveLang : subject === 'english' ? 'en' : 'te';
  const m = META[subject];

  const sem1Lessons = useMemo(
    () => lessons.filter((l) => (l.semester ?? 'sem2') === 'sem1'),
    [lessons],
  );
  const sem2Lessons = useMemo(
    () => lessons.filter((l) => (l.semester ?? 'sem2') === 'sem2'),
    [lessons],
  );
  const visibleLessons = semester === 'sem1' ? sem1Lessons : sem2Lessons;

  const {totalTbSteps, doneTbSteps, tbPct, totalSteps, doneSteps, pct} = useMemo(() => {
    const tbTotal = visibleLessons.reduce((acc, l) => {
      const tb = getTextbookLesson(l.id);
      return acc + (tb ? getTextbookStepCount(l.id) : 0);
    }, 0);
    const tbDone = visibleLessons.reduce((acc, l) => {
      const tb = getTextbookLesson(l.id);
      if (!tb) return acc;
      return (
        acc +
        tb.steps.filter((s) => s.card.type !== 'continued' && completedMap[`tb:${l.id}:${s.id}`])
          .length
      );
    }, 0);
    const wbTotal = visibleLessons.reduce((acc, l) => acc + l.steps.length, 0);
    const wbDone = visibleLessons.reduce(
      (acc, l) => acc + l.steps.filter((s) => completedMap[`${l.id}:${s.id}`]).length,
      0,
    );
    return {
      totalTbSteps: tbTotal,
      doneTbSteps: tbDone,
      tbPct: tbTotal > 0 ? Math.round((tbDone / tbTotal) * 100) : 0,
      totalSteps: wbTotal,
      doneSteps: wbDone,
      pct: wbTotal > 0 ? Math.round((wbDone / wbTotal) * 100) : 0,
    };
  }, [visibleLessons, completedMap]);

  const frontMatterItems = useMemo(() => getFrontMatterItems(subject), [subject]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  const semBadgeLabel = semester === 'sem1' ? 'Sem 1 / సెం 1' : 'Sem 2 / సెం 2';
  const isBoth = subject !== 'english' && effectiveLang === 'both';
  const isTeOnly = subject !== 'english' && effectiveLang === 'te';

  return (
    <div className="min-h-screen bg-[#f4fbf6] flex flex-col">
      {/* Locked 52px Top Ribbon */}
      <header className="sticky top-0 z-30 h-[52px] w-full border-b border-[#cfe5d7] bg-white/95 backdrop-blur-sm shadow-[0_2px_8px_rgba(27,122,69,0.08)]">
        <div className="mx-auto flex h-full max-w-[720px] items-center gap-2 px-2.5">
          <button
            type="button"
            onClick={onBackToBooks}
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#c6e0cf] bg-[#f4fbf6] px-2.5 text-xs font-extrabold text-[#1b7a45] hover:bg-[#e6f4ea] active:scale-95 transition whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>పుస్తకాలు</span>
          </button>

          <h1 className="min-w-0 flex-1 truncate text-center text-sm sm:text-base font-extrabold text-[#17302b] whitespace-nowrap">
            {m.emoji} {m.shortTitle}
          </h1>

          <span
            aria-label={`మొత్తం నక్షత్రాలు ${totalStars}`}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#f0c64d] bg-[#fff5d6] px-2 text-xs font-extrabold text-[#5c3e00] tabular-nums whitespace-nowrap"
          >
            <span aria-hidden="true">⭐</span>
            <span>{totalStars}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              playChime('tap');
              setSheetOpen(true);
            }}
            className="inline-flex h-10 shrink-0 items-center rounded-xl border border-[#1b7a45]/30 bg-[#e6f4ea] px-2.5 text-[11px] sm:text-xs font-extrabold text-[#145a32] hover:bg-[#d5ebd9] active:scale-95 transition whitespace-nowrap cursor-pointer"
          >
            {semBadgeLabel}
          </button>
        </div>
      </header>

      {banner}

      <main className="mx-auto w-full max-w-[720px] flex-1 px-3 pt-4 pb-28 space-y-3.5">
        {/* Illustrated Storybook Hero Banner */}
        <section className="overflow-hidden rounded-[26px] border-2 border-[#cbe4d4] bg-white shadow-[0_4px_16px_rgba(27,122,69,0.1)]">
          <div className="relative h-40 sm:h-48 w-full bg-[#eef6f1]">
            <img
              src={SUBJECT_COVERS[subject]}
              alt={m.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#123022]/85 via-[#123022]/30 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 flex items-end justify-between gap-2 p-4 text-white">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-white/90">
                  {m.subtitle} · {visibleLessons.length} {uiLabel(uiLang, 'పాఠాలు', 'Lessons', 'పాఠాలు')}
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold leading-tight drop-shadow">
                  {m.title}
                </h2>
              </div>
              <SpeakButton
                text={m.welcomeText}
                lang={m.welcomeLang}
                onToast={onToast}
                size="sm"
              />
            </div>
          </div>

          <div className="bg-white px-4 py-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-extrabold text-[#1f5c99] tabular-nums">
                  <span>Text Book</span>
                  <span>
                    {doneTbSteps}/{totalTbSteps} ({tbPct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#e4effa]">
                  <div
                    className="h-full rounded-full bg-[#2466a8] transition-all"
                    style={{width: `${tbPct}%`}}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-extrabold text-[#145a32] tabular-nums">
                  <span>Work Book</span>
                  <span>
                    {doneSteps}/{totalSteps} ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#e6f4ea]">
                  <div
                    className="h-full rounded-full bg-[#1b7a45] transition-all"
                    style={{width: `${pct}%`}}
                  />
                </div>
              </div>
            </div>

            <SuriCheerSticker
              compact
              tone="cheer"
              text={
                subject === 'english'
                  ? 'Pick a lesson below! Tap Read to listen, or Play to earn stars!'
                  : 'కింది పాఠాన్ని ఎంచుకోండి! చదవండి నొక్కి వినండి, ఆడండి నొక్కి నక్షత్రాలు గెలుచుకోండి!'
              }
            />
          </div>
        </section>

        {/* ALWAYS-VISIBLE Chunky 3D 2-Column Semester 1 / Semester 2 Switcher */}
        <div
          role="tablist"
          aria-label="సెమిస్టర్ ఎంపిక"
          className="grid grid-cols-2 gap-2 rounded-[22px] border-2 border-[#cde3d5] bg-[#eef8f1] p-1.5 shadow-[0_3px_0_#d4e6da]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={semester === 'sem1'}
            onClick={() => {
              setSemester('sem1');
              playChime('tap');
            }}
            className={`flex min-h-[48px] items-center justify-between gap-1.5 rounded-[16px] px-2.5 py-2 text-xs sm:text-sm font-extrabold transition cursor-pointer active:translate-y-0.5 ${
              semester === 'sem1'
                ? 'bg-[#2466a8] text-white shadow-[0_3px_0_#164473]'
                : 'bg-white text-[#2c4f6e] border border-[#cfe0f0] hover:bg-[#edf5ff]'
            }`}
          >
            <span className="truncate">
              {semester === 'sem1' ? '✅ ' : ''}సెమిస్టర్ – 1
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap tabular-nums ${
                semester === 'sem1'
                  ? 'bg-white/25 text-white'
                  : 'bg-[#edf5ff] text-[#2466a8]'
              }`}
            >
              {sem1Lessons.length > 0 ? `${sem1Lessons.length} పాఠాలు` : 'త్వరలో'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={semester === 'sem2'}
            onClick={() => {
              setSemester('sem2');
              playChime('tap');
            }}
            className={`flex min-h-[48px] items-center justify-between gap-1.5 rounded-[16px] px-2.5 py-2 text-xs sm:text-sm font-extrabold transition cursor-pointer active:translate-y-0.5 ${
              semester === 'sem2'
                ? 'bg-[#1b7a45] text-white shadow-[0_3px_0_#11522e]'
                : 'bg-white text-[#145a32] border border-[#c5e2d0] hover:bg-[#eef8f1]'
            }`}
          >
            <span className="truncate">
              {semester === 'sem2' ? '✅ ' : ''}సెమిస్టర్ – 2
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap tabular-nums ${
                semester === 'sem2'
                  ? 'bg-white/25 text-white'
                  : 'bg-[#eef8f1] text-[#145a32]'
              }`}
            >
              {sem2Lessons.length > 0 ? `${sem2Lessons.length} పాఠాలు` : 'త్వరలో'}
            </span>
          </button>
        </div>

        {/* Bilingual Language Selection (Maths & EVS) */}
        {showLangToggle && onChangeContentLang && (
          <LanguageToggle value={effectiveLang} onChange={onChangeContentLang} variant="full" />
        )}

        {/* Lesson Cards */}
        {visibleLessons.length === 0 ? (
          <section className="rounded-[24px] border-2 border-dashed border-[#b9d9c6] bg-white p-7 text-center space-y-3 shadow-sm">
            <div className="text-3xl">📚</div>
            <h3 className="text-base font-extrabold text-[#17302b]">
              {semester === 'sem1'
                ? 'సెమిస్టర్ – 1 పాఠాలు త్వరలో వస్తాయి!'
                : 'సెమిస్టర్ – 2 పాఠాలు త్వరలో వస్తాయి!'}
            </h3>
            <p className="text-xs font-medium text-[#4a6658] max-w-sm mx-auto leading-relaxed">
              {semester === 'sem1'
                ? 'ప్రస్తుతం ఈ పుస్తకంలోని సెమిస్టర్ – 2 పాఠ్యపుస్తకం & వర్క్‌బుక్ అన్నీ సిద్ధంగా ఉన్నాయి.'
                : 'సెమిస్టర్ – 2 పాఠాలు త్వరలో జోడించబడతాయి.'}
            </p>
            {semester === 'sem1' && sem2Lessons.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSemester('sem2');
                  playChime('tap');
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#1b7a45] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#11522e] active:translate-y-0.5 transition cursor-pointer"
              >
                సెమిస్టర్ – 2 చూడండి →
              </button>
            )}
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleLessons.map((lesson, idx) => {
              const tbLesson = getTextbookLesson(lesson.id);
              const tbTotal = tbLesson ? getTextbookStepCount(lesson.id) : 0;
              const tbDone = tbLesson
                ? tbLesson.steps.filter(
                    (s) => s.card.type !== 'continued' && completedMap[`tb:${lesson.id}:${s.id}`],
                  ).length
                : 0;
              const lDone = lesson.steps.filter((s) => completedMap[`${lesson.id}:${s.id}`]).length;
              const lTotal = lesson.steps.length;
              const wbComplete = lTotal > 0 && lDone >= lTotal;
              const level = levels[lesson.id];
              const rawTitle =
                effectiveLang === 'te' && getTbLessonTe(lesson.id)?.title
                  ? getTbLessonTe(lesson.id)?.title
                  : pickBilingualText(lesson.title, effectiveLang);
              const cardTitle = stripPrintPageRefs(rawTitle || lesson.title);
              const coverUrl = getLessonCoverUrl(lesson.id, subject);

              return (
                <article
                  key={lesson.id}
                  className="flex flex-col overflow-hidden rounded-[28px] border-2 border-[#cbe4d4] bg-white shadow-[0_4px_0_#d4e6da]"
                >
                  {/* Top Lesson Illustration Preview */}
                  <div
                    className={`relative h-44 w-full bg-gradient-to-b ${m.cardStrip} p-2 flex items-center justify-center border-b border-[#edf3ef]`}
                  >
                    <img
                      src={coverUrl}
                      alt={cardTitle || lesson.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full rounded-2xl bg-white object-contain p-1 shadow-xs"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute left-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17302b]/85 text-xs font-extrabold text-white tabular-nums shadow-sm"
                    >
                      {idx + 1}
                    </span>
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#355543] shadow-sm whitespace-nowrap">
                      {lesson.month}
                    </span>
                    {level && (
                      <span
                        title={level}
                        className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#d6e8dc] bg-white/95 text-base shadow-sm"
                      >
                        {LEVEL_EMOJI[level]}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-[#1b7a45] truncate">
                          {effectiveLang === 'te' && getTbLessonTe(lesson.id)?.number
                            ? getTbLessonTe(lesson.id)?.number
                            : lesson.number}{' '}
                          ·{' '}
                          {effectiveLang === 'te' && getTbLessonTe(lesson.id)?.focusBadge
                            ? getTbLessonTe(lesson.id)?.focusBadge
                            : lesson.focusBadge}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-lg font-extrabold text-[#17302b] leading-snug">
                        {cardTitle}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#4f6a5c] line-clamp-2">
                        {stripPrintPageRefs(
                          tbLesson && effectiveLang === 'te' && getTbLessonTe(lesson.id)?.subtitle
                            ? getTbLessonTe(lesson.id)?.subtitle ?? ''
                            : pickBilingualText(lesson.subtitle, effectiveLang),
                        )}
                      </p>
                    </div>

                    {/* Two big chunky 3D buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#e8f2ec]">
                      <button
                        type="button"
                        onClick={() => onSelectLesson(lesson, tbLesson ? 'tb' : 'wb')}
                        className="flex min-h-[52px] flex-col items-center justify-center rounded-2xl bg-[#2466a8] px-2 py-1.5 text-white shadow-[0_4px_0_#163f6d] active:translate-y-0.5 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold whitespace-nowrap">
                          <BookOpen className="h-3.5 w-3.5 shrink-0" />
                          <span>{subject === 'english' || uiLang === 'en' ? 'Read' : 'చదవండి'}</span>
                        </span>
                        <span className="text-[10px] font-bold text-white/90 tabular-nums whitespace-nowrap">
                          Text Book · {tbDone}/{tbTotal}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectLesson(lesson, 'wb')}
                        className="flex min-h-[52px] flex-col items-center justify-center rounded-2xl bg-[#1b7a45] px-2 py-1.5 text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold whitespace-nowrap">
                          <PencilLine className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {subject === 'english' || uiLang === 'en' ? 'Play ⭐' : 'ఆడండి ⭐'}
                          </span>
                        </span>
                        <span className="text-[10px] font-bold text-white/90 tabular-nums whitespace-nowrap">
                          Work Book · {lDone}/{lTotal} {wbComplete ? '✅' : ''}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Slide-up Sheet for Semester + Front Matter + Misconceptions */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#17302b]/45 backdrop-blur-sm sm:items-center"
          onClick={() => setSheetOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`${m.shortTitle} విభాగాలు`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] max-h-[85dvh] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px] space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#17302b]">
                {m.emoji} {m.shortTitle} — {semBadgeLabel}
              </h2>
              <button
                type="button"
                aria-label="మూసివేయి"
                onClick={() => setSheetOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#eef5f0] text-[#355543] hover:bg-[#d9ebe0] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Semester switcher inside sheet */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#d6e4dc] bg-[#f4fbf6] p-1.5">
              <button
                type="button"
                onClick={() => {
                  setSemester('sem1');
                  playChime('tap');
                }}
                className={`min-h-[44px] rounded-xl px-2 text-xs font-extrabold transition cursor-pointer ${
                  semester === 'sem1'
                    ? 'bg-[#1b7a45] text-white shadow-sm'
                    : 'text-[#355543] hover:bg-white'
                }`}
              >
                సెమిస్టర్ – 1 ({sem1Lessons.length > 0 ? sem1Lessons.length : 'త్వరలో'})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSemester('sem2');
                  playChime('tap');
                }}
                className={`min-h-[44px] rounded-xl px-2 text-xs font-extrabold transition cursor-pointer ${
                  semester === 'sem2'
                    ? 'bg-[#1b7a45] text-white shadow-sm'
                    : 'text-[#355543] hover:bg-white'
                }`}
              >
                సెమిస్టర్ – 2 ({sem2Lessons.length > 0 ? sem2Lessons.length : 'ప్రస్తుతం'})
              </button>
            </div>

            {/* All original Front Matter buttons */}
            {onOpenFrontMatter && (
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#4a6658]">
                  {uiLabel(uiLang, 'పుస్తక ముందు పేజీలు & గీతాలు', 'Front Matter & Songs', 'పుస్తక ముందు పేజీలు')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {frontMatterItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSheetOpen(false);
                        onOpenFrontMatter(item.id);
                      }}
                      className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#d4e8db] bg-[#f8fcfa] px-2.5 py-2 text-center hover:bg-[#e6f4ea] transition cursor-pointer"
                    >
                      {item.emoji === 'flag' ? (
                        <IndianFlagIcon className="h-[14px] w-[20px] shrink-0 rounded-[2px]" />
                      ) : (
                        <span aria-hidden="true" className="shrink-0 text-sm">
                          {item.emoji}
                        </span>
                      )}
                      {isBoth ? (
                        <span className="flex flex-col items-center leading-tight min-w-0">
                          <span className="text-xs font-extrabold text-[#17302b]">{item.en}</span>
                          {item.te !== item.en && (
                            <span className="text-[10px] font-semibold text-[#4a6658]">{item.te}</span>
                          )}
                        </span>
                      ) : (
                        <span className="text-xs font-extrabold text-[#17302b] leading-tight">
                          {isTeOnly ? item.te : item.en}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Misconception Posters button */}
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                onOpenMisconceptions(subject);
              }}
              className="flex min-h-[50px] w-full items-center justify-between gap-2 rounded-2xl border-2 border-[#f2c6d5] bg-[#fff5f8] px-4 py-3 text-sm font-extrabold text-[#c42a60] hover:bg-[#ffe8f0] transition cursor-pointer"
            >
              <span>
                💡{' '}
                {uiLabel(
                  uiLang,
                  `అపోహల పోస్టర్లు (${misconceptionCount})`,
                  `Misconception Posters (${misconceptionCount})`,
                  `అపోహల పోస్టర్లు (${misconceptionCount})`,
                )}
              </span>
              <span className="rounded-lg bg-white px-2 py-0.5 text-xs border border-[#f2c6d5] whitespace-nowrap">
                తెరవండి →
              </span>
            </button>
          </section>
        </div>
      )}

      <BooksSuriGuide page={subject} />
      <BrandCompactFooter />
    </div>
  );
};
