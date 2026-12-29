import {Volume2} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useSpeechState} from '../../hooks/useSpeechState';
import {
  areVoicesLoaded,
  getAvailableVoices,
  getBestVoiceLabel,
  getPreferredVoiceURI,
  playChime,
  setPreferredVoiceURI,
  setSpeechRate,
  speakText,
  subscribeVoices,
  type SpeechRate,
} from '../../lib/audio';
import {TeluguVoiceGuideModal} from '../TeluguVoiceGuideModal';

interface VoiceSettingsCardProps {
  onToast?: (msg: string) => void;
}

const SPEED_CHOICES: {rate: SpeechRate; label: string; sub: string}[] = [
  {rate: 0.5, label: '0.5x', sub: 'నెమ్మది'},
  {rate: 1, label: '1x', sub: 'సాధారణం'},
  {rate: 1.5, label: '1.5x', sub: 'వేగం'},
];

const SPEED_TOAST: Record<SpeechRate, string> = {
  0.5: '🐢 వేగం: 0.5x (చాలా నెమ్మది)',
  1: '▶️ వేగం: 1x (పిల్లలకు అనుకూల సాధారణ వేగం)',
  1.5: '🐇 వేగం: 1.5x (కొంచెం వేగం)',
};

export const VoiceSettingsCard: React.FC<VoiceSettingsCardProps> = ({onToast}) => {
  const speech = useSpeechState();
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [, setVersion] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);

  const refreshVoices = () => setVersion((v) => v + 1);

  useEffect(() => {
    if (!supported) return;
    const unsub = subscribeVoices(refreshVoices);
    // Re-check once after mount in case voices populated asynchronously before listener attached.
    const t = window.setTimeout(refreshVoices, 350);
    return () => {
      unsub();
      window.clearTimeout(t);
    };
  }, [supported]);

  const teVoices = supported ? getAvailableVoices('te-IN') : [];
  const enVoices = supported ? getAvailableVoices('en-IN') : [];
  const voicesLoaded = supported ? areVoicesLoaded() : false;
  const teUri = getPreferredVoiceURI('te-IN');
  const enUri = getPreferredVoiceURI('en-IN');

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
    else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dmb-toast', {detail: msg}));
    }
  };

  return (
    <section className="rounded-[24px] border-2 border-[#b9dfc6] bg-white p-4 shadow-sm space-y-3.5">
      <div>
        <h3 className="text-sm font-extrabold text-[#17302b]">
          వాయిస్ సెట్టింగ్స్ (తెలుగు &amp; English)
        </h3>
        <p className="mt-0.5 text-xs font-medium text-[#4a6658]">
          పిల్లలకు స్పష్టంగా వినిపించే Indian / Google వాయిస్‌లు మరియు నెమ్మదైన వేగం
        </p>
      </div>

      {!supported ? (
        <div className="rounded-xl border border-[#f2c97d] bg-[#fff8e6] px-3 py-2.5 text-xs font-bold text-[#6b4700]">
          ఈ బ్రౌజర్‌లో ఆడియో వాయిస్ సదుపాయం లేదు. దయచేసి Chrome లో తెరవండి.
        </div>
      ) : (
        <>
          {/* Synced 3-column Speed Picker */}
          <div className="space-y-1.5">
            <p className="text-xs font-extrabold text-[#1b7a45]">మాట్లాడే వేగం</p>
            <div className="grid grid-cols-3 gap-2">
              {SPEED_CHOICES.map((opt) => {
                const active = speech.rate === opt.rate;
                return (
                  <button
                    key={opt.rate}
                    type="button"
                    onClick={() => {
                      setSpeechRate(opt.rate);
                      playChime('tap');
                      notify(SPEED_TOAST[opt.rate]);
                    }}
                    className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 px-2 py-1.5 transition cursor-pointer ${
                      active
                        ? 'border-[#1b7a45] bg-[#e6f4ea] text-[#145a32] shadow-sm'
                        : 'border-[#d6e8dc] bg-[#f7fbf8] text-[#355543] hover:bg-[#eef8f1]'
                    }`}
                  >
                    <span className="text-sm font-extrabold tabular-nums">{opt.label}</span>
                    <span className="text-[10px] font-bold">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Telugu Voice Selector */}
          <div className="space-y-1.5">
            <label htmlFor="dmb-te-voice" className="block text-xs font-extrabold text-[#17302b]">
              తెలుగు వాయిస్ (Andhra / Google)
            </label>
            <div className="flex items-center gap-2">
              <select
                id="dmb-te-voice"
                value={teVoices.some((v) => v.voiceURI === teUri) ? teUri : ''}
                onChange={(e) => {
                  setPreferredVoiceURI('te-IN', e.target.value);
                  playChime('tap');
                  setVersion((v) => v + 1);
                }}
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#cde3d5] bg-[#f6fbf7] px-3 text-xs font-bold text-[#17302b] focus:border-[#1b7a45] focus:bg-white focus:outline-none"
              >
                <option value="">
                  Auto (ఉత్తమ తెలుగు వాయిస్){teVoices.length > 0 ? ` — ${getBestVoiceLabel('te-IN')}` : ''}
                </option>
                {teVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  speakText(
                    'నమస్తే పిల్లలు! తెలుగు పాఠాలను ఆడుతూ, పాడుతూ నేర్చుకుందాం.',
                    'te-IN',
                    notify,
                    {sourceId: 'profile-voice-test-te', toggle: false},
                  );
                }}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-[#1b7a45] px-3.5 text-xs font-extrabold text-white shadow-[0_3px_0_#11522e] active:translate-y-0.5 transition whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="h-4 w-4 shrink-0" />
                <span>టెస్ట్</span>
              </button>
            </div>

            {voicesLoaded && teVoices.length === 0 && (
              <div className="rounded-xl border border-[#f2c97d] bg-[#fff8e6] px-3 py-2.5 text-[11px] font-bold leading-relaxed text-[#6b4700] space-y-2">
                <p>
                  మీ ఫోన్‌లో తెలుగు వాయిస్ లేదు. ఫోన్‌లో: Settings → Text-to-speech → Google → Install
                  voice data → తెలుగు ఇన్‌స్టాల్ చేయండి.
                </p>
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="inline-flex items-center rounded-full border border-[#e0b23c] bg-white px-3 py-1 text-[11px] font-extrabold text-[#6b4700] shadow-xs hover:bg-[#fff3cc] transition cursor-pointer"
                >
                  సెటప్ గైడ్ చూడండి →
                </button>
              </div>
            )}
          </div>

          {/* English Voice Selector */}
          <div className="space-y-1.5">
            <label htmlFor="dmb-en-voice" className="block text-xs font-extrabold text-[#17302b]">
              English Voice (Indian / Google)
            </label>
            <div className="flex items-center gap-2">
              <select
                id="dmb-en-voice"
                value={enVoices.some((v) => v.voiceURI === enUri) ? enUri : ''}
                onChange={(e) => {
                  setPreferredVoiceURI('en-IN', e.target.value);
                  playChime('tap');
                  setVersion((v) => v + 1);
                }}
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#cde3d5] bg-[#f6fbf7] px-3 text-xs font-bold text-[#17302b] focus:border-[#1b7a45] focus:bg-white focus:outline-none"
              >
                <option value="">
                  Auto (Best Indian English){enVoices.length > 0 ? ` — ${getBestVoiceLabel('en-IN')}` : ''}
                </option>
                {enVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  playChime('tap');
                  speakText(
                    'Hello children! Let us learn English happily together.',
                    'en-IN',
                    notify,
                    {sourceId: 'profile-voice-test-en', toggle: false},
                  );
                }}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-[#2466a8] px-3.5 text-xs font-extrabold text-white shadow-[0_3px_0_#163f6d] active:translate-y-0.5 transition whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="h-4 w-4 shrink-0" />
                <span>Test</span>
              </button>
            </div>
          </div>

          <p className="rounded-xl bg-[#f4fbf6] border border-[#dcece2] px-3 py-2 text-[11px] font-medium leading-relaxed text-[#35634a]">
            గమనిక: ఏదైనా సౌండ్ బాక్స్ పక్కనున్న స్పీడ్ బటన్‌తో అన్ని పాఠాలు, పాటల వేగం ఒకేసారి
            మారుతుంది.
          </p>
        </>
      )}

      <TeluguVoiceGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onResolved={() => {
          refreshVoices();
          notify('🎉 తెలుగు వాయిస్ సిద్ధంగా ఉంది!');
        }}
        onToast={notify}
      />
    </section>
  );
};
