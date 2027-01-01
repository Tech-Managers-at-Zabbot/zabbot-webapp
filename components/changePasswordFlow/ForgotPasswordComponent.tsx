/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useState, useEffect, useRef } from "react";
import { z } from "zod";
import InAppButton from "../InAppButton";
import NormalInputField from "../NormalInputField";
import { IoChevronBackSharp } from "react-icons/io5";
import { IoCloseOutline } from "react-icons/io5";
import { useAlert } from "next-alert";
import { appColors } from "@/constants/colors";
import { useRouter } from "next/navigation";
import { CustomSpinner } from "../CustomSpinner";
import { useRequestPasswordLink } from "@/services/generalApi/authentication/mutation";
import { usePageLanguage } from "@/contexts/LanguageContext";
import SignupTurnstile, { useTurnstileGate, TurnstileProgress } from "../authPage/SignupTurnstile";
import { PASSWORD_RESET_CONFIRMATION, passwordResetRequestErrorMessage, isLegacyIneligibleRecovery } from "@/lib/passwordRecovery";



const ForgotPassword: React.FC = () => {
  const { getPageText, isPageLoading:isLanguageLoading } = usePageLanguage('passwordReset');

  const emailSchema = z.object({
    email: z
      .string()
      .min(1, "Email is required")
      .email(getPageText("email_spec")),
  });
  
  const turnstileEnabled = process.env.NEXT_PUBLIC_PASSWORD_RESET_TURNSTILE_ENABLED === "true";
  const gate = useTurnstileGate(turnstileEnabled, isLanguageLoading);
  const [challengeVersion, setChallengeVersion] = useState(0);
  const submitting = useRef(false);
  const resetChallenge = () => {
    if (turnstileEnabled) {
      gate.invalidate();
      setChallengeVersion(v => v + 1);
    }
  };

  // The language-loading screen unmounts the widget; its old challenge must
  // not enable submission when the form is rendered again.
  useEffect(() => {
    if (isLanguageLoading) resetChallenge();
  }, [isLanguageLoading, turnstileEnabled]);

  const [email, setEmail] = useState("");
  const [buttonDisabled, setButtonDisabled] = useState(true);
  const [emailError, setEmailError] = useState("");
  const { addAlert } = useAlert();
  const router = useRouter();
  const { mutate: requestPaswordLink, isPending: isRequestingPasswordLink, reset: resetRequest } =
    useRequestPasswordLink();

  useEffect(() => {
    const validateEmail = () => {
      try {
        emailSchema.parse({ email });
        setEmailError("");
        setButtonDisabled(false);
      } catch (error) {
        if (error instanceof z.ZodError) {
          setEmailError(error.errors[0].message);
        }
        setButtonDisabled(true);
      }
    };

    if (email.trim()) {
      validateEmail();
    } else {
      setEmailError("");
      setButtonDisabled(true);
    }
  }, [email]);

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
  };

  const showNeutralConfirmation = () => {
    addAlert("Success", PASSWORD_RESET_CONFIRMATION, "success");
    router.push("/login");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current || isRequestingPasswordLink || buttonDisabled) return;
    gate.request(turnstileEnabled, submitRecovery);
  };
  const submitRecovery = (turnstileToken: string) => {
    if (submitting.current || (turnstileEnabled && !turnstileToken)) return;

    try {
      emailSchema.parse({ email });
    } catch (error) {
      if (error instanceof z.ZodError) {
        addAlert("Error", error.errors[0].message, "error");
      }
      return;
    }

    submitting.current = true;
    setEmailError("");
    const payload = {
      email: email.toLowerCase().trim(),
      ...(turnstileEnabled ? { turnstileToken } : {}),
    };
    // A challenge is single-use. Keep the form disabled while it is in flight.
    if (turnstileEnabled) gate.invalidate();

    const handleFailure = (error: unknown) => {
      submitting.current = false;
      resetChallenge();
      resetRequest();
      if (isLegacyIneligibleRecovery(error)) {
        submitting.current = true;
        showNeutralConfirmation();
        return;
      }
      addAlert("Error", passwordResetRequestErrorMessage(error), "error");
    };

    try {
      requestPaswordLink(payload, {
        onSuccess: () => {
          resetRequest();
          showNeutralConfirmation();
        },
        onError: handleFailure,
      });
    } catch (error) {
      handleFailure(error);
    }
  };

    if (isLanguageLoading) {
    return <CustomSpinner spinnerColor="#012657" />
  }

  return (
    <div className="w-full max-w-[615px] border border-[#D0D0D0] bg-white rounded-2xl py-6 md:py-[60px] flex flex-col gap-4 md:gap-[24px] mx-auto px-4 sm:px-6 md:px-[60px]">
      <div className="flex items-center justify-between">
        <div className="hover:cursor-pointer" onClick={() => router.back()}>
          <IoChevronBackSharp size={24} color="#1C2024" />
        </div>
        <h1 className="text-xl sm:text-2xl text-[#1C2024] font-bold">
          {/* Forgot Password */}
          {getPageText("forgot_password")}
        </h1>
        <div
          className="hover:cursor-pointer"
          onClick={() => router.push("/login")}
        >
          <IoCloseOutline size={24} color="#1C2024" />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        onChangeCapture={gate.cancel}
        className="space-y-6 sm:space-y-10 mt-6 sm:mt-10"
      >
        <div className="flex flex-col gap-2 sm:gap-[8px]">
          {/* <label
            htmlFor="email"
            className="block text-sm sm:text-[15px] leading-[20px] font-medium text-[#60646C] mb-1 sm:mb-2"
          > */}
            {/* Email address */}
            {/* {getPageText("type_email")} */}
          {/* </label> */}
          <div className="relative">
            <NormalInputField
              id="email"
              value={email}
              onChange={handleEmailChange}
              placeholder={getPageText("type_email")}
              type="email"
              border="0"
            />
          </div>
          {emailError && (
            <p className="text-red-500 text-xs sm:text-sm mt-1">{getPageText("email_spec")}</p>
          )}
        </div>

        {turnstileEnabled && (
          <SignupTurnstile
            key={challengeVersion}
            action="password-reset"
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""}
            onToken={gate.onToken}
          />
        )}

        <div className="mt-4 sm:mt-6">
          <InAppButton
            disabledColor="#80BBFF"
            width="100%"
            type="submit"
            disabled={buttonDisabled || isRequestingPasswordLink || gate.waiting}
            background={appColors.darkRoyalBlueForBtn}
          >
            {gate.waiting ? "Verifying security…" : isRequestingPasswordLink ? <CustomSpinner /> : <div>
              {/* Continue */}
              {getPageText("continue")}
              </div>
              }
          </InAppButton>
          <TurnstileProgress waiting={gate.waiting} timedOut={gate.timedOut} />
        </div>
      </form>
    </div>
  );
};

export default ForgotPassword;
