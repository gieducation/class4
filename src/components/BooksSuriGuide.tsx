import {Square, Volume2, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useSpeechState} from '../hooks/useSpeechState';
import {speakText, stopSpeech} from '../lib/audio';
import {BRAND} from '../lib/brand';

export type BooksGuidePage = 'shelf' | 'telugu' | 'english' | 'maths' | 'evs' | 'lesson';

const TIPS: Record<BooksGuidePage, {title: string; lang: 'te-IN' | 'en-IN'; suri: string; subbu: string}> = {
  shelf: {
    title: 'సూరి · సుబ్బు సహాయం',
    lang: 'te-IN',
    suri: 'ఇవి మన 4వ తరగతి పాఠ్య పుస్తకాలు! తెలుగు, English, గణితం, EVS లో నీకు నచ్చిన పుస్తకాన్ని ఎంచుకో.',
    subbu: 'పైనున్న 🔍 బటన్ నొక్కి ఏ పాఠాన్నైనా వెంటనే వెతకవచ్చు. చదువుతూ బంగారు నక్షత్రాలు గెలుచుకో!',
  },
  telugu: {
    title: 'తెలుగు లోగిలి సహాయం',
    lang: 'te-IN',
    suri: 'ఇది మన 4వ తరగతి తెలుగు లోగిలి! పైనున్న "సెం" బటన్‌లో ముఖచిత్రం, విషయసూచిక, గీతాలు, అపోహల పోస్టర్లు ఉన్నాయి.',
    subbu: 'ప్రతి పాఠానికి Text Book మరియు Work Book బటన్లు ఉన్నాయి. గేయాలు, పద్యాలు వింటూ ఆనందంగా నేర్చుకో!',
  },
  english: {
    title: 'English Guide',
    lang: 'en-IN',
    suri: 'Welcome to Class 4 English! Tap the "Sem" button at the top for Contents, Mind Map, Duties & Songs.',
    subbu: 'Every unit has big Text Book and Work Book buttons. Listen to rhymes slowly using the speed button!',
  },
  maths: {
    title: 'గణితం లోగిలి సహాయం',
    lang: 'te-IN',
    suri: 'ఇది మన 4వ తరగతి గణితం ప్రపంచం! తెలుగు, English లేదా రెండింటిలోనూ సులభంగా చదువుకోవచ్చు.',
    subbu: 'ముందు Text Book లో లెక్కలు అర్థం చేసుకుని, ఆ తర్వాత Work Book ఆటలతో ప్రాక్టీస్ చేయి!',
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
    suri: 'ఇక్కడ Text Book మరియు Work Book మధ్య ఎప్పుడైనా సులభంగా మారవచ్చు.',
    subbu: 'సౌండ్ బాక్స్ పక్కనున్న 0.5x / 1x / 1.5x బటన్‌తో వాయిస్ వేగాన్ని మార్చుకో. ప్రతి అభ్యాసానికి ఒక నక్షత్రం!',
  },
};

const SOURCE_ID = 'books-suri-guide';

export const BooksSuriGuide: React.FC<{page: BooksGuidePage}> = ({page}) => {
  const [open, setOpen] = useState(false);
  const speech = useSpeechState();
  const speechSourceRef = useRef(speech.sourceId);
  speechSourceRef.current = speech.sourceId;
  const active = speech.sourceId === SOURCE_ID && speech.status !== 'idle';
  const tip = TIPS[page];

  useEffect(() => {
    setOpen(false);
    return () => {
      if (speechSourceRef.current === SOURCE_ID) {
        stopSpeech();
      }
    };
  }, [page]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (speechSourceRef.current === SOURCE_ID) stopSpeech();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleClose = () => {
    if (speechSourceRef.current === SOURCE_ID) stopSpeech();
    setOpen(false);
  };

  const handleToggleSpeech = () => {
    if (active) {
      stopSpeech();
    } else {
      speakText(`${tip.suri}\n\n${tip.subbu}`, tip.lang, undefined, {
        sourceId: SOURCE_ID,
        toggle: false,
      });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="సూరి సుబ్బు సహాయం"
        title="సూరి సుబ్బు సహాయం"
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+52px)] right-3 z-40 h-[52px] w-[52px] overflow-hidden rounded-full border-[3px] border-[#d9aa45] bg-[#fff5d9] shadow-[0_4px_14px_rgba(25,76,48,0.32)] active:scale-95 transition cursor-pointer"
      >
        <img
          src={BRAND.suriSubbuImg}
          alt="సూరి మరియు సుబ్బు"
          draggable={false}
          className="h-full w-full object-cover"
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

            <img
              src={BRAND.suriSubbuImg}
              alt="సూరి మరియు సుబ్బు"
              className="mx-auto my-2 h-20 w-28 object-contain"
            />

            <div className="space-y-2">
              <div className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <p className="text-xs font-extrabold text-[#1b7a45]">సూరి</p>
                <p className="mt-0.5 text-sm font-semibold leading-relaxed">{tip.suri}</p>
              </div>
              <div className="rounded-2xl border border-[#d5e8d8] bg-[#f0f9f2] p-3">
                <p className="text-xs font-extrabold text-[#1b7a45]">సుబ్బు</p>
                <p className="mt-0.5 text-sm font-semibold leading-relaxed">{tip.subbu}</p>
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
