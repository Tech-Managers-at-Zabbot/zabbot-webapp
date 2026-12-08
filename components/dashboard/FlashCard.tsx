import React, { useEffect, useState } from "react";
import InAppButton from "../InAppButton";
import { useRouter } from "next/navigation"
import { useLoading } from "@/contexts/LoadingProvider";
import { CustomSpinner } from "@/components/CustomSpinner";
import { useGetAllFlashcards } from "@/services/generalApi/flashcards/mutation";
import { Flashcard } from "@/types/interfaces";
import { FLASHCARD_STORAGE_KEY } from "@/constants/localstorageKeys";
import { usePageLanguage } from "@/contexts/LanguageContext";
import { useUser } from "@/contexts/UserContext";

const FlashCard = () => {
  const router = useRouter()
  const { setLoading } = useLoading();
  const [flashCardIndex, setCurrentFlashCardIndex] = useState(0);
  const { userDetails } = useUser();
  const learnerId: string = userDetails?.id || "";

  const { getPageText } = usePageLanguage("userDashboard");
  const { data: flashcardsResponse, isLoading: flashcardsLoading } =
    useGetAllFlashcards();

  const flashcardsData: Flashcard[] = Array.isArray(flashcardsResponse?.data)
    ? flashcardsResponse.data
    : [];

  const handleRedirect = () => {
    setLoading(true)
    return router.push("/flashcards")
  }

  // Mirror the Flashcards pack's per-learner resume position. The old
  // browser-wide storage key must never leak a different learner's card.
  useEffect(() => {
    setCurrentFlashCardIndex(0);
    if (!learnerId || flashcardsLoading || flashcardsData.length === 0) return;
    try {
      const saved = localStorage.getItem(`${FLASHCARD_STORAGE_KEY}:${learnerId}`);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object") return;
      const index = (parsed as { currentIndex?: unknown }).currentIndex;
      if (Number.isInteger(index) && Number(index) >= 0 &&
          Number(index) < flashcardsData.length) {
        setCurrentFlashCardIndex(Number(index));
      }
    } catch {
      // Invalid or stale saved progress should show the first card.
    }
  }, [learnerId, flashcardsLoading, flashcardsData.length]);

  const card = flashcardsData[flashCardIndex] || flashcardsData[0];

  return (
    <div
      className="bg-[#FFEF7E] rounded-lg shadow-lg flex flex-col gap-6 p-6 text-center"
      style={{ fontFamily: "Lexend" }}
    >
      <div className="text-[#162B6E] text-[23px] font-[600]">{getPageText("flash_cards")}</div>
      <div className="text-[#000000CC] font-[700] text-[36px]">
        {flashcardsLoading ? (
          <CustomSpinner title="" isShowTitle={false} spinnerColor="#162B6E" />
        ) : (
          card?.yorubaWord || "-"
        )}
      </div>
      <div className="text-[#666666] font-[400]">
        {getPageText("mastering_alphabet_sounds")}
      </div>
      <div>
        <InAppButton background="#266950"
          onClick={handleRedirect}
        >
          <div className="text-white text-[15.612px] fonnt-[700] leading-[100%]">
            {getPageText("go_to_flashcard")}
          </div>
        </InAppButton>
      </div>
    </div>
  );
};
export default FlashCard;
