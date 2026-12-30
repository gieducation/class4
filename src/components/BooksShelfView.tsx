import {ArrowLeft, BookOpen, Flame, PencilLine, Search, X} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {pickBilingualText} from '../lib/bilingual';
import {BRAND} from '../lib/brand';
import {stripPrintPageRefs} from '../lib/displayText';
import {getLessonCoverUrl} from '../lib/lessonCovers';
import {SUBJECT_COVERS} from '../lib/subjectCovers';
import type {SubjectId, UnitLesson} from '../types/curriculum';
import {BooksSuriGuide} from './BooksSuriGuide';
import {BrandCompactFooter} from './brand/SignatureFooter';

interface SubjectStat {
  done: number;
  total: number;
  tbDone: number;
  tbTotal: number;
  lessons: number;
}

interface BooksShelfViewProps {
  allLessons: UnitLesson[];
  subjectStats: Record<SubjectId, SubjectStat>;
  totalStars: number;
  streakDays?: number;
  lastLesson?: {lesson: UnitLesson; mode: 'tb' | 'wb'} | null;
  banner?: React.ReactNode;
  onBackHome: () => void;
  onOpenSubject: (subject: SubjectId) => void;
  onOpenLessonById: (lessonId: string, mode: 'tb' | 'wb') => void;
}

function biPlain(text: string): string {
  return [text, pickBilingualText(text, 'te'), pickBilingualText(text, 'en')]
    .join(' ')
    .toLowerCase();
}

const SUBJECT_CARDS: {
  id: SubjectId;
  title: string;
  subtitle: string;
  badge: string;
  emoji: string;
  borderClass: string;
  textClass: string;
  tbBar: string;
  wbBar: string;
  trackBg: string;
  btnClass: string;
}[] = [
  {
    id: 'telugu',
    title: 'తెలుగు',
    subtitle: 'తెలుగు వికాసం',
    badge: 'TB & WB',
    emoji: '📖',
    borderClass: 'border-[#efc58c] shadow-[0_5px_0_#e0ad69]',
    textClass: 'text-[#794411]',
    tbBar: 'bg-[#8f5106]',
    wbBar: 'bg-[#c97a16]',
    trackBg: 'bg-[#f1dfc5]',
    btnClass: 'bg-[#c97a16] shadow-[0_3px_0_#8f5106]',
  },
  {
    id: 'english',
    title: 'English',
    subtitle: 'Blossoms – 4',
    badge: 'TB & WB',
    emoji: '🔤',
    borderClass: 'border-[#b9d2ee] shadow-[0_5px_0_#99bce4]',
    textClass: 'text-[#1c4478]',
    tbBar: 'bg-[#163f6d]',
    wbBar: 'bg-[#2466a8]',
    trackBg: 'bg-[#d8e6f5]',
    btnClass: 'bg-[#2466a8] shadow-[0_3px_0_#163f6d]',
  },
  {
    id: 'maths',
    title: 'గణితం · Maths',
    subtitle: 'Maths Magic',
    badge: 'Bilingual',
    emoji: '🔢',
    borderClass: 'border-[#f0bfd0] shadow-[0_5px_0_#df9ab2]',
    textClass: 'text-[#8c1d46]',
    tbBar: 'bg-[#8e1a44]',
    wbBar: 'bg-[#d43f73]',
    trackBg: 'bg-[#f5d5e1]',
    btnClass: 'bg-[#d43f73] shadow-[0_3px_0_#8e1a44]',
  },
  {
    id: 'evs',
    title: 'EVS · పరిసరాలు',
    subtitle: 'Our Wonderful World',
    badge: 'Bilingual',
    emoji: '🌿',
    borderClass: 'border-[#9ed6cf] shadow-[0_5px_0_#78bdb5]',
    textClass: 'text-[#0c4f49]',
    tbBar: 'bg-[#0b4f4a]',
    wbBar: 'bg-[#0f766e]',
    trackBg: 'bg-[#c8ebe6]',
    btnClass: 'bg-[#0f766e] shadow-[0_3px_0_#0b4f4a]',
  },
];

const SUBJECT_META: Record<SubjectId, {emoji: string; label: string}> = {
  telugu: {emoji: '📖', label: 'తెలుగు'},
  english: {emoji: '🔤', label: 'English'},
  maths: {emoji: '🔢', label: 'Maths'},
  evs: {emoji: '🌿', label: 'EVS'},
};

