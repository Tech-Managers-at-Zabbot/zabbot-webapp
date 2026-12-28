/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";
import React, { useEffect, useState } from "react";
import Head from "next/head";
import Image from "next/image";
import SettingsBreadcrumb from "@/components/dashboard/SettingsBreadcrumb";
import { useTheme } from "@/contexts/ThemeProvider";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTileCopy } from "@/lib/dashboard/tileCopy";
import AllSteps from "@/components/dashboard/Lessons/AllSteps";

const Steps = () => {
  const [greeting, setGreeting] = useState("Kàbọ̀");

  const [backgroundColor, setBackgroundColor] = useState("#dff9fb");

  const [cloudsUrl, setCloudsUrl] = useState("/userDashboard/light-clouds.svg");

  const { theme } = useTheme();
  const { currentLanguage } = useLanguage();
  const copy = getTileCopy(currentLanguage);

  const [logoUrl, setLogoUrl] = useState("/general/zabbot-logo-blue.svg");

  useEffect(() => {
    const currentTime = new Date();
    const hours = currentTime.getHours();

    if (hours >= 6 && hours < 12) {
      // Morning: 6 AM to 12 PM
      setGreeting("Káàrọ̀");
    } else if (hours >= 12 && hours < 18) {
      // Afternoon: 12 PM to 6 PM
      setGreeting("Káàsán");
    } else {
      // Night: 6 PM to 6 AM
      setGreeting("Káalẹ́");
    }
  }, []);

  useEffect(() => {
    setBackgroundColor(theme === "dark" ? "#012657" : "#dff9fb");
    setCloudsUrl(
      theme === "dark"
        ? "/userDashboard/dark-clouds.svg"
        : "/userDashboard/light-clouds.svg"
    );
    setLogoUrl(
      theme === "dark"
        ? "/general/zabbot-logo-white.svg"
        : "/general/zabbot-logo-blue.svg"
    );
  }, [theme]);

  return (
    <div className="">
      <Head>
        <title>{copy.stepsTitle}</title>
        <meta
          name="description"
          content="Join users from all over the world and immerse yourself in language & culture"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>
      <div
        className="min-h-screen relative pb-50 px-[5%] overflow-x-hidden"
        style={{
          fontFamily: "Lexend",
          color: "#162B6E",
          background: backgroundColor,
        }}
      >
        <div
          className="pointer-events-none absolute bg-cover inset-0 top-0 h-40 bg-center"
          style={{ backgroundImage: `url(${cloudsUrl})` }}
        ></div>
        <div className="max-w-screen-2xl">
          <header className="relative z-[200] mt-6 flex w-full min-w-0 items-center justify-between gap-3">
            <div className="relative shrink-0 w-[clamp(112px,36vw,156px)] h-[46.91px]">
              <Image
                src={logoUrl}
                alt="Zabbot blue Logo"
                fill
                priority
                className="object-contain"
              />
            </div>
            <div className="flex flex-1 min-w-0 items-center justify-end gap-3 lg:gap-20">
              <h1 className="min-w-0 font-bold text-[clamp(1.375rem,7vw,2.1875rem)] leading-[110%] text-right [overflow-wrap:anywhere]"
                style={{ color: theme === "light" ? "#202124" : "#FFFFFF" }}
              >
                {copy.stepsTitle}
              </h1>
              <div className="relative z-[201] hidden lg:flex shrink-0 pointer-events-auto">
                <SettingsBreadcrumb isDark={theme === "dark"} />
              </div>
            </div>
          </header>

          {/* <section className="mt-36">
            <UserLessons />
          </section> */}

          <section className="relative z-0 mt-30">
            <AllSteps />
          </section>
        </div>
      </div>
    </div>
  );
};

export default Steps;
