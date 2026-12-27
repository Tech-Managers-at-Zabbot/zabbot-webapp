/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
"use client";
import React from "react";
import { CustomSpinner } from "@/components/CustomSpinner";
import InAppButton from "@/components/InAppButton";
import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import axiosInstance from "@/services/axiosInstance";
import { useQueryClient } from "@tanstack/react-query";
import { refreshFlashcardAwardQueries } from "@/lib/points/refreshFlashcardAwardQueries";
import { FaArrowRightLong } from "react-icons/fa6";
import { RxCornerTopLeft } from "react-icons/rx";
import { RxCornerTopRight } from "react-icons/rx";
import { RxCornerBottomLeft } from "react-icons/rx";
import { RxCornerBottomRight } from "react-icons/rx";
import { PiSpeakerSimpleHighBold } from "react-icons/pi";
// import IconAttribution from "@/components/flashCards/IconContribution";
import { Modal } from "@/components/general/Modal";
import SubscriptionSection from "@/components/landingPage/SubscriptionSection";
import { useLoading } from "@/contexts/LoadingProvider";
import { useRouter } from "next/navigation";
import { useWindowSize } from "react-use";
import Confetti from "react-confetti";
import { useGetAllFlashcards } from "@/services/generalApi/flashcards/mutation";
import { Flashcard } from "@/types/interfaces";
import { FLASHCARD_STORAGE_KEY } from "@/constants/localstorageKeys";
import { useSubscriptionEntitlement } from "@/lib/subscription-gating/useSubscriptionEntitlement";
import { useUser } from "@/contexts/UserContext";


interface PreviewCardProps {
  yorubaWord: string;
  onClick: () => void;
}

const PreviewCard: React.FC<PreviewCardProps> = ({ yorubaWord, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer relative w-full max-w-[440px] px-4"
      style={{ fontFamily: "Lexend" }}
    >
      <div
        className="w-full min-h-[460px] py-10 relative sm:h-[520px] md:h-[590px] flex flex-col items-center justify-center gap-4"
        style={{
          borderRadius: "20px",
          border: "4px solid #FEE685",
          background: "#FFF6E3",
          boxShadow: "0 25px 57.6px 8px rgba(0,0,0,0.25)",
        }}
      >
        <div className="absolute left-0 top-0">
          <RxCornerTopLeft size={50} color={"#FFB900"} />
        </div>
        <div className="absolute right-0 top-0">
          <RxCornerTopRight size={50} color={"#FFB900"} />
        </div>
        <div className="absolute left-0 bottom-0">
          <RxCornerBottomLeft size={50} color={"#FFB900"} />
        </div>
        <div className="absolute right-0 bottom-0">
          <RxCornerBottomRight size={50} color={"#FFB900"} />
        </div>
        <InAppButton
          background="#006045"
          disabled={true}
          disabledColor="#006045"
        >
          YORUBA
        </InAppButton>
        <div className="text-3xl sm:text-4xl font-bold px-4 text-center [overflow-wrap:anywhere] w-full text-[#7B3306]">
          {yorubaWord}
        </div>
        <div className="opacity-70 font-[500] mt-4 sm:absolute sm:bottom-10 text-[#79716B] flex items-end">
          Tap to reveal
        </div>
      </div>
    </div>
  );
};

interface DetailsCardProps {
  englishWord: string;
  transcription: string;
  yorubaWord: string;
  tonal: string;
  image: string;
  isFlipped: boolean;
  onClick: () => void;
  onPlayAudio: (audioArray: string[]) => void;
  audio: string[];
  isAudioPlaying: boolean;
}

