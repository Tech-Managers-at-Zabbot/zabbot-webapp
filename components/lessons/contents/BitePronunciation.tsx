"use client";

import React from "react";
import type { BitePronunciation, YorubaTone } from "@/lib/lessons/yorubaPronunciation";

export function AlignedBiteTones({
  phrase, pronunciation, onTone,
}: {
  phrase: string;
  pronunciation: BitePronunciation;
  onTone: (tone: YorubaTone) => void;
}) {
  return (
    <div className="w-full min-w-0">
      <span className="sr-only">{phrase}</span>
      <div className="flex flex-wrap justify-center items-start gap-x-3 gap-y-1 max-w-full">
        {pronunciation.words.map((word, wi) => (
          <span key={wi} className="inline-flex flex-wrap justify-center items-start max-w-full">
            {word.map((letter, li) => (
              <span key={li} className="inline-flex flex-col items-center shrink-0">
                <span aria-hidden="true" className="text-[#F15B29] text-[clamp(2rem,8vw,3.75rem)] md:text-[60px] leading-[1.3] font-[700]">
                  {letter.text}
                </span>
                {letter.tone && (
                  <button
                    type="button"
                    aria-label={`${letter.tone} tone for ${letter.text}`}
                    onClick={() => onTone(letter.tone!)}
                    className="text-[#975945] text-xs sm:text-sm min-h-11 min-w-7 font-medium hover:text-[#F15B29] focus-visible:outline focus-visible:outline-2 rounded-md"
                  >
                    {letter.tone}
                  </button>
                )}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

export function OptionalBiteGuide({ guide }: { guide: string }) {
  return (
    <details className="w-full max-w-md mx-auto mt-3 rounded-xl border border-[#D2AA79] bg-white/40 text-[#5A2E10]">
      <summary className="cursor-pointer py-3 px-4 font-medium text-sm text-left">
        Show phonetic pronunciation
      </summary>
      <div className="px-4 pb-3 text-center">
        <div className="text-lg font-semibold italic [overflow-wrap:anywhere]">/{guide}/</div>
        <p className="mt-1 text-xs">Spelling-based approximation. Listen to the recording for natural sounds and tones. (n) indicates a nasal vowel; gb and kp are single sounds.</p>
      </div>
    </details>
  );
}
