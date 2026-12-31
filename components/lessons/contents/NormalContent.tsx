"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useEffect, useState } from "react";
import MediaComponents, { MediaAudioOverlay } from "../MediaRendererComponent";
import Image from "next/image";
import ToneModal from "./TonalModal";
import InAppButton from "@/components/InAppButton";
import { FaArrowRight } from "react-icons/fa6";
import InLessonRecordWithPara from "./InLessonRecordWithPara";
import InLessonChatWithOreModal from "./InLessonChatWIthOre";
import UnderstandWords from "../UnderstandWords";
import { coordinateBiteBreakdownPlayback } from "@/lib/lessons/foundationVocabulary";
import { AlignedBiteTones, OptionalBiteGuide } from "./BitePronunciation";
import { getBitePronunciation } from "@/lib/lessons/yorubaPronunciation";

const NormalComponentComponent = ({
  content,
  lessonImg,
}: {
  content: Record<string, any>;
  lessonImg: string;
}) => {
  const cleanContent = content.customText?.replace(/<[^>]*>/g, "") || "";
  const [contentData, setContentData] = useState([])
  const [showPronunciationModal, setShowPronunciationModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);

  useEffect(() => {
    if (cleanContent?.length) {
      setContentData(cleanContent.split("–"))
    }
  }, [cleanContent])

  const [selectedTone, setSelectedTone] = useState<string | null>(null);

  const files = Array.isArray(content?.files) ? content.files : [];
  const hasContentImage = files.some((file: any) => file.contentType === "image");
  const hasContentVideo = files.some((file: any) => file.contentType === "video");
  const audioFiles = files.filter((file: any) => file.contentType === "audio");
  const otherFiles = files.filter((file: any) => file.contentType !== "audio");

  function splitTones(text: string): string[] {
    return text.trim().split(/\s+/);
  }

  const pronunciation = getBitePronunciation(contentData[1], content?.translation);

  const TONE_INFO: Record<
    string,
    { title: string; description: string; audioFile: string }
  > = {
    Re: {
      title: "RE",
      description: "Represents a mid-level pitch in Yoruba pronunciation.",
      audioFile: "",
    },
    Mi: {
      title: "MI",
      description: "Represents a high pitch in Yoruba pronunciation.",
      audioFile: "",
    },
    Do: {
      title: "DO",
      description: "Represents a low pitch in Yoruba pronunciation.",
      audioFile: "",
    },
  };

  return (
    <div className="w-full min-w-0 flex flex-col justify-center items-center mb-2 px-1 sm:px-4"
      style={{ fontFamily: "Lexend" }}
      onPlayCapture={event=>{
        if(event.target instanceof HTMLMediaElement)coordinateBiteBreakdownPlayback(event.target,event.currentTarget.querySelectorAll<HTMLMediaElement>("audio,video"));
      }}
    >
      <div className="w-full min-w-0 max-w-full sm:max-w-[500px] md:max-w-[700px] lg:max-w-[600px] flex flex-col justify-center items-center">
        {/* Keep the real image in normal flow and anchor only audio to it. */}
        {hasContentImage ? (
          <div className="w-full">
            <MediaComponents key={content.id} files={files} overlayAudioOnImage />
          </div>
        ) : lessonImg && hasContentVideo ? (
          <div className="w-full">
            <MediaComponents key={content.id} files={[...files, { id: `${content.id}-cover`, contentId: content.id, contentType: "image", filePath: lessonImg, description: "Lesson image" }]} overlayAudioOnImage />
          </div>
        ) : lessonImg ? (
          <div className="w-full mb-6 sm:mb-8">
            <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] lg:aspect-[10/4] mx-auto">
              <Image
                src={lessonImg}
                alt="Lesson Image"
                fill
                priority
                className="object-fill rounded-[20px] sm:rounded-[30px]"
                sizes="(max-width: 640px) 90vw, (max-width: 768px) 500px, (max-width: 1024px) 400px, 400px"
              />
              {audioFiles.length > 0 && (
                <MediaAudioOverlay>
                  <MediaComponents key={content.id} files={audioFiles} />
                </MediaAudioOverlay>
              )}
            </div>
            {otherFiles.length > 0 && (
              <div className="w-full mt-8">
                <MediaComponents key={content.id} files={otherFiles} />
              </div>
            )}
          </div>
        ) : files.length > 0 ? (
          <div className="w-full flex justify-center mb-6">
            <MediaComponents key={content.id} files={files} />
          </div>
        ) : null}

        {/* Main Content */}
        <div className="w-full flex flex-col text-center text-base sm:text-xl md:text-2xl font-medium">
          <div className="text-[#975945] text-[18px] font-normal uppercase">
            {contentData[0]}
          </div>

          {pronunciation ? (
            <AlignedBiteTones phrase={contentData[1]} pronunciation={pronunciation} onTone={setSelectedTone} />
          ) : (
            <div className="text-[#F15B29] text-[clamp(2rem,8vw,3.75rem)] md:text-[60px] leading-[1.3] font-[700] [overflow-wrap:anywhere]">
              {contentData[1]}
            </div>
          )}
        </div>

        {/* Translation */}
        {content?.translation && (
          <div className="w-full flex flex-col justify-center text-center items-center">
            {!pronunciation && (
            <div className="flex max-w-full flex-wrap justify-center gap-1 sm:gap-2 rounded-lg px-0 sm:px-4">
              {splitTones(content.translation).map((tone, index) => (
                <button
                  key={`${tone}-${index}`}
                  className="text-[#E3A261] text-sm sm:text-base font-medium 
                     min-h-11 px-2 py-1 rounded-md
                     hover:cursor-pointer transition hover:text-[#F15B29]"
                  onClick={() => setSelectedTone(tone)}
                >
                  {tone}
                </button>
              ))}
            </div>
            )}
            {pronunciation?.guide && <OptionalBiteGuide key={content.id} guide={pronunciation.guide} />}
          </div>
        )}
        {content.contentType==="normal" && !content.isGrammarRule && typeof content.lessonId==="string" && typeof content.id==="string" &&
          <UnderstandWords key={content.lessonId+":"+content.id} lessonId={content.lessonId} contentId={content.id} />}
        {content?.translation && (
          <div className="w-full flex flex-col items-center">
            <div className="flex flex-col sm:flex-row gap-4 mb-2 mt-6 w-full items-center justify-center">
              <div className="w-full max-w-[230px]">
                <InAppButton
                  width="100%"
                  background="#EB5017"
                  onClick={() => setShowChatModal(true)}
                >
                  <div className="flex items-center justify-center gap-2">
                    <div><FaArrowRight /></div>
                    <div>Chat with Ọ̀rẹ́</div>
                  </div>
                </InAppButton>
              </div>
              <div className="w-full max-w-[230px]">
                <InAppButton
                  width="100%"
                  background="#EB5017"
                  onClick={() => setShowPronunciationModal(true)}
                >
                  <div className="flex items-center justify-center gap-2">
                    <div><FaArrowRight /></div>
                    <div>
                      Record with Pàrà
                    </div>
                  </div>
                </InAppButton>
              </div>
            </div>
          </div>
        )}
      </div>
      {selectedTone && (
        <ToneModal
          tone={""}
          title={TONE_INFO[selectedTone]?.title || selectedTone}
          description={
            TONE_INFO[selectedTone]?.description || "No description available."
          }
          onClose={() => setSelectedTone(null)}
        />
      )}

      {showPronunciationModal && (
        <InLessonRecordWithPara
          isOpen={showPronunciationModal}
          onClose={() => setShowPronunciationModal(false)}
          word={contentData[1]}
          files={content.files}
        // pronunciationId={"12345"} 
        />
      )}

      {showChatModal && (
        <InLessonChatWithOreModal
          isOpen={showChatModal}
          onClose={() => setShowChatModal(false)}
          contentId={content.id}
          word={contentData[1]}
        // files={content.files}
        // pronunciationId={"12345"} 
        />
      )}
    </div>
  );
};

export default NormalComponentComponent;