export const BooksShelfView: React.FC<BooksShelfViewProps> = ({
  allLessons,
  subjectStats,
  totalStars,
  streakDays = 0,
  lastLesson,
  banner,
  onBackHome,
  onOpenSubject,
  onOpenLessonById,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allLessons.filter((l) => {
      const hay = [
        biPlain(l.title),
        biPlain(l.subtitle),
        biPlain(l.number),
        biPlain(l.month),
        l.subject.toLowerCase(),
        SUBJECT_META[l.subject].label.toLowerCase(),
      ].join(' ');
      return hay.includes(q);
    });
  }, [allLessons, query]);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery('');
  };

  return (
    <div className="min-h-screen bg-[#f4fbf6] flex flex-col">
      {/* Locked 52px Top Ribbon */}
      <header className="sticky top-0 z-30 h-[52px] w-full border-b border-[#cfe5d7] bg-white/95 backdrop-blur-sm shadow-[0_2px_8px_rgba(27,122,69,0.08)]">
        <div className="mx-auto flex h-full max-w-[720px] items-center gap-2 px-2.5">
          {searchOpen ? (
            <div className="flex h-full w-full items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4a6658]"
                />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') closeSearch();
                  }}
                  placeholder="పాఠం వెతకండి (తెలుగు, English, Unit...)"
                  aria-label="పాఠం వెతకండి"
                  className="h-9 w-full rounded-xl border border-[#b9dfc6] bg-[#f4fbf6] pl-9 pr-3 text-sm font-semibold text-[#17302b] placeholder:text-[#6f897c] focus:border-[#1b7a45] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={closeSearch}
                aria-label="వెతకడం మూసివేయి"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4e8db] bg-[#eef8f1] text-[#17302b] hover:bg-[#dceee2] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#c6e0cf] bg-[#f4fbf6] px-2.5 text-xs font-extrabold text-[#1b7a45] hover:bg-[#e6f4ea] active:scale-95 transition whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>హోమ్</span>
              </button>

              <h1 className="min-w-0 flex-1 truncate text-center text-sm sm:text-base font-extrabold text-[#17302b] whitespace-nowrap">
                📚 పాఠ్య పుస్తకాలు
              </h1>

              <span
                aria-label={`మొత్తం నక్షత్రాలు ${totalStars}`}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#f0c64d] bg-[#fff5d6] px-2.5 text-xs font-extrabold text-[#5c3e00] tabular-nums whitespace-nowrap"
              >
                <span aria-hidden="true">⭐</span>
                <span>{totalStars}</span>
              </span>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="పాఠం వెతకండి"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c6e0cf] bg-[#eef8f1] text-[#1b7a45] hover:bg-[#dff1e5] active:scale-95 transition cursor-pointer"
              >
                <Search className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {banner}

      <main className="mx-auto w-full max-w-[720px] flex-1 px-3 pt-4 pb-28 space-y-4">
        {searchOpen && query.trim() ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-extrabold text-[#3b594a] tabular-nums">
                ఫలితాలు: {filteredLessons.length}
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs font-extrabold text-[#1b7a45] hover:underline cursor-pointer"
              >
                క్లియర్ చేయి
              </button>
            </div>

            {filteredLessons.length === 0 ? (
              <div className="rounded-[24px] border-2 border-dashed border-[#c6e0cf] bg-white p-8 text-center">
                <p className="text-2xl mb-2">🔍</p>
                <p className="text-sm font-extrabold text-[#17302b]">
                  “{query}” కోసం పాఠాలు కనిపించలేదు.
                </p>
                <p className="mt-1 text-xs font-medium text-[#526c5f]">
                  పాఠం పేరు, Unit నంబర్ లేదా నెలతో వెతికి చూడండి.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredLessons.map((lesson) => {
                  const meta = SUBJECT_META[lesson.subject];
                  return (
                    <article
                      key={lesson.id}
                      className="rounded-[22px] border-2 border-[#d4e8db] bg-white p-3.5 shadow-[0_2px_10px_rgba(27,122,69,0.06)] space-y-2.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <img
                          src={getLessonCoverUrl(lesson.id, lesson.subject)}
                          alt={lesson.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-14 w-16 shrink-0 rounded-xl border border-[#d6e8dc] bg-white object-contain p-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-[#4a6658]">
                            {meta.label} · {lesson.number} · {lesson.month}
                          </p>
                          <h2 className="text-sm sm:text-base font-extrabold text-[#17302b] leading-snug">
                            {lesson.title}
                          </h2>
                          <p className="text-xs font-medium text-[#526c5f] line-clamp-1">
                            {lesson.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenLessonById(lesson.id, 'tb')}
                          className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#2466a8] px-3 py-2 text-xs sm:text-sm font-extrabold text-white shadow-[0_4px_0_#163f6d] active:translate-y-0.5 transition whitespace-nowrap cursor-pointer"
                        >
                          <BookOpen className="h-4 w-4 shrink-0" />
                          <span>చదవండి</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenLessonById(lesson.id, 'wb')}
                          className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#1b7a45] px-3 py-2 text-xs sm:text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 transition whitespace-nowrap cursor-pointer"
                        >
                          <PencilLine className="h-4 w-4 shrink-0" />
                          <span>ఆడండి ⭐</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Joyful Suri & Subbu Greeting Hero */}
            <section className="rounded-[26px] border-2 border-[#f0c766] bg-gradient-to-br from-[#fff8e1] via-[#fffdf5] to-[#eefaf2] p-4 shadow-[0_4px_0_#e6d099] flex items-center gap-3.5">
              <img
                src={BRAND.suriSubbuImg}
                alt="సూరి మరియు సుబ్బు"
                className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-full border-[3px] border-[#d9aa45] bg-[#fff5d9] object-cover shadow-md"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#1b7a45]">హలో పిల్లలూ!</span>
                  {streakDays > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#f2a65a] bg-[#fff2e0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#8a4300] tabular-nums whitespace-nowrap">
                      <Flame className="h-3.5 w-3.5 text-[#e86a17]" />
                      {streakDays} రోజులు
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#17302b] leading-tight">
                  ఏ పుస్తకం చదువుదాం?
                </h2>
                <p className="text-xs font-semibold text-[#4a6658]">
                  4వ తరగతి · సెమిస్టర్ 1 &amp; 2 · {allLessons.length} పాఠాలు
                </p>
              </div>
            </section>

            {/* 1-Tap Continue Learning Card */}
            {lastLesson && (
              <section className="rounded-[24px] border-2 border-[#b9dfc6] bg-white p-3.5 shadow-[0_4px_0_#cde5d5] flex items-center gap-3">
                <img
                  src={getLessonCoverUrl(lastLesson.lesson.id, lastLesson.lesson.subject)}
                  alt={stripPrintPageRefs(lastLesson.lesson.title)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-16 w-20 shrink-0 rounded-2xl border border-[#d6e8dc] bg-[#f8fcfa] object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold text-[#1b7a45]">మళ్ళీ చదువుదాం</p>
                  <p className="truncate text-sm sm:text-base font-extrabold text-[#17302b]">
                    {stripPrintPageRefs(lastLesson.lesson.title)}
                  </p>
                  <p className="text-[11px] font-semibold text-[#526c5f] truncate">
                    {SUBJECT_META[lastLesson.lesson.subject].label} · {lastLesson.lesson.number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLessonById(lastLesson.lesson.id, lastLesson.mode)}
                  className={`inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-2xl px-3.5 text-xs sm:text-sm font-extrabold text-white active:translate-y-0.5 transition whitespace-nowrap cursor-pointer ${
                    lastLesson.mode === 'tb'
                      ? 'bg-[#2466a8] shadow-[0_4px_0_#163f6d]'
                      : 'bg-[#1b7a45] shadow-[0_4px_0_#11522e]'
                  }`}
                >
                  {lastLesson.mode === 'tb' ? 'చదవండి' : 'ఆడండి ⭐'}
                </button>
              </section>
            )}

            {/* 2-Column Vibrant 3D Storybook Subject World Cards */}
            <section className="grid grid-cols-2 gap-3">
              {SUBJECT_CARDS.map((card) => {
                const st = subjectStats[card.id];
                const tbPct = st.tbTotal > 0 ? Math.round((st.tbDone / st.tbTotal) * 100) : 0;
                const wbPct = st.total > 0 ? Math.round((st.done / st.total) * 100) : 0;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onOpenSubject(card.id)}
                    className={`group flex flex-col overflow-hidden rounded-[26px] border-2 bg-white text-left transition active:translate-y-0.5 hover:-translate-y-0.5 cursor-pointer ${card.borderClass}`}
                  >
                    <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-[#eef6f1]">
                      <img
                        src={SUBJECT_COVERS[card.id]}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3 space-y-2.5">
                      <div>
                        <p className="text-[10px] font-bold text-[#5a7568] truncate">
                          {card.emoji} {st.lessons} పాఠాలు · {card.badge}
                        </p>
                        <h3 className={`mt-0.5 text-sm sm:text-base font-extrabold leading-tight ${card.textClass}`}>
                          {card.title}
                        </h3>
                        <p className="text-[11px] font-medium text-[#526c5f] truncate">
                          {card.subtitle}
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-1 border-t border-[#ebf3ee]">
                        <div className="space-y-0.5">
                          <div className={`flex justify-between text-[10px] font-extrabold tabular-nums ${card.textClass}`}>
                            <span>Text Book</span>
                            <span>
                              {st.tbDone}/{st.tbTotal}
                            </span>
                          </div>
                          <div className={`h-2 w-full overflow-hidden rounded-full ${card.trackBg}`}>
                            <div
                              className={`h-full rounded-full transition-all ${card.tbBar}`}
                              style={{width: `${tbPct}%`}}
                            />
                          </div>
                        </div>

                        <div className="space-y-0.5">
                          <div className={`flex justify-between text-[10px] font-extrabold tabular-nums ${card.textClass}`}>
                            <span>Work Book</span>
                            <span>
                              {st.done}/{st.total}
                            </span>
                          </div>
                          <div className={`h-2 w-full overflow-hidden rounded-full ${card.trackBg}`}>
                            <div
                              className={`h-full rounded-full transition-all ${card.wbBar}`}
                              style={{width: `${wbPct}%`}}
                            />
                          </div>
                        </div>
                      </div>

                      <span
                        className={`flex min-h-[40px] w-full items-center justify-center rounded-xl px-2 text-xs sm:text-sm font-extrabold text-white transition ${card.btnClass}`}
                      >
                        తెరవండి →
                      </span>
                    </div>
                  </button>
                );
              })}
            </section>
          </>
        )}
      </main>

      <BooksSuriGuide page="shelf" />
      <BrandCompactFooter />
    </div>
  );
};
