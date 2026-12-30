import React from 'react';
import {BRAND} from '../lib/brand';

export interface SuriCheerStickerProps {
  text: string;
  tone?: 'cheer' | 'hint' | 'celebrate';
  compact?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<'cheer' | 'hint' | 'celebrate', string> = {
  cheer: 'border-[#f0c64d] bg-[#fffaf0] text-[#5c3e00]',
  hint: 'border-[#9fd4b2] bg-[#eefaf2] text-[#145a32]',
  celebrate: 'border-[#e6b422] bg-[#fff3c4] text-[#4f3300]',
};

export const SuriCheerSticker: React.FC<SuriCheerStickerProps> = ({
  text,
  tone = 'cheer',
  compact = false,
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <img
        src={BRAND.suriSubbuImg}
        alt="సూరి మరియు సుబ్బు"
        className={`shrink-0 rounded-full border-2 border-[#d9aa45] bg-[#fff5d9] object-cover shadow-xs ${
          compact ? 'h-8 w-8' : 'h-11 w-11'
        }`}
      />
      <div
        className={`min-w-0 rounded-2xl rounded-bl-md border ${
          compact
            ? 'px-2.5 py-1.5 text-[11px] sm:text-xs font-bold leading-snug'
            : 'border-2 px-3 py-2 text-xs sm:text-sm font-extrabold leading-snug'
        } ${TONE_CLASSES[tone]}`}
      >
        {text}
      </div>
    </div>
  );
};
