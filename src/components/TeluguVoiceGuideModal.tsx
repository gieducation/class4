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

export type VoiceGuidePlatform = 'android' | 'ios' | 'desktop';

export function getVoiceGuidePlatform(): VoiceGuidePlatform {
  if (typeof navigator === 'undefined') return 'android';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return 'desktop';
}

export function getVoiceBrowserLabel(): string {
  if (typeof navigator === 'undefined') return 'బ్రౌజర్';
  const ua = navigator.userAgent || '';
  if (/Edg\/|OPR\/|Firefox\//i.test(ua)) return 'బ్రౌజర్';
  if (/Chrome\/|CriOS\//i.test(ua)) return 'Chrome';
  return 'బ్రౌజర్';
}

export function getVoiceBannerText(
  platform: VoiceGuidePlatform = getVoiceGuidePlatform(),
): string {
  if (platform === 'desktop') {
    return `PC ${getVoiceBrowserLabel()} లో తెలుగు వాయిస్ కోసం: Windows Settings → Time & language → Language & region → Telugu (Speech) ఇన్‌స్టాల్ చేయండి.`;
  }
  if (platform === 'ios') {
    return 'iPhone/iPad లో తెలుగు వాయిస్ కోసం: Settings → Accessibility → Spoken Content → Voices → Telugu డౌన్‌లోడ్ చేయండి.';
  }
  return 'తెలుగు వాయిస్ కోసం: Settings → Text-to-speech → Google → Install voice data → తెలుగు ఇన్‌స్టాల్ చేయండి.';
}

const PLATFORM_GUIDE: Record<
  VoiceGuidePlatform,
  {
    subtitle: string;
    intro: string;
    steps: {num: number; title: string; detail: string}[];
    missingHint: string;
  }
> = {
  android: {
    subtitle: 'ఒక్కసారి ఇన్‌స్టాల్ చేస్తే ఆఫ్‌లైన్‌లో కూడా పనిచేస్తుంది',
    intro:
      'బ్రౌజర్‌లు ఫోన్ వాయిస్ ప్యాక్‌ను ఆటోమేటిక్‌గా డౌన్‌లోడ్ చేయలేవు. ఈ 3 చిన్న స్టెప్స్ చేస్తే యాప్ వెంటనే ఉత్తమ తెలుగు వాయిస్‌ను గుర్తిస్తుంది:',
    steps: [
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
    ],
    missingHint:
      'ఇంకా తెలుగు వాయిస్ కనిపించలేదు. డౌన్‌లోడ్ పూర్తయిన తర్వాత Chrome ను ఒకసారి మళ్ళీ తెరిచి చెక్ చేయండి.',
  },
  ios: {
    subtitle: 'iPhone / iPad కోసం సులభమైన సెటప్',
    intro:
      'Safari/Chrome లో తెలుగు చదవాలంటే iPhone లేదా iPad లో తెలుగు వాయిస్ డౌన్‌లోడ్ చేసుకోవాలి:',
    steps: [
      {
        num: 1,
        title: 'Settings తెరవండి',
        detail: 'Settings → Accessibility → Spoken Content',
      },
      {
        num: 2,
        title: 'Voices ఎంపిక చేయండి',
        detail: 'Voices → Telugu',
      },
      {
        num: 3,
        title: 'వాయిస్ డౌన్‌లోడ్ చేయండి',
        detail: 'తెలుగు వాయిస్ పక్కన ఉన్న డౌన్‌లోడ్ ఐకాన్ నొక్కండి',
      },
    ],
    missingHint:
      'ఇంకా తెలుగు వాయిస్ కనిపించలేదు. డౌన్‌లోడ్ పూర్తయిన తర్వాత యాప్ పేజీని ఒకసారి Refresh చేయండి.',
  },
  desktop: {
    subtitle: 'Windows / Mac PC కోసం సులభమైన సెటప్',
    intro:
      'ఈ కంప్యూటర్‌లో తెలుగు వాయిస్ ఇంకా ఇన్‌స్టాల్ కాలేదు. ఈ 3 చిన్న స్టెప్స్ చేస్తే యాప్ తెలుగు చదువుతుంది:',
    steps: [
      {
        num: 1,
        title: 'PC సెట్టింగ్స్ తెరవండి',
        detail: 'Windows Settings → Time & language → Language & region',
      },
      {
        num: 2,
        title: 'తెలుగు భాషను జోడించండి',
        detail: 'Add a language → Telugu ఎంచుకుని Text-to-speech ఆప్షన్ టిక్ చేయండి',
      },
      {
        num: 3,
        title: 'బ్రౌజర్‌ను మళ్ళీ తెరవండి',
        detail: 'ఇన్‌స్టాల్ పూర్తయ్యాక మీ బ్రౌజర్‌ను ఒకసారి మూసి మళ్ళీ తెరవండి',
      },
    ],
    missingHint:
      'ఇంకా తెలుగు వాయిస్ కనిపించలేదు. Telugu Speech ప్యాక్ ఇన్‌స్టాల్ చేసి బ్రౌజర్‌ను మళ్ళీ తెరిచి చెక్ చేయండి.',
  },
};

export const TeluguVoiceGuideModal: React.FC<TeluguVoiceGuideModalProps> = ({
  open,
  onClose,
  onResolved,
  onToast,
}) => {
  const [status, setStatus] = useState<CheckState>({kind: 'idle'});
  const platform = getVoiceGuidePlatform();
  const content = PLATFORM_GUIDE[platform];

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
        className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-[28px] border-2 border-[#f0c766] bg-[#fffdf5] p-5 shadow-2xl space-y-4 animate-pop-in"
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
              <p className="text-xs font-semibold text-[#1b7a45]">{content.subtitle}</p>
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

        <p className="rounded-xl border border-[#f0dfae] bg-[#fff8e1] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#5c4308]">
          {content.intro}
        </p>

        <ol className="space-y-2.5">
          {content.steps.map((step) => (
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
            {content.missingHint}
          </div>
        )}

        {status.kind === 'unsupported' && (
          <div className="rounded-2xl border border-[#f0c766] bg-[#fff8e1] px-3.5 py-2.5 text-xs font-bold leading-relaxed text-[#6b4700]">
            ఈ బ్రౌజర్‌లో వాయిస్ సదుపాయం లేదు. దయచేసి వేరే బ్రౌజర్‌లో తెరవండి.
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
