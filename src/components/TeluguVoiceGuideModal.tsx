import {CheckCircle2, RefreshCw, Volume2, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {playChime, refreshVoicesAndCheck, speakText} from '../lib/audio';

interface TeluguVoiceGuideModalProps {
  open: boolean;
  onClose: () => void;
  onResolved?: (bestTeLabel: string) => void;
  onToast?: (msg: string) => void;
}

type CheckState =
  | {kind: 'idle'}
  | {kind: 'unsupported'}
  | {kind: 'ready'; label: string}
  | {kind: 'missing'};

const SETUP_STEPS = [
  {
    num: 1,
    title: 'ఫోన్ సెట్టింగ్స్ తెరవండి',
    detail: 'Settings → Accessibility / System → Text-to-speech output',
  },
  {
    num: 2,
    title: 'Google వాయిస్ ఎంచుకోండి',
    detail: 'Preferred engine → Speech Services by Google',
  },
  {
    num: 3,
    title: 'తెలుగు డౌన్‌లోడ్ చేయండి',
    detail: '⚙️ Settings → Install voice data → తెలుగు (India)',
  },
];

export const TeluguVoiceGuideModal: React.FC<TeluguVoiceGuideModalProps> = ({
  open,
  onClose,
  onResolved,
  onToast,
}) => {
  const [status, setStatus] = useState<CheckState>({kind: 'idle'});

  useEffect(() => {
    if (!open) {
      setStatus({kind: 'idle'});
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
    else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
    }
  };

  const handleCheckAndTest = () => {
    playChime('tap');
    const summary = refreshVoicesAndCheck();
    if (!summary.supported) {
      setStatus({kind: 'unsupported'});
      return;
    }
    if (summary.teCount > 0) {
      setStatus({kind: 'ready', label: summary.bestTeLabel});
      speakText('నమస్తే పిల్లలు! తెలుగు వాయిస్ ఇప్పుడు చక్కగా పనిచేస్తోంది.', 'te-IN', notify, {
        sourceId: 'telugu-voice-guide-test',
        toggle: false,
      });
      onResolved?.(summary.bestTeLabel);
      return;
    }
    setStatus({kind: 'missing'});
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#17302b]/50 backdrop-blur-sm p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="te-voice-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-[28px] border-2 border-[#b9dfc6] bg-white p-5 shadow-2xl space-y-4 animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#fff3cc] border border-[#e6b422] text-[#6b4700]">
              <Volume2 className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="te-voice-guide-title"
                className="text-lg font-extrabold leading-snug text-[#17302b]"
              >
                తెలుగు వాయిస్ సెటప్
              </h2>
              <p className="text-xs font-semibold text-[#1b7a45]">
                ఒక్కసారి ఇన్‌స్టాల్ చేస్తే ఆఫ్‌లైన్‌లో కూడా పనిచేస్తుంది
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="మూసివేయి"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eef5f0] text-[#355543] hover:bg-[#d9ebe0] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="rounded-xl border border-[#e3efe7] bg-[#f6fbf7] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#355543]">
          భద్రతా కారణాల వల్ల బ్రౌజర్లు ఫోన్‌లోని వాయిస్ ప్యాక్‌లను స్వయంగా డౌన్‌లోడ్ చేయలేవు. కింది 3 చిన్న
          దశలను అనుసరించి తెలుగు వాయిస్‌ను ఒక్కసారి ఇన్‌స్టాల్ చేయండి:
        </p>

        <ol className="space-y-2.5">
          {SETUP_STEPS.map((step) => (
            <li
              key={step.num}
              className="flex items-start gap-3 rounded-2xl border border-[#d6e8dc] bg-white p-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1b7a45] text-xs font-extrabold text-white tabular-nums">
                {step.num}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#17302b]">{step.title}</p>
                <p className="mt-0.5 text-xs font-semibold text-[#4a6658] leading-snug">
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {status.kind === 'ready' && (
          <div className="flex items-start gap-2 rounded-2xl border border-[#9fd4b2] bg-[#eaf8ef] px-3.5 py-2.5 text-xs font-bold text-[#145a32]">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              తెలుగు వాయిస్ సిద్ధంగా ఉంది! ({status.label})
            </span>
          </div>
        )}

        {status.kind === 'missing' && (
          <div className="rounded-2xl border border-[#f0c766] bg-[#fff8e1] px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#6b4700]">
            తెలుగు వాయిస్ ఇంకా కనిపించలేదు. డౌన్‌లోడ్ పూర్తయ్యాక Chrome ను మూసి మళ్ళీ తెరవండి, ఆపై ఇక్కడ
            మళ్ళీ చెక్ చేయండి.
          </div>
        )}

        {status.kind === 'unsupported' && (
          <div className="rounded-2xl border border-[#f0c766] bg-[#fff8e1] px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#6b4700]">
            ఈ బ్రౌజర్‌లో ఆడియో వాయిస్ సదుపాయం లేదు. దయచేసి Google Chrome లో తెరవండి.
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleCheckAndTest}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1b7a45] px-4 py-3 text-sm font-extrabold text-white shadow-[0_4px_0_#11522e] active:translate-y-0.5 transition cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 shrink-0" />
            <span>మళ్ళీ చెక్ చేసి టెస్ట్ చెయ్యి</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-[#cde3d5] bg-[#f4fbf6] px-4 py-2.5 text-sm font-bold text-[#2b5240] hover:bg-[#e6f4ea] transition cursor-pointer"
          >
            {status.kind === 'ready' ? 'పూర్తయింది' : 'సరే, తర్వాత చేస్తాను'}
          </button>
        </div>
      </div>
    </div>
  );
};
