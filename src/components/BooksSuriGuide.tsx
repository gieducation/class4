import {Square, Volume2, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useSpeechState} from '../hooks/useSpeechState';
import {getSpeechSnapshot, isAppMuted, speakText, stopSpeech} from '../lib/audio';
import {BRAND} from '../lib/brand';

export type BooksGuidePage = 'shelf' | 'telugu' | 'english' | 'maths' | 'evs' | 'lesson';

const TIPS: Record<
  BooksGuidePage,
  {title: string; lang: 'te-IN' | 'en-IN'; suri: string; subbu: string}
> = {
  shelf: {
    title: 'సూరి · సుబ్బు సహాయం',
    lang: 'te-IN',
    suri: 'ఇవి మన 4వ తరగతి పాఠ్య పుస్తకాలు! తెలుగు, English, గణితం, EVS లో నీకు నచ్చిన పుస్తకాన్ని తెరవండి.',
    subbu: 'పైనున్న 🔍 బటన్ నొక్కి ఏ పాఠాన్నైనా వెతకవచ్చు. చదవండి నొక్కి వింటూ, ఆడండి ⭐ నొక్కి నక్షత్రాలు గెలుచుకో!',
  },
  telugu: {
    title: 'తెలుగు లోగిలి సహాయం',
    lang: 'te-IN',
    suri: 'ఇది మన 4వ తరగతి తెలుగు లోగిలి! పైనున్న "సెం" బటన్‌లో ముఖచిత్రం, విషయసూచిక, గీతాలు, అపోహల పోస్టర్లు ఉన్నాయి.',
    subbu: 'ప్రతి పాఠానికి చదవండి మరియు ఆడండి ⭐ బటన్లు ఉన్నాయి. స్పీకర్ నొక్కి మెరుస్తున్న పంక్తిని చూస్తూ వినండి!',
  },
  english: {
    title: 'English Guide',
    lang: 'en-IN',
    suri: 'Welcome to Class 4 English! Tap the "Sem" button at the top for Contents, Mind Map, Duties & Songs.',
    subbu: 'Tap Read to listen and follow the glowing line, or Play ⭐ for games! Cycle speed with 🐢 Slow, ▶ Normal, or 🐇 Fast.',
  },
  maths: {
    title: 'గణితం లోగిలి సహాయం',
    lang: 'te-IN',
    suri: 'ఇది మన 4వ తరగతి గణితం ప్రపంచం! తెలుగు, English లేదా రెండింటిలోనూ సులభంగా చదువుకోవచ్చు.',
    subbu: 'ముందు చదవండి లో లెక్కలు అర్థం చేసుకుని, ఆ తర్వాత ఆడండి ⭐ తో ప్రాక్టీస్ చేయి!',
  },
  evs: {
    title: 'EVS లోగిలి సహాయం',
    lang: 'te-IN',
    suri: 'ఇది మన పరిసరాల విజ్ఞానం ప్రపంచం! ప్రకృతి, ప్రయాణం, పండుగలు, కమ్యూనికేషన్ గురించి తెలుసుకుందాం.',
    subbu: 'పైనున్న "సెం" బటన్‌లో విషయసూచిక, భావనాపటం మరియు అపోహల పోస్టర్లు చూడవచ్చు!',
  },
  lesson: {
    title: 'పాఠం సహాయం',
    lang: 'te-IN',
    suri: 'ఇక్కడ Text Book మరియు Work Book మధ్య ఎప్పుడైనా మారవచ్చు. చిన్న స్పీకర్ బటన్ నొక్కి మెరుస్తున్న పంక్తిని చూస్తూ వినండి!',
    subbu: 'పక్కనున్న వేగం బటన్‌తో 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం మార్చుకో. ప్రతి కొత్త అభ్యాసానికి ఒక బంగారు నక్షత్రం!',
  },
};

const SOURCE_ID = 'books-suri-guide';
const SIZE = 52;
type Point = {x: number; y: number};

const clamp = (p: Point): Point => ({
  x: Math.max(4, Math.min(window.innerWidth - SIZE - 4, p.x)),
  y: Math.max(8, Math.min(window.innerHeight - SIZE - 4, p.y)),
});

const initialPos = (): Point =>
  clamp({
    x: window.innerWidth - SIZE - 12,
    y: window.innerHeight - SIZE - 56,
  });

function dispatchToast(msg: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
  }
}

