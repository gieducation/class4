import {Square, Volume2, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useSpeechState} from '../hooks/useSpeechState';
import {
  cycleSpeechRate,
  getSpeechSnapshot,
  isAppMuted,
  playChime,
  speakText,
  stopSpeech,
  type SpeechRate,
} from '../lib/audio';
import {BRAND} from '../lib/brand';

export type BooksGuidePage = 'shelf' | 'telugu' | 'english' | 'maths' | 'evs' | 'lesson';

const TIPS: Record<BooksGuidePage, {lang: 'te-IN' | 'en-IN'; suri: string; subbu: string}> = {
  shelf: {
    lang: 'te-IN',
    suri: 'ఇవి మన 4వ తరగతి పాఠ్య పుస్తకాలు! తెలుగు, English, గణితం, EVS లో నీకు నచ్చిన పుస్తకాన్ని తెరవండి.',
    subbu: 'పైనున్న 🔍 బటన్ నొక్కి ఏ పాఠాన్నైనా వెతకవచ్చు. చదవండి నొక్కి వింటూ, ఆడండి ⭐ నొక్కి నక్షత్రాలు గెలుచుకో!',
  },
  telugu: {
    lang: 'te-IN',
    suri: 'ఇది మన 4వ తరగతి తెలుగు లోగిలి! పైనున్న "సెం" బటన్‌లో ముఖచిత్రం, విషయసూచిక, గీతాలు, అపోహల పోస్టర్లు ఉన్నాయి.',
    subbu: 'ప్రతి పాఠానికి చదవండి మరియు ఆడండి ⭐ బటన్లు ఉన్నాయి. చిన్న స్పీకర్ నొక్కి మెరుస్తున్న పంక్తిని లేదా వరుసను చూస్తూ వినండి!',
  },
  english: {
    lang: 'en-IN',
    suri: 'Welcome to Class 4 English! Tap the "Sem" button at the top for Contents, Mind Map, Duties & Songs.',
    subbu: 'Tap Read to listen and follow the glowing line or row, or Play ⭐ for games! Switch speed with 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం.',
  },
  maths: {
    lang: 'te-IN',
    suri: 'ఇది మన 4వ తరగతి గణితం ప్రపంచం! తెలుగు, English లేదా రెండింటిలోనూ సులభంగా చదువుకోవచ్చు.',
    subbu: 'ముందు చదవండి లో లెక్కలు అర్థం చేసుకుని, చిన్న స్పీకర్ నొక్కి వింటూ ఆ తర్వాత ఆడండి ⭐ తో ప్రాక్టీస్ చేయి!',
  },
  evs: {
    lang: 'te-IN',
    suri: 'ఇది మన పరిసరాల విజ్ఞానం (EVS) ప్రపంచం! ప్రకృతి, ప్రయాణం, పండుగలు, కమ్యూనికేషన్ గురించి తెలుసుకుందాం.',
    subbu: 'పైనున్న "సెం" బటన్‌లో విషయసూచిక, భావనాపటం మరియు అపోహల పోస్టర్లు చూడవచ్చు! ప్రతి వరుసను నొక్కి వినవచ్చు.',
  },
  lesson: {
    lang: 'te-IN',
    suri: 'ఇక్కడ Text Book మరియు Work Book మధ్య ఎప్పుడైనా మారవచ్చు. చిన్న స్పీకర్ బటన్ నొక్కి మెరుస్తున్న పంక్తిని లేదా వరుసను చూస్తూ వినండి!',
    subbu: 'పక్కనున్న వేగం బటన్‌తో 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం మార్చుకో. ప్రతి కొత్త అభ్యాసానికి ఒక బంగారు నక్షత్రం!',
  },
};

const SOURCE_ID = 'books-suri-guide';
const SIZE = 52;
const MUTE_TOAST = '🔇 శబ్దం ఆఫ్‌లో ఉంది. పైన ఉన్న స్పీకర్ ఆన్ చేయండి.';
type Point = {x: number; y: number};

const getBounds = () => {
  if (typeof window === 'undefined') {
    return {minX: 4, maxX: 300, minY: 60, maxY: 600};
  }
  const rawHeaderBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const headerBottom = rawHeaderBottom > 0 && rawHeaderBottom < 140 ? rawHeaderBottom : 52;
  const rawFooterTop =
    document.getElementById('suri-guide-footer')?.getBoundingClientRect().top ??
    document.getElementById('suri-signature-strip')?.getBoundingClientRect().top ??
    document.querySelector('footer')?.getBoundingClientRect().top ??
    window.innerHeight;
  const footerTop =
    rawFooterTop > headerBottom + SIZE + 16 && rawFooterTop <= window.innerHeight
      ? rawFooterTop
      : window.innerHeight - 56;
  const minY = Math.max(8, Math.round(headerBottom) + 6);
  const maxY = Math.max(minY, Math.round(footerTop) - SIZE - 6);
  return {
    minX: 4,
    maxX: Math.max(4, window.innerWidth - SIZE - 4),
    minY,
    maxY,
  };
};

