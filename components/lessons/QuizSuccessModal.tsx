/* eslint-disable @next/next/no-img-element */
import React from "react";
import InAppButton from "../InAppButton";

interface QuizSuccessModalProps {
  onClose: () => void;
  onNext: () => void;
}

const QuizSuccessModal: React.FC<QuizSuccessModalProps> = ({
  onClose,
  onNext,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-success-message"
        className="relative z-10 flex w-full min-w-0 max-w-2xl max-h-full flex-col items-center gap-4 overflow-y-auto overscroll-contain py-2 text-center"
      >
        <img
          src="/userDashboard/footer-grandma-owl.png"
          alt="Success"
          className="w-auto h-auto max-w-[75%] max-h-[30vh] supports-[height:100dvh]:max-h-[30dvh] object-contain shrink-0"
        />
        <div className="bg-[#E7F6EC] flex w-full min-w-0 shrink-0 gap-3 items-center justify-center px-4 py-4 border-t-8 border-[#04802E]">
          <img
            src="/lessons/quiz-correct-icon.png"
            alt="Success"
            className="w-8 h-8 sm:w-10 sm:h-10 shrink-0"
          />
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h4 id="quiz-success-message" className="text-xl sm:text-2xl font-semibold leading-[145%] text-[#04802E] mb-2">
              Correct!
            </h4>
            <div className="text-base sm:text-xl text-[#475367]">Great Job</div>
          </div>
        </div>
        <div className="w-full min-w-0 max-w-[230px] shrink-0">
          <InAppButton width="100%" onClick={onNext} background={"#008000"}>
            {"Next"}
          </InAppButton>
        </div>
      </div>
    </div>
  );
};

export default QuizSuccessModal;