export const BooksSuriGuide: React.FC<{page: BooksGuidePage}> = ({page}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Point>(initialPos);
  const moved = useRef(false);
  const drag = useRef<{start: Point; origin: Point; didMove: boolean} | null>(null);
  const suppressClick = useRef(false);
  const speech = useSpeechState();
  const active = speech.sourceId === SOURCE_ID && speech.status !== 'idle';
  const tip = TIPS[page];

  useEffect(() => {
    setOpen(false);
    if (!moved.current) setPos(initialPos());
    return () => {
      if (getSpeechSnapshot().sourceId === SOURCE_ID) {
        stopSpeech();
      }
    };
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (getSpeechSnapshot().sourceId === SOURCE_ID) stopSpeech();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    const onResize = () => setPos((p) => (moved.current ? clamp(p) : initialPos()));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleClose = () => {
    if (getSpeechSnapshot().sourceId === SOURCE_ID) stopSpeech();
    setOpen(false);
  };

  const handleToggleSpeech = () => {
    if (active) {
      stopSpeech();
      return;
    }
    if (isAppMuted()) {
      window.dispatchEvent(new Event('dmb-sound-muted'));
      dispatchToast(
        tip.lang === 'en-IN'
          ? '🔇 Turn on the speaker button at the top!'
          : '🔇 పైనున్న స్పీకర్ బటన్ ఆన్ చేయండి!',
      );
      return;
    }
    speakText(`${tip.suri}\n\n${tip.subbu}`, tip.lang, dispatchToast, {
      sourceId: SOURCE_ID,
      toggle: false,
    });
  };

  return (
    <>
      <button
        type="button"
        aria-label="సూరి సుబ్బు సహాయం — నొక్కండి లేదా జరపండి"
        title="సూరి సుబ్బు సహాయం"
        style={{left: pos.x, top: pos.y, width: SIZE, height: SIZE, touchAction: 'none'}}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          suppressClick.current = false;
          drag.current = {start: {x: e.clientX, y: e.clientY}, origin: pos, didMove: false};
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          const dx = e.clientX - d.start.x;
          const dy = e.clientY - d.start.y;
          if (!d.didMove && Math.hypot(dx, dy) < 6) return;
          d.didMove = true;
          moved.current = true;
          setPos(clamp({x: d.origin.x + dx, y: d.origin.y + dy}));
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          if (d.didMove) {
            suppressClick.current = true;
            setPos((p) =>
              clamp({
                ...p,
                x: p.x + SIZE / 2 < window.innerWidth / 2 ? 6 : window.innerWidth - SIZE - 6,
              }),
            );
          }
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
          suppressClick.current = true;
        }}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          setOpen(true);
        }}
        className="fixed z-40 cursor-grab overflow-hidden rounded-full border-[3px] border-[#d9aa45] bg-[#fff5d9] shadow-[0_4px_14px_rgba(25,76,48,0.32)] active:cursor-grabbing active:scale-95 transition-transform"
      >
        <img
          src={BRAND.suriSubbuImg}
          alt="సూరి మరియు సుబ్బు"
          draggable={false}
          className="pointer-events-none h-full w-full object-cover"
        />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#17302b]/45 backdrop-blur-sm p-3 sm:items-center"
          onClick={handleClose}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={tip.title}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-[28px] border-2 border-[#d9b363] bg-gradient-to-b from-[#fff7df] to-white p-4 text-[#17302b] shadow-2xl animate-pop-in"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#1b7a45]">{tip.title}</h2>
              <button
                type="button"
                autoFocus
                aria-label="మూసివేయి"
                onClick={handleClose}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#355543] shadow-sm hover:bg-[#eff5f1] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <img
                  src={BRAND.suriImg}
                  alt="సూరి"
                  className="h-11 w-11 shrink-0 rounded-full border-2 border-[#d9aa45] bg-[#fff5d9] object-cover object-top"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#1b7a45]">సూరి</p>
                  <p className="mt-0.5 text-sm font-semibold leading-relaxed">{tip.suri}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <img
                  src={BRAND.subbuImg}
                  alt="సుబ్బు"
                  className="h-11 w-11 shrink-0 rounded-full border-2 border-[#d9aa45] bg-[#fff5d9] object-cover object-top"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#1b7a45]">సుబ్బు</p>
                  <p className="mt-0.5 text-sm font-semibold leading-relaxed">{tip.subbu}</p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={handleToggleSpeech}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1b7a45] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#11522e] active:translate-y-0.5 transition cursor-pointer"
              >
                {active ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-4 w-4" />}
                <span>{active ? 'ఆపండి' : 'వినండి'}</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] rounded-2xl border border-[#d9b363] bg-white px-4 py-2.5 text-sm font-extrabold text-[#795719] hover:bg-[#fff7df] transition cursor-pointer"
              >
                మూసివేయి
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
};
