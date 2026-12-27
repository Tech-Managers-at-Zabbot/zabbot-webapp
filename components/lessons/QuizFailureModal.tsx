/* eslint-disable @next/next/no-img-element */
import React from "react";
import InAppButton from "../InAppButton";

interface QuizFailureModalProps {
  onClose: () => void;
  isAttemptExhausted: boolean;
  onNext: () => void;
}

const QuizFailureModal: React.FC<QuizFailureModalProps> = ({
  onClose,
  isAttemptExhausted,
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
        aria-labelledby="quiz-failure-message"
        className="relative z-10 flex w-full min-w-0 max-w-2xl max-h-full flex-col items-center gap-4 overflow-y-auto overscroll-contain py-2 text-center"
      >
        <img
          src="/userDashboard/sad-grandma-owl.png"
          alt="Failure"
          className="w-auto h-auto max-w-[75%] max-h-[30vh] supports-[height:100dvh]:max-h-[30dvh] object-contain shrink-0"
        />
        <div className="bg-[#FBEAE9] flex w-full min-w-0 shrink-0 gap-3 items-center justify-center px-4 py-4 sm:py-8 border-t-8 border-[#D42620]">
          <img
            src="/lessons/quiz-wrong-icon.png"
            alt="Incorrect"
            className="w-8 h-8 sm:w-10 sm:h-10 shrink-0"
          />
          <h4 id="quiz-failure-message" className="min-w-0 text-base sm:text-xl font-semibold leading-[145%] text-[#D42620] [overflow-wrap:anywhere]">
            {isAttemptExhausted
              ? "You have exhausted your attempts for this question. Try the next one"
              : "Try Again!"}
          </h4>
        </div>
        <div className="w-full min-w-0 max-w-[230px] shrink-0">
          <InAppButton
            width="100%"
            onClick={isAttemptExhausted ? onNext : onClose}
            background={"#008000"}
          >
            {isAttemptExhausted ? "Next" : "Try Again!"}
          </InAppButton>
        </div>
      </div>
    </div>
  );
};

export default QuizFailureModal;