const DetailsCard: React.FC<DetailsCardProps> = ({
  englishWord,
  transcription,
  yorubaWord,
  tonal,
  image,
  isFlipped,
  onClick,
  onPlayAudio,
  audio,
  isAudioPlaying,
}) => {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer w-full max-w-[440px] px-4"
      style={{ fontFamily: "Lexend" }}
    >
      <div
        className="w-full min-h-[460px] sm:min-h-0 sm:h-[520px] md:h-[590px] flex items-stretch justify-center"
        style={{
          perspective: "1000px",
        }}
      >
        <div
          className="relative w-full grid grid-cols-1 sm:block sm:h-full transition-transform duration-500"
          style={{
            transformStyle: "preserve-3d",
            transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          {/* FRONT */}
          <div
            className="relative col-start-1 row-start-1 sm:absolute sm:inset-0 shadow-lg flex flex-col items-center justify-center gap-3 sm:gap-4 text-white p-4 py-10 sm:py-4 min-w-0 [overflow-wrap:anywhere]"
            style={{
              backfaceVisibility: "hidden",
              background: "#1B3718",
              border: "6px solid #E2FA5E",
              filter: "drop-shadow(0 25px 53.3px rgba(0,0,0,0.43))",
              borderRadius: "16px",
            }}
          >
            <div className="absolute left-0 top-0">
              <RxCornerTopLeft size={50} color={"#FFB900"} />
            </div>
            <div className="absolute right-0 top-0">
              <RxCornerTopRight size={50} color={"#FFB900"} />
            </div>
            <div className="absolute left-0 bottom-0">
              <RxCornerBottomLeft size={50} color={"#FFB900"} />
            </div>
            <div className="absolute right-0 bottom-0">
              <RxCornerBottomRight size={50} color={"#FFB900"} />
            </div>
            <InAppButton
              background="#FFC511"
              disabled={true}
              disabledColor="#FFC511"
            >
              <div className="text-[#1B2700] font-[600] text-[20px]">
                ENGLISH
              </div>
            </InAppButton>
            <div className="text-2xl sm:text-3xl font-bold text-center">
              {englishWord}
            </div>
            <div className="flex w-full bg-[#3B6D35] rounded-xl py-4 flex-col text-center">
              <div className="text-[#FEE685] font-[400] leading-[20px]">
                Pronunciation (yoruba)
              </div>
              <div className="text-sm italic font-[500] leading-[28px] text-[20px]">
                /{transcription}/
              </div>
            </div>
            <InAppButton
              background="#FFC511"
              onClick={(e: any) => {
                e.stopPropagation();
                onPlayAudio(audio);
              }}
              disabled={isAudioPlaying}
            >
              {isAudioPlaying ? (
                <div>
                  <CustomSpinner title="Playing..." />
                </div>
              ) : (
                <div className="flex text-[#004F3B] items-center gap-2 justify-center">
                  <div>play pronunciation</div>
                  <div>
                    <PiSpeakerSimpleHighBold size={20} />
                  </div>
                </div>
              )}
            </InAppButton>
            <div className="mt-2 sm:absolute sm:bottom-10 opacity-70 text-[#FEE685B2] font-[500] text-[16px]">
              Tap to flip back
            </div>
          </div>

          {/* BACK */}
          <div
            className="relative col-start-1 row-start-1 sm:absolute sm:inset-0 shadow-lg flex flex-col items-center justify-center gap-3 sm:gap-4 px-3 sm:px-4 py-10 sm:py-4 min-w-0 [overflow-wrap:anywhere]"
            style={{
              transform: "rotateY(180deg)",
              backfaceVisibility: "hidden",
              borderRadius: "16px",
              border: "6px solid #ffe585",
              background: "#fff6e3",
            }}
          >
            <div className="absolute left-0 top-0">
              <RxCornerTopLeft size={50} color={"#FFB900"} />
            </div>
            <div className="absolute right-0 top-0">
              <RxCornerTopRight size={50} color={"#FFB900"} />
            </div>
            <div className="absolute left-0 bottom-0">
              <RxCornerBottomLeft size={50} color={"#FFB900"} />
            </div>
            <div className="absolute right-0 bottom-0">
              <RxCornerBottomRight size={50} color={"#FFB900"} />
            </div>
            <img
              src={image}
              alt={yorubaWord}
              className="w-24 h-24 sm:w-60 sm:h-32 object-contain"
            />
            <InAppButton
              background="#006045"
              disabled={true}
              disabledColor="#006045"
            >
              <div className="text-[#FFFBEB]">YORUBA</div>
            </InAppButton>
            <div className="text-[clamp(1.75rem,8vw,3.125rem)] sm:text-[50px] text-[#7B3306] font-bold text-center leading-[1.3] w-full">
              {yorubaWord}
            </div>
            <div className="text-base sm:text-[20px] font-[600] leading-[1.5] sm:leading-[47px] text-[#E3A261] text-center">
              {tonal}
            </div>
            <div className="flex w-full bg-[#FFFFFF99] shadow-lg border-[#FEE68580] border-4 rounded-xl py-4 flex-col text-center">
              <div className="text-[#57534D] font-[400] leading-[20px]">
                Pronunciation
              </div>
              <div className="text-sm text-[#973C00] italic font-[500] leading-[28px] text-[20px]">
                /{transcription}/
              </div>
            </div>
            <InAppButton
              background="#FF6900"
              isShadowShow
              onClick={(e: any) => {
                e.stopPropagation();
                onPlayAudio(audio);
              }}
              disabled={isAudioPlaying}
            >
              {isAudioPlaying ? (
                <div>
                  <CustomSpinner title="Playing..." />
                </div>
              ) : (
                <div className="flex text-[#FFFFFF] items-center gap-2 justify-center">
                  <div className="rounded-full bg-[#FFFFFF33] p-3">
                    <PiSpeakerSimpleHighBold size={20} />
                  </div>
                  <div>Listen</div>
                </div>
              )}
            </InAppButton>
            <div className="text-sm text-[#E85A00] font-[500] opacity-70">
              Tap to see translation
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


const Flashcards = () => {
  const queryClient = useQueryClient();
  const [nextCardLoading, setNextCardLoading] = useState(false);
  const { userDetails } = useUser();
  const learnerId: string = userDetails?.id || "";
  const [restoredForLearner, setRestoredForLearner] = useState<string | null>(null);
  const pointsSession = useRef<string | null>(null);
  const startingPointsSession = useRef<Promise<string | null> | null>(null);
  const revealedPointsCards = useRef<Set<string>>(new Set());
  const bothSidesViewed = useRef<Set<string>>(new Set());
  const studyTickets = useRef<Map<string, Promise<string | null>>>(new Map());
  const pointsEnabled = process.env.NEXT_PUBLIC_ZABBOT_MY_POINTS_V1_ENABLED === "true";

  const getPointsSession = async (): Promise<string | null> => {
    if (pointsSession.current) return pointsSession.current;
    if (startingPointsSession.current) return startingPointsSession.current;
    startingPointsSession.current = axiosInstance.post("/lessons/flashcards/points-sessions")
      .then(response => {
        const id: unknown = response.data?.data?.sessionId;
        if (typeof id !== "string") throw new Error("Missing flashcard study session");
        pointsSession.current = id;
        return id;
      })
      .catch(error => {
        console.error("Flashcard study credit unavailable", error);
        return null;
      })
      .finally(() => { startingPointsSession.current = null; });
    return startingPointsSession.current;
  };

  const prepareCardStudy = (flashcardId: string | undefined): Promise<string | null> => {
    if (!pointsEnabled || !flashcardId) return Promise.resolve(null);
    const existing = studyTickets.current.get(flashcardId);
    if (existing) return existing;
    const ticketPromise = getPointsSession().then(async sessionId => {
      if (!sessionId) return null;
      const response = await axiosInstance.post(
        `/lessons/flashcards/points-sessions/${sessionId}/study-start`,
        { flashcardId },
      );
      return typeof response.data?.data?.ticket === "string"
        ? response.data.data.ticket : null;
    }).catch(error => {
      console.error("Unable to start a verified flashcard study", error);
      studyTickets.current.delete(flashcardId);
      return null;
    });
    studyTickets.current.set(flashcardId, ticketPromise);
    return ticketPromise;
  };

  const recordStudiedCard = async (flashcardId: string | undefined) => {
    if (!pointsEnabled || !flashcardId || revealedPointsCards.current.has(flashcardId)) return;
    const [sessionId, studyTicket] = await Promise.all([
      getPointsSession(), prepareCardStudy(flashcardId),
    ]);
    if (!sessionId || !studyTicket) return;
    // Even a very quick legitimate learner may press Next before the
    // backend's minimum study interval. Defer only the award call.
    const issuedAt = Number(studyTicket.split(".")[0]);
    if (Number.isFinite(issuedAt)) {
      const wait = 600 - (Date.now() - issuedAt);
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
    }
    try {
      // A fast but legitimate card transition may arrive inside the backend's
      // brief anti-spam interval; retry that event rather than silently losing
      // an otherwise completed card.
      for (let attempt = 0; attempt < 3; attempt++) {
        const result = await axiosInstance.post(
          `/lessons/flashcards/points-sessions/${sessionId}/reveal`,
          { flashcardId, studyTicket },
        );
        if (result.data?.data?.accepted) {
          revealedPointsCards.current.add(flashcardId);
          void refreshFlashcardAwardQueries(queryClient, result.data.data).catch(error =>
            console.error("Unable to refresh flashcard points", error));
          return;
        }
        const retryAfterMs = Number(result.data?.data?.retryAfterMs || 0);
        if (retryAfterMs <= 0) return;
        await new Promise(resolve => setTimeout(resolve, Math.max(250, retryAfterMs + 100)));
      }
    } catch (error) {
      // A failed score event should not interrupt normal study.
      console.error("Unable to verify flashcard study for points", error);
    }
  };
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stage, setStage] = useState<"preview" | "details">("preview");
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentAudioIndex, setCurrentAudioIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [isPlansModalOpen, setIsPlansModalOpen] = useState(false);
  const { setLoading } = useLoading();
  const [showConfetti, setShowConfetti] = useState(false);

  const { width = 0, height = 0 } = useWindowSize();

  const router = useRouter();

  const { data: flashcardsResponse, isLoading: flashcardsLoading, isError: flashcardsError } =
    useGetAllFlashcards();
  const { state: entitlementState } = useSubscriptionEntitlement();

  const flashcardsData: Flashcard[] = Array.isArray(flashcardsResponse?.data)
    ? flashcardsResponse.data
    : [];
  // The backend, not this UI, filters the records that a free user may retrieve.
  const previewEnabled = process.env.NEXT_PUBLIC_ZABBOT_FLASHCARDS_FREE_PREVIEW_ENABLED === "true";
  const isFreePreview = previewEnabled && entitlementState === "denied" && flashcardsData.length === 3;

  const playAudio = (audioArray: string[]) => {
    if (!audioArray || audioArray.length === 0) return;

    setIsPlaying(true);

    let newIndex;
    if (audioArray.length === 1) {
      newIndex = 0;
    } else {
      do {
        newIndex = Math.floor(Math.random() * audioArray.length);
      } while (newIndex === currentAudioIndex && audioArray.length > 1);
    }

    setCurrentAudioIndex(newIndex);

    const audio = new Audio(audioArray[newIndex]);

    audio.onended = () => {
      setIsPlaying(false);
    };

    audio.onerror = () => {
      setIsPlaying(false);
    };

    audio.play().catch((err) => {
      console.error("Audio playback failed:", err);
      setIsPlaying(false);
    });
  };

  useEffect(() => {
    setCurrentAudioIndex(0);
  }, [currentIndex]);

  // Progress is strictly per authenticated learner. Never restore the legacy
  // shared browser key, which could contain a different learner's last card.
  // Wait until the learner and permitted deck are loaded before restoring.
  useEffect(() => {
    if (!learnerId || flashcardsLoading || flashcardsData.length === 0) return;
    const key = `${FLASHCARD_STORAGE_KEY}:${learnerId}`;
    let index = 0;
    let restoredStage: "preview" | "details" = "preview";
    let flipped = false;
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          const state = parsed as { currentIndex?: unknown; stage?: unknown; isFlipped?: unknown };
          if (Number.isInteger(state.currentIndex) &&
              Number(state.currentIndex) >= 0 &&
              Number(state.currentIndex) < flashcardsData.length) {
            index = Number(state.currentIndex);
            restoredStage = state.stage === "details" ? "details" : "preview";
            flipped = restoredStage === "details" && state.isFlipped === true;
          }
        }
      }
    } catch {
      // Malformed browser storage must not prevent a learner from studying.
    }
    setCurrentIndex(index);
    setStage(restoredStage);
    setIsFlipped(flipped);
    setRestoredForLearner(learnerId);
  }, [learnerId, flashcardsLoading, flashcardsData.length]);

  useEffect(() => {
    if (
      !flashcardsLoading &&
      flashcardsData.length > 0 &&
      currentIndex >= flashcardsData.length
    ) {
      setCurrentIndex(0);
      setStage("preview");
      setIsFlipped(false);
    }
  }, [flashcardsLoading, flashcardsData.length, currentIndex]);

  useEffect(() => {
    // Do not overwrite a previous saved position with the initial card while
    // the learner's identity or deck is still loading.
    if (!learnerId || restoredForLearner !== learnerId ||
        flashcardsLoading || flashcardsData.length === 0) return;
    localStorage.setItem(
      `${FLASHCARD_STORAGE_KEY}:${learnerId}`,
      JSON.stringify({ currentIndex, stage, isFlipped })
    );
  }, [learnerId, restoredForLearner, flashcardsLoading, flashcardsData.length, currentIndex, stage, isFlipped]);


  const card = flashcardsData[currentIndex];

  const handleCardTap = () => {
    if (stage === "preview") {
      void prepareCardStudy(card?.id);
      setStage("details");
    } else {
      // A card counts as studied after both faces have been seen.
      if (card?.id) bothSidesViewed.current.add(card.id);
      setIsFlipped((prev) => !prev);
    }
  };

  const handleNextCard = () => {
    // A studied card has been viewed on both sides, then advanced via Next.
    // Merely opening the detail face or skipping without flipping earns nothing.
    if (stage === "details" && card?.id && bothSidesViewed.current.has(card.id)) {
      void recordStudiedCard(card.id);
    }
    if (currentIndex + 1 === flashcardsData.length) {
      // A completed deck starts at card one on the next visit, not Finish.
      // Keep the final card visible behind the congratulations modal.
      if (learnerId) localStorage.removeItem(`${FLASHCARD_STORAGE_KEY}:${learnerId}`);
      setShowConfetti(true);
      return setIsFinishModalOpen(true);
    }
    setNextCardLoading(true);
    setTimeout(() => {
      setCurrentIndex((prev) =>
        prev + 1 < flashcardsData.length ? prev + 1 : prev
      );
      setStage("preview");
      setIsFlipped(false);
      setNextCardLoading(false);
    }, 600);
  };

  const handleRestart = () => {
    // A restarted deck must be a new study session, with no inherited
    // both-sides-viewed proofs from the previous pass.
    pointsSession.current = null;
    startingPointsSession.current = null;
    studyTickets.current.clear();
    bothSidesViewed.current.clear();
    revealedPointsCards.current.clear();
    if (learnerId) localStorage.removeItem(`${FLASHCARD_STORAGE_KEY}:${learnerId}`);
    setNextCardLoading(true);
    setTimeout(() => {
      setCurrentIndex(0);
      setStage("preview");
      setIsFlipped(false);
      setNextCardLoading(false);
      setIsFinishModalOpen(false);
      setShowConfetti(false)
    }, 600);
  };

  const handleSeePlans = () => {
    // Open the same in-app subscription overlay used in User Settings.
    // /#pricing navigates to the landing-page section; it does not open a modal.
    setIsFinishModalOpen(false);
    setShowConfetti(false);
    setIsPlansModalOpen(true);
  };

  const handleGoToDashboard = () => {
    setLoading(true);
    setIsFinishModalOpen(false);
    setShowConfetti(false)
    router.push("/user-dashboard");
  };

  if (flashcardsLoading) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen">
        <CustomSpinner title="loading flashcards..." spinnerColor="#223F1F" />
      </main>
    );
  }

  if (flashcardsError) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen px-4 text-center gap-4">
        <p role="alert">Flashcards are unavailable right now. Please try again later.</p>
        <InAppButton background="#223F1F" onClick={handleGoToDashboard}>Back to Dashboard</InAppButton>
      </main>
    );
  }

  if (!card) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen px-4 text-center">
        <div style={{ fontFamily: "Lexend" }}>No flashcards available yet.</div>
      </main>
    );
  }

  return (
    <div>
      <Head>
        <title>Zabbot - Flashcards Page</title>
        <meta name="description" content="Flash Cards on Zabbot" />
      </Head>

      <main
        className="flex flex-col items-center justify-center gap-10 sm:gap-10 min-h-screen px-4"
        style={{ fontFamily: "Lexend" }}
      >
        {isFreePreview && (
          <p className="text-sm font-semibold text-[#223F1F] bg-[#FFF6E3] px-4 py-2 rounded-lg" role="status">
            Free preview · Card {currentIndex + 1} of 3
          </p>
        )}
        {showConfetti && (
          <Confetti
            width={width}
            height={height}
            recycle={false}
            numberOfPieces={1000}
            gravity={0.4}
            tweenDuration={10000}
            run={showConfetti}
            style={{
              zIndex: 9999,
            }}
          />
        )}
        <section className="flex justify-center w-full z-[111]">
          <div className="relative w-full max-w-[440px]">
            {/* Preview Card with fade/scale transition */}
            <div
              className={`transition-all duration-500 ${stage === "preview"
                ? "opacity-100 scale-100"
                : "opacity-0 scale-95 pointer-events-none absolute inset-0"
                }`}
            >
              <PreviewCard
                yorubaWord={card.yorubaWord}
                onClick={handleCardTap}
              />
            </div>

            {/* Details Card with fade/scale transition */}
            <div
              className={`transition-all duration-500 ${stage === "details"
                ? "opacity-100 scale-100"
                : "opacity-0 scale-95 pointer-events-none absolute inset-0"
                }`}
            >
              <DetailsCard
                englishWord={card.englishWord}
                transcription={card.transcription}
                yorubaWord={card.yorubaWord}
                tonal={card.tonal}
                image={card.image}
                isFlipped={isFlipped}
                onClick={handleCardTap}
                audio={card.audio}
                onPlayAudio={playAudio}
                isAudioPlaying={isPlaying}
              />
            </div>
          </div>
        </section>

        {/* <IconAttribution
          iconName={card.iconAttribution.name}
          iconUrl={card.iconAttribution.url}
        /> */}

        {/* NEXT BUTTON */}
        <section className="mb-10">
          <InAppButton background="#223F1F" onClick={handleNextCard} disabled={nextCardLoading}>
            {nextCardLoading ? (
              <CustomSpinner title="loading..." />
            ) : currentIndex + 1 < flashcardsData.length ? (
              <div className="flex justify-center gap-3 items-center">
                <span>Next Card</span>
                <FaArrowRightLong size={20} />
              </div>
            ) : (
              <div>Finish</div>
            )}
          </InAppButton>
        </section>
      </main>
      <div className="z-[9999]">
        <Modal
          isOpen={isFinishModalOpen}
          onClose={() => setIsFinishModalOpen(false)}
          showCloseButton={false}
        >
          <div className="flex flex-col items-center text-center gap-6 px-6 py-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1B3718]">
              {isFreePreview ? "🎉 Your free preview is complete!" : "🎉 Congratulations!"}
            </h2>

            <p className="text-[#57534D] text-[16px] leading-relaxed">
              {isFreePreview
                ? "You’ve explored three Yorùbá Flashcards. Start your seven-day free trial to unlock the full collection and continue learning!"
                : "You’ve completed all the flashcards in this set — amazing work! You’re building real confidence in Yoruba, one word at a time."}
            </p>

            <p className="text-[#7B3306] font-[500]">
              What would you like to do next?
            </p>

            <div className="flex flex-col gap-4 w-full sm:flex-row sm:flex-wrap sm:justify-center">
              <InAppButton background="#006045" onClick={handleRestart}>
                {isFreePreview ? "Review 3 Free Cards" : "Restart Flashcards"}
              </InAppButton>

              {isFreePreview && (
                <InAppButton background="#FF6900" onClick={handleSeePlans}>
                  View Plans & Start Free Trial
                </InAppButton>
              )}

              <InAppButton background={isFreePreview ? "#223F1F" : "#FF6900"} onClick={handleGoToDashboard}>
                Go to Dashboard
              </InAppButton>
            </div>
          </div>
        </Modal>
        <Modal
          isOpen={isPlansModalOpen}
          onClose={() => setIsPlansModalOpen(false)}
          size="full"
          containerClassName="w-full"
        >
          <div className="w-full p-4 sm:p-6" style={{ fontFamily: "Lexend" }}>
            <SubscriptionSection
              onCloseModal={() => setIsPlansModalOpen(false)}
              showTitle={false}
            />
          </div>
        </Modal>
      </div>
    </div>
  );
};

export default Flashcards;
