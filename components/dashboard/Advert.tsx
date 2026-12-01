/* eslint-disable @next/next/no-img-element */
import { usePageLanguage } from "@/contexts/LanguageContext";
import React, { useState } from "react";

const ProverbsComponent = () => {
  const [isHovered, setIsHovered] = useState(false);
  const { getPageText } = usePageLanguage("userDashboard");

  return (
    <section
      className="relative h-full min-h-[270px] w-full overflow-hidden rounded-lg bg-[url('/userDashboard/proverbs-history-card.png')] bg-[length:100%_100%] bg-center bg-no-repeat shadow-lg [container-type:inline-size] md:rounded-xl"
      style={{ fontFamily: "Lexend" }}
    >
      {/* Keep the background chalkboard and its proportional text aligned
          while matching the height of the neighboring promotional tiles. */}
      <div className="absolute left-[9%] top-[19%] z-10 flex h-[69%] w-[56%] flex-col items-center justify-center gap-[2cqw] text-center">
        <div className="w-full font-bold leading-[1.15] text-white text-[clamp(0.7rem,5cqw,1.55rem)]">
          <h3>{getPageText("proverbs")},</h3>
          <h3>{getPageText("history")} {getPageText("and")}</h3>
          <h3>{getPageText("humour")}</h3>
        </div>
        <button
          className="max-w-full rounded-full bg-white px-[3cqw] py-[1.6cqw] text-[clamp(0.6rem,2.8cqw,0.9rem)] font-bold leading-tight text-[#127978] transition-colors hover:border hover:border-white hover:bg-transparent hover:text-white"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          disabled={isHovered}
        >
          {isHovered ? getPageText("coming_soon") : getPageText("learn_more")}
        </button>
      </div>
      <img
        src="/userDashboard/grandpa-owl-book.png"
        alt="Grandpa owl reading a book"
        className="pointer-events-none absolute bottom-0 right-0 h-auto max-h-[72%] w-[36%] object-contain object-bottom"
      />
    </section>
  );
};

const ConsonantComponent = () => {
  const [isHovered, setIsHovered] = useState(false);
  const { getPageText } = usePageLanguage("userDashboard");

  return (
    <section
      className="relative flex h-full min-h-[270px] flex-col overflow-hidden rounded-lg bg-[#FFFF79] p-4 shadow-lg md:rounded-xl"
      style={{ fontFamily: "Lexend" }}
    >
      <div className="relative z-10 flex flex-col items-center gap-3 text-center">
        <h3 className="text-[clamp(1.15rem,1.8vw,1.75rem)] font-bold leading-tight text-[#5DA0D7]">
          {getPageText("consonant")} {getPageText("toolkit")}
        </h3>
        <button
          className="rounded-full bg-[#207EC5] px-4 py-2 text-xs font-bold text-white transition-colors hover:border hover:border-[#207EC5] hover:bg-transparent hover:text-[#207EC5] sm:text-sm"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          disabled={isHovered}
        >
          {isHovered ? getPageText("coming_soon") : getPageText("learn_more")}
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-end justify-center pt-3">
        <img
          src="/userDashboard/nesting-bird.png"
          alt="A nesting bird"
          className="block max-h-[170px] w-auto max-w-[90%] object-contain object-bottom"
        />
      </div>
    </section>
  );
};

const InviteFriendsComponent = () => {
  const [isHovered, setIsHovered] = useState(false);
  const { getPageText } = usePageLanguage("userDashboard");

  return (
    <section
      className="relative flex h-full min-h-[270px] flex-col overflow-hidden rounded-lg bg-[#60C6A0] shadow-lg md:rounded-xl"
      style={{ fontFamily: "Lexend" }}
    >
      <div className="relative z-10 w-full px-4 pt-5">
        <h3 className="text-[clamp(1.15rem,1.8vw,1.75rem)] font-bold leading-tight text-white">
          {getPageText("invite")} {getPageText("friends")}
        </h3>
        <p className="mt-2 text-[clamp(0.75rem,1.1vw,1rem)] font-bold leading-snug text-white">
          {getPageText("win_prizes")}
        </p>
      </div>
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-end gap-1 px-4">
        <div className="relative z-10 pb-4">
          <button
            className="rounded-full bg-[#266950] px-3 py-2 text-xs font-bold text-white transition-colors hover:border hover:border-white hover:bg-transparent sm:text-sm"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            disabled={isHovered}
          >
            {isHovered ? getPageText("coming_soon") : getPageText("get_link")}
          </button>
        </div>
        <img
          src="/userDashboard/parrot-mascot.png"
          alt="A parrot on a tree branch"
          className="block max-h-[175px] w-full object-contain object-bottom"
        />
      </div>
    </section>
  );
};

const Advert = () => {
  return (
    <div className="w-full" style={{ fontFamily: "Lexend" }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
        <div className="sm:col-span-2 lg:col-span-1">
          <ProverbsComponent />
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <ConsonantComponent />
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <InviteFriendsComponent />
        </div>
      </div>
    </div>
  );
};

export default Advert;
