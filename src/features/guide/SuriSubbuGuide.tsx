import {Square, Volume2, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useSpeechState} from '../../hooks/useSpeechState';
import {
  cycleSpeechRate,
  getSpeechSnapshot,
  isAppMuted,
  playChime,
  speakText,
  stopSpeech,
  type SpeechRate,
} from '../../lib/audio';
import {BRAND} from '../../lib/brand';

type GuidePage =
  | 'home'
  | 'books'
  | 'telugu'
  | 'english'
  | 'maths'
  | 'evs'
  | 'lesson'
  | 'front-matter'
  | 'misconceptions'
  | 'desageethalu'
  | 'profile';
type Lines = [string, string];

const guidance: Record<GuidePage, Lines> = {
  home: [
    'నమస్తే! మన డిజిటల్ మన బడి 4వ తరగతికి స్వాగతం! మంచి మాటలు, గొప్ప వ్యక్తుల జీవితాలు, దేశ భక్తి గీతాలు ఇక్కడ తెలుసుకుందాం.',
    'ముందుగా నా గురించి విభాగంలో నీ ఐడీని సృష్టించుకుని, నీ ఫొటోను జోడించు. పాఠ్య పుస్తకాలలో తెలుగు, English, గణితం, EVS ఎంచుకో. చదువుదాం… నేర్చుకుందాం… ఎదుగుదాం!',
  ],
  books: [
    'ఇవి మన 4వ తరగతి పాఠ్య పుస్తకాలు! తెలుగు, English, గణితం, పరిసరాల విజ్ఞానం (EVS) ఇక్కడ ఉన్నాయి.',
    'పుస్తకాన్ని తెరిచి, చదవండి నొక్కి వింటూ — ఆడండి ⭐ నొక్కి నక్షత్రాలు గెలుచుకో!',
  ],
  telugu: [
    'ఇది మన 4వ తరగతి తెలుగు లోగిలి! ఇక్కడ తెలుగు పాఠాలు, వర్క్‌బుక్ ఉన్నాయి.',
    'ఒక పాఠాన్ని ఎంచుకో. చిన్న స్పీకర్ నొక్కి మెరుస్తున్న పంక్తిని లేదా వరుసను చూస్తూ వినండి!',
  ],
  english: [
    'Welcome to Class 4 English! Tap the compact speaker button to listen and follow the glowing line or row.',
    'Tap Read for lessons or Play ⭐ for games! Switch speed with 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం.',
  ],
  maths: [
    'ఇది మన 4వ తరగతి గణిత ప్రపంచం! తెలుగు, English లేదా రెండింటిలోనూ సంఖ్యలు, లెక్కలు నేర్చుకుందాం.',
    'ముందు చదవండి లో లెక్కలు అర్థం చేసుకుని, చిన్న స్పీకర్ నొక్కి వింటూ ఆ తర్వాత ఆడండి ⭐ తో ప్రాక్టీస్ చేయి!',
  ],
  evs: [
    'ఇది మన పరిసరాల విజ్ఞానం (EVS) ప్రపంచం! ప్రకృతి, ప్రయాణం, పండుగలు, ఆరోగ్యం గురించి తెలుసుకుందాం.',
    'పాఠ్యపుస్తకం, వర్క్‌బుక్ రెండింటినీ చూసి ప్రతి వరుసను నొక్కి సులభంగా నేర్చుకో!',
  ],
  lesson: [
    'ఇప్పుడు మన పాఠం నేర్చుకుందాం! చిన్న స్పీకర్ బటన్ నొక్కి మెరుస్తున్న పంక్తిని లేదా వరుసను చూస్తూ వినండి.',
    'పక్కనున్న వేగం బటన్‌తో 🐢 నెమ్మది / ▶ సాధారణం / 🐇 వేగం మార్చుకో. ప్రతి కొత్త అభ్యాసానికి ఒక బంగారు నక్షత్రం!',
  ],
  'front-matter': [
    'ఇక్కడ పుస్తకంలోని ముఖచిత్రం, విషయసూచిక, భావనాపటం వంటి ప్రత్యేక విభాగాలు ఉన్నాయి.',
    'విభాగాన్ని ఎంచుకొని చిన్న స్పీకర్ నొక్కి విను. వెనక్కి వెళ్లాలంటే పై బటన్ నొక్కు.',
  ],
  misconceptions: [
    'ఇక్కడ మనం సాధారణంగా చేసే పొరపాట్లను చిత్రాలతో తెలుసుకుందాం.',
    'చిత్రాన్ని జాగ్రత్తగా చూసి చిన్న స్పీకర్ నొక్కి సరైన విషయాన్ని నేర్చుకో.',
  ],
  desageethalu: [
    'మన దేశ భక్తి గీతాల ప్రపంచానికి స్వాగతం! గీతాల ద్వారా మన దేశ గొప్పతనాన్ని తెలుసుకుందాం.',
    'నీకు నచ్చిన గీతాన్ని ఎంచుకుని, చిన్న స్పీకర్ బటన్ నొక్కి విను. పంక్తిని చూస్తూ భావాన్ని కూడా తెలుసుకుందాం!',
  ],
  profile: [
    'ఇది నీ గురించి విభాగం! ముందుగా నీ ఐడీని సృష్టించుకుని, నీ ఫొటోను జోడించు.',
    'నీ నక్షత్రాలు, పాఠాల ప్రగతి మరియు వాయిస్ సెట్టింగ్స్ ఇక్కడ చూడు. చాలా బాగా నేర్చుకుంటున్నావు!',
  ],
};