const clamp = (p: Point): Point => {
  const {minX, maxX, minY, maxY} = getBounds();
  return {
    x: Math.max(minX, Math.min(maxX, p.x)),
    y: Math.max(minY, Math.min(maxY, p.y)),
  };
};

const initialPos = (): Point => {
  const {maxX, maxY} = getBounds();
  return clamp({x: maxX - 4, y: maxY - 4});
};

const getSpeedMeta = (rate: SpeechRate) => {
  if (rate <= 0.5) {
    return {
      label: '🐢 నెమ్మది',
      toast: '🐢 వేగం: నెమ్మది',
      cls: 'border-[#9ec8eb] bg-[#edf6ff] text-[#184f80]',
    };
  }
  if (rate >= 1.5) {
    return {
      label: '🐇 వేగం',
      toast: '🐇 వేగం: వేగం',
      cls: 'border-[#b9dfc6] bg-[#eefaf2] text-[#145a32]',
    };
  }
  return {
    label: '▶ సాధారణం',
    toast: '▶ వేగం: సాధారణం',
    cls: 'border-[#f0c64d] bg-[#fff9e6] text-[#5c3e00]',
  };
};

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
  const speed = getSpeedMeta(speech.rate);

  useEffect(() => {
    setOpen(false);
    if (!moved.current) setPos(initialPos());
    return () => {
      if (getSpeechSnapshot()?.sourceId === SOURCE_ID) {
        stopSpeech();
      }
    };
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (getSpeechSnapshot()?.sourceId === SOURCE_ID) stopSpeech();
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
    if (getSpeechSnapshot()?.sourceId === SOURCE_ID) stopSpeech();
    setOpen(false);
  };

  const handleCycleSpeed = () => {
    const next = cycleSpeechRate();
    playChime('tap');
    dispatchToast(getSpeedMeta(next).toast);
  };

  const handleToggleSpeech = () => {
    if (active) {
      stopSpeech();
      return;
    }
    if (isAppMuted()) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dmb-sound-muted'));
      }
      dispatchToast(MUTE_TOAST);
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
        title="సూరి సుబ్బు సహాయం — నొక్కండి లేదా జరపండి"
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
        className="fixed z-40 cursor-grab overflow-hidden rounded-full border-[3px] border-[#d9aa45] bg-[#fff5d9] shadow-[0_4px_14px_rgba(25,76,48,0.3)] active:cursor-grabbing"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3"
          onClick={handleClose}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="సూరి సుబ్బు సహాయం"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full max-w-[360px] overflow-y-auto rounded-[28px] border-2 border-[#d9b363] bg-gradient-to-b from-[#fff7df] to-white p-4 text-[#17302b] shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-[#1b7a45]">సూరి · సుబ్బు సహాయం</h2>
              <button
                type="button"
                autoFocus
                aria-label="Close guide"
                onClick={handleClose}
                className="rounded-full bg-white p-2 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <img
              src={BRAND.suriSubbuImg}
              alt="సూరి మరియు సుబ్బు"
              className="mx-auto my-2 h-24 w-32 object-contain"
            />
            <div className="space-y-2">
              <div className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <p className="text-xs font-extrabold text-[#1b7a45]">సూరి</p>
                <p className="mt-1 text-sm font-semibold leading-relaxed">{tip.suri}</p>
              </div>
              <div className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <p className="text-xs font-extrabold text-[#1b7a45]">సుబ్బు</p>
                <p className="mt-1 text-sm font-semibold leading-relaxed">{tip.subbu}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCycleSpeed}
                aria-label="చదివే వేగం మార్చండి"
                className={`shrink-0 inline-flex items-center justify-center rounded-2xl border-2 px-3 py-3 text-xs font-extrabold whitespace-nowrap active:scale-95 transition cursor-pointer ${speed.cls}`}
              >
                {speed.label}
              </button>
              <button
                type="button"
                onClick={handleToggleSpeech}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1b7a45] px-4 py-3 font-bold text-white cursor-pointer"
              >
                {active ? <Square size={18} /> : <Volume2 size={20} />}
                <span>{active ? 'ఆపండి' : 'విని తెలుసుకోండి'}</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
};