const SOURCE_ID = 'suri-subbu-guide';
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
  const maxY = Math.max(minY, window.innerHeight - SIZE - 8);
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

const initial = (): Point => {
  const {maxX, maxY} = getBounds();
  const rect = document.getElementById('suri-signature-strip')?.getBoundingClientRect();
  return clamp({
    x: maxX - 4,
    y: rect ? rect.top + (rect.height - SIZE) / 2 : maxY,
  });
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

function notify(msg: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
  }
}

export function SuriSubbuGuide({page, onHide}: {page: GuidePage; onHide: () => void}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Point>(initial);
  const moved = useRef(false);
  const drag = useRef<{start: Point; origin: Point; didMove: boolean} | null>(null);
  const suppressClick = useRef(false);
  const speech = useSpeechState();
  const active = speech.sourceId === SOURCE_ID && speech.status !== 'idle';
  const lines = guidance[page];
  const speed = getSpeedMeta(speech.rate);

  useEffect(() => {
    setOpen(false);
    if (!moved.current) setPos(initial());
    return () => {
      if (getSpeechSnapshot()?.sourceId === SOURCE_ID) {
        stopSpeech();
      }
    };
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (getSpeechSnapshot()?.sourceId === SOURCE_ID) stopSpeech();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  useEffect(() => {
    const resize = () => setPos((p) => (moved.current ? clamp(p) : initial()));
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const close = () => {
    if (getSpeechSnapshot()?.sourceId === SOURCE_ID) stopSpeech();
    setOpen(false);
  };

  const handleCycleSpeed = () => {
    const next = cycleSpeechRate();
    playChime('tap');
    notify(getSpeedMeta(next).toast);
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
      notify(MUTE_TOAST);
      return;
    }
    speakText(lines.join('\n\n'), page === 'english' ? 'en-IN' : 'te-IN', notify, {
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
          onClick={close}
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
                onClick={close}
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
              {lines.map((line, i) => (
                <div key={i} className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                  <p className="text-xs font-extrabold text-[#1b7a45]">{i === 0 ? 'సూరి' : 'సుబ్బు'}</p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed">{line}</p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                close();
                onHide();
              }}
              className="mt-3 w-full rounded-xl border border-[#d9b363] bg-white px-3 py-2 text-sm font-bold text-[#795719] cursor-pointer"
            >
              సహాయ చిహ్నాన్ని దాచు
            </button>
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
}
