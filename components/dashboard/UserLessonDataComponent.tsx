/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useRef, useState, useEffect } from "react";
import DashboardThumbnail, { DASHBOARD_THUMBNAIL_SIZES } from "./DashboardThumbnail";
import { LinearProgress } from "@mui/material";
import { TfiArrowCircleLeft } from "react-icons/tfi";
import { TfiArrowCircleRight } from "react-icons/tfi";
import { useRouter } from "next/navigation";
import { journeyHref, stepHref } from "@/lib/lessons/routeAliases";
import { useLoading } from "@/contexts/LoadingProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTileCopy } from "@/lib/dashboard/tileCopy";
// import { TfiArrowCircleRight } from "react-icons/tfi";
import { IoIosArrowDroprightCircle } from "react-icons/io";
import InAppButton from "../InAppButton";

// Planned metadata is used solely for inactive tiles. Active Steps retain the
// live vocabulary count from the API, never a planned count.
export function displayStepBiteCount(data: Record<string, any>) {
  const planned = data?.plannedBiteCount;
  return data?.isActive === false && Number.isInteger(planned) && planned > 0
    ? planned : (data?.totalContents ?? 0);
}

export const LessonProgressCard = ({
  data,
  courseId,
  lessonId,
  imagePath = "/lessons/yoruba.avif",
  isClickable = true,
  importantImage = false,
}: {
  data: Record<string, any>;
  courseId?: string;
  lessonId?: string;
  imagePath?: string;
  isClickable?: boolean;
  importantImage?: boolean;
}) => {
  const router = useRouter();
  const { currentLanguage } = useLanguage();
  const copy = getTileCopy(currentLanguage);
  const biteCount = displayStepBiteCount(data);

  const { setLoading } = useLoading();

  return (
    <div
      className={`bg-white flex relative transition-all duration-300 gap-[10px] w-[min(350px,100cqw)] sm:w-[400px] min-h-[188px] sm:h-[188px] rounded-sm border flex-shrink-0 ${isClickable
        ? "hover:cursor-pointer transform hover:scale-105 hover:shadow-xl"
        : "opacity-60 cursor-not-allowed"
        }`}
      style={{ fontFamily: "Lexend" }}
      onClick={() => {
        if (isClickable) {
          router.push(stepHref(courseId, lessonId));
          setLoading(true);
        }
      }}
    >
      <section className="w-[38%] sm:w-1/2 flex-shrink-0">
        <div className="relative w-full sm:w-[194px] h-full min-h-[186px]">
          <DashboardThumbnail
            src={imagePath}
            fallbackSrc="/userDashboard/yoruba/coming-soon.svg"
            alt={data?.title || "Step thumbnail"}
            sizes={DASHBOARD_THUMBNAIL_SIZES.progress}
            important={importantImage}
            carousel
            className="object-cover rounded-l-sm"
          />
        </div>
      </section>

      <section
        className="absolute top-1/2 left-[38%] sm:left-1/2 transform -translate-x-1/2 -translate-y-1/2"
      // onClick={() => {
      //   router.push("/lesson");
      //   setLoading(true);
      // }}
      >
        <div className="flex-shrink-0 rounded-full bg-white">
          {/* <div className="relative w-[40px] sm:w-[48px] h-[40px] sm:h-[48px]">
            <Image
              src="/userDashboard/hand-click-element.svg"
              alt="A hand clicking the card"
              fill
              priority
              className="object-cover rounded-l-sm"
            />
          </div> */}
          <IoIosArrowDroprightCircle size={40} color="#207EC5" fill="#207EC5" />
        </div>
      </section>

      <section className="flex flex-col justify-between p-[10px] flex-1 pr-2 sm:pr-4 min-w-0">
        <div className="flex flex-col gap-[8px]">
          <h3 className="font-medium text-[16px] sm:text-[18px] leading-[125%] [overflow-wrap:anywhere] text-[#000000] line-clamp-2">
            {data?.title}
          </h3>
          <div className="font-light text-[#666666] text-[11px] sm:text-[12px] leading-[125%] line-clamp-3 [overflow-wrap:anywhere]">
            {data?.headLineTag}
          </div>
        </div>

        <div className="flex flex-col gap-[4px]">
          <div className="font-medium text-[11px] sm:text-[12px] flex flex-wrap gap-x-2 justify-between leading-[145%] text-[#1D2739]">
            <span>{data?.estimatedDuration} {copy.minute}</span>
            <span>{biteCount} {biteCount === 1 ? copy.bite : copy.bites}</span>
          </div>
          <div className="w-full">
            <LinearProgress
              className=""
              value={Math.min(data?.isCompleted === false ? 99 : 100, Math.max(0, Number(data?.userProgress) || 0))}
              variant="determinate"
              sx={{
                height: 8,
                borderRadius: 5,
                backgroundColor: "#E5E7EB",
                "& .MuiLinearProgress-bar": {
                  backgroundColor: "#162B6E",
                  borderRadius: 5,
                },
              }}
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export const CoursesCard = ({
  data,
  isClickable = false,
}: {
  data: any;
  isClickable?: boolean;
}) => {
  const router = useRouter();
  const { currentLanguage } = useLanguage();
  const copy = getTileCopy(currentLanguage);
  const { setLoading } = useLoading();

  const { theme } = useTheme();

  return (
    <div
      className={`flex flex-col relative gap-[20px] w-full min-h-[330px] sm:h-[330px] rounded-[14px] border border-[#254E83] ${isClickable
        ? "hover:cursor-pointer transform hover:scale-105 hover:shadow-xl"
        : "opacity-60 cursor-not-allowed"
        }`}
      style={{
        fontFamily: "Lexend",
        background: theme === "dark" ? "#012657" : "#FFFFFF",
      }}
      onClick={() => {
        if (isClickable) {
          router.push(journeyHref(data?.id));
          setLoading(true);
        }
      }}
    >
      <section className="w-full rounded-lg p-2">
        <div className="relative rounded-lg w-full p-2 h-[200px]">
          <DashboardThumbnail
            src={data?.thumbnailImage}
            fallbackSrc="/lessons/yoruba.avif"
            alt={data?.title || "Journey thumbnail"}
            sizes={DASHBOARD_THUMBNAIL_SIZES.grid}
            className="object-cover rounded-lg object-top rounded-t-sm"
          />
        </div>
      </section>

      {/* <section
        className="absolute hover:cursor-pointer top-1/2 right-0.5 transform -translate-x-1/2 -translate-y-1/2"
        onClick={() => {
          router.push("/lesson");
          setLoading(true);
        }}
      >
        <div className="flex-shrink-0">
          <div className="relative w-[58px] sm:w-[68px] h-[58px] sm:h-[68px]">
            <Image
              src="/userDashboard/hand-click-element.svg"
              alt="A hand clicking the card"
              fill
              priority
              className="object-cover rounded-l-sm"
            />
          </div>
        </div>
      </section> */}

      {/* <section className="flex px-[10px] font-[400] text-[11px] sm:text-[12px] leading-[100%]">
        <div
          className={`px-[12px] py-[8px] border rounded-md`}
          style={{
            color:
              data?.level === "foundation"
                ? "#D3AF37"
                : data.level === "builder"
                ? "#CF0A5C"
                : "#169A9C",
          }}
        >
          {data?.level}
        </div>
      </section> */}

      <section className="flex flex-col gap-[16px] justify-between p-[10px] flex-1">
        <div className="flex flex-col gap-[8px]">
          <h3
            className="font-medium text-[16px] sm:text-[18px] leading-[125%] [overflow-wrap:anywhere]"
            style={{ color: theme === "dark" ? "#FFFFFF" : "#000000" }}
          >
            {data?.title}
          </h3>
          {/* <div className="font-light text-[#666666] text-[11px] sm:text-[12px] leading-[100%]">
            {data?.description?.length > 50
              ? data?.description.slice(0, 50) + "..."
              : data?.description}
          </div> */}
        </div>

        <div className="flex flex-col gap-[4px]">
          <div
            className="font-medium text-[11px] sm:text-[12px] flex flex-wrap gap-x-2 justify-between leading-[145%]"
            style={{ color: theme === "dark" ? "#7AACD3" : "#333333" }}
          >
            <span>{data?.estimatedDuration} {copy.minute}</span>
            <span>
              {data?.totalLessons} {data?.totalLessons === 1 ? copy.step : copy.steps}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export const LessonsCard = ({
  data,
  isClickable = true,
  importantImage = false,
}: {
  data: any;
  isClickable?: boolean;
  importantImage?: boolean;
}) => {
  const router = useRouter();
  const { currentLanguage } = useLanguage();
  const copy = getTileCopy(currentLanguage);
  const { setLoading } = useLoading();

  return (
    <div
      // className="bg-white hover:cursor-pointer transition-all duration-300 transform hover:scale-105 hover:shadow-xl flex flex-col relative gap-[20px] w-full max-w-[278px] min-w-[200px] h-[325px] rounded-lg border border-[#E1E1E1] flex-shrink-0 mx-auto"
      className={`flex flex-col bg-white relative gap-[20px] w-full min-h-[300px] max-w-[300px] min-w-0 rounded-[14px] border border-[#254E83] ${isClickable
        ? "hover:cursor-pointer transform hover:scale-105 hover:shadow-xl"
        : "opacity-60 cursor-not-allowed"
        }`}
      style={{ fontFamily: "Lexend" }}
      onClick={() => {
        if (isClickable) {
          router.push(journeyHref(data?.id));
          setLoading(true);
        }
      }}
    >
      <section className="w-full p-1">
        <div className="relative w-full h-[150px]">
          <DashboardThumbnail
            src={data?.thumbnailImage}
            fallbackSrc="/lessons/yoruba.avif"
            alt={data?.title || "Journey thumbnail"}
            sizes={DASHBOARD_THUMBNAIL_SIZES.journeyCarousel}
            important={importantImage}
            carousel
            className="object-cover object-top rounded-lg"
          />
        </div>
      </section>

      <section className="flex flex-col gap-[16px] justify-between p-[10px] flex-1">
        <div className="flex flex-col gap-[8px]">
          <h3 className="font-medium text-[16px] sm:text-[18px] leading-[125%] [overflow-wrap:anywhere] text-[#000000]">
            {data?.title}
          </h3>
        </div>

        <div className="flex flex-col gap-[4px]">
          <div className="font-medium text-[11px] sm:text-[12px] flex flex-wrap gap-x-2 justify-between leading-[145%] text-[#1D2739]">
            <span>{data?.estimatedDuration} {copy.minute}</span>
            <span>
              {data?.totalLessons} {data?.totalLessons === 1 ? copy.step : copy.steps}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export const LessonsCard2 = ({
  data,
  isClickable,
}: {
  data: any;
  isClickable?: boolean;
}) => {
  const router = useRouter();
  const { currentLanguage } = useLanguage();
  const copy = getTileCopy(currentLanguage);
  const biteCount = displayStepBiteCount(data);
  const { setLoading } = useLoading();
  const { theme } = useTheme();

  return (
    <div
      // className="bg-white hover:cursor-pointer transition-all duration-300 transform hover:scale-105 hover:shadow-xl flex flex-col relative gap-[20px] w-full max-w-[278px] min-w-[200px] h-[300px] rounded-lg border border-[#E1E1E1] flex-shrink-0 mx-auto"
      className={`flex flex-col relative gap-[20px] w-full min-h-[300px] sm:h-[300px] rounded-[14px] border border-[#254E83] ${(isClickable ?? data?.isActive)
        ? "hover:cursor-pointer transform hover:scale-105 hover:shadow-xl"
        : "opacity-60 cursor-not-allowed"
        }`}
      style={{ fontFamily: "Lexend" }}
      onClick={() => {
        if (isClickable ?? data?.isActive) {
          router.push(stepHref(data?.courseId, data?.id));
          setLoading(true);
        }
      }}
    >
      <section className="w-full p-1">
        <div className="relative w-full h-[170px]">
          <DashboardThumbnail
            src={data?.lessonImg}
            fallbackSrc="/userDashboard/yoruba/coming-soon.svg"
            alt={data?.title || "Step thumbnail"}
            sizes={DASHBOARD_THUMBNAIL_SIZES.journeySteps}
            className="object-cover rounded-[14px] object-top"
          />
        </div>
      </section>

      <section className="flex flex-col gap-[16px] justify-between p-[10px] flex-1">
        <div className="flex flex-col gap-[8px]">
          <h3
            className="font-medium text-[16px] sm:text-[18px] leading-[125%] [overflow-wrap:anywhere]"
            style={{ color: theme === "dark" ? "#FFFFFF" : "#000000" }}
          >
            {data?.title}
          </h3>
        </div>

        <div className="flex flex-col gap-[4px]">
          <div
            className="font-medium text-[11px] sm:text-[12px] flex flex-wrap gap-x-2 justify-between leading-[145%] text-[#1D2739]"
            style={{ color: theme === "dark" ? "#7AACD3" : "#333333" }}
          >
            <span>{data?.estimatedDuration} {copy.minute}</span>
            <span>
              {biteCount}{" "}
              {biteCount === 1 ? copy.bite : copy.bites}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export const StepsCard = ({
  data,
  isClickable = false,
}: {
  data: any;
  isClickable?: boolean;
}) => {
  const router = useRouter();
  const { currentLanguage } = useLanguage();
  const copy = getTileCopy(currentLanguage);
  const biteCount = displayStepBiteCount(data);
  const { setLoading } = useLoading();

  const { theme } = useTheme();

  return (
    <div
      className={`flex flex-col relative gap-[20px] w-full min-h-[330px] sm:h-[330px] rounded-[14px] border border-[#254E83] ${isClickable
        ? "hover:cursor-pointer transform hover:scale-105 hover:shadow-xl"
        : "opacity-60 cursor-not-allowed"
        }`}
      style={{
        fontFamily: "Lexend",
        background: theme === "dark" ? "#012657" : "#FFFFFF",
      }}
      onClick={() => {
        if (isClickable) {
          router.push(stepHref(data?.courseId, data?.id));
          setLoading(true);
        }
      }}
    >
      <section className="w-full p-2">
        <div className="relative rounded-lg w-full p-2 h-[200px]">
          <DashboardThumbnail
            src={data?.lessonImg}
            fallbackSrc="/userDashboard/yoruba/coming-soon.svg"
            alt={data?.title || "Step thumbnail"}
            sizes={DASHBOARD_THUMBNAIL_SIZES.grid}
            className="object-cover object-top rounded-t-sm"
          />
        </div>
      </section>

      {/* <section
        className="absolute hover:cursor-pointer top-1/2 right-0.5 transform -translate-x-1/2 -translate-y-1/2"
        onClick={() => {
          router.push("/lesson");
          setLoading(true);
        }}
      >
        <div className="flex-shrink-0">
          <div className="relative w-[58px] sm:w-[68px] h-[58px] sm:h-[68px]">
            <Image
              src="/userDashboard/hand-click-element.svg"
              alt="A hand clicking the card"
              fill
              priority
              className="object-cover rounded-l-sm"
            />
          </div>
        </div>
      </section> */}

      {/* <section className="flex px-[10px] font-[400] text-[11px] sm:text-[12px] leading-[100%]">
        <div
          className={`px-[12px] py-[8px] border rounded-md`}
          style={{
            color:
              data?.level === "foundation"
                ? "#D3AF37"
                : data.level === "builder"
                ? "#CF0A5C"
                : "#169A9C",
          }}
        >
          {data?.level}
        </div>
      </section> */}

      <section className="flex flex-col gap-[16px] justify-between p-[10px] flex-1">
        <div className="flex flex-col gap-[8px]">
          <h3
            className="font-medium text-[16px] sm:text-[18px] leading-[125%] [overflow-wrap:anywhere]"
            style={{ color: theme === "dark" ? "#FFFFFF" : "#000000" }}
          >
            {data?.title}
          </h3>
          {/* <div className="font-light text-[#666666] text-[11px] sm:text-[12px] leading-[100%]">
            {data?.description?.length > 50
              ? data?.description.slice(0, 50) + "..."
              : data?.description}
          </div> */}
        </div>

        <div className="flex flex-col gap-[4px]">
          <div
            className="font-medium text-[11px] sm:text-[12px] flex flex-wrap gap-x-2 justify-between leading-[145%]"
            style={{ color: theme === "dark" ? "#7AACD3" : "#333333" }}
          >
            <span>{data?.estimatedDuration} {copy.minute}</span>
            <span>
              {biteCount}{" "}
              {biteCount === 1 ? copy.bite : copy.bites}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

interface UserLessonDataComponentProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  gap?: string;
  padding?: string;
  totalItems?: number;
  visibleItems?: number;
  background?: string;
  maxWidth?: string;
  showViewQuizBtn?: boolean;
}

const UserLessonDataComponent: React.FC<UserLessonDataComponentProps> = ({
  title,
  subtitle,
  children,
  gap = "24px",
  padding = "24px",
  maxWidth = "100%",
  background = "white",
  showViewQuizBtn = false,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isScrolling, setIsScrolling] = useState<"left" | "right" | null>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startScrolling = (direction: "left" | "right") => {
    setIsScrolling(direction);
  };

  const stopScrolling = () => {
    setIsScrolling(null);
  };

  const updateArrowVisibility = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 0);
      setShowRightArrow(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    updateArrowVisibility();
    const ref = scrollRef.current;
    if (ref) {
      ref.addEventListener("scroll", updateArrowVisibility);
      // Check on resize
      const resizeObserver = new ResizeObserver(updateArrowVisibility);
      resizeObserver.observe(ref);

      return () => {
        ref.removeEventListener("scroll", updateArrowVisibility);
        resizeObserver.disconnect();
      };
    }
  }, []);

  useEffect(() => {
    if (isScrolling && scrollRef.current) {
      const scrollDistance = isScrolling === "left" ? -50 : 50;

      intervalRef.current = setInterval(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollBy({
            left: scrollDistance,
            behavior: "auto",
          });
        }
      }, 16); // ~60fps for smooth scrolling
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isScrolling]);

  return (
    <div
      className={`flex flex-col h-full min-h-[350px] gap-[${gap}] border shadow-sm border-[#EAECF0] rounded-lg w-full min-w-0 z-10`}
      style={{
        fontFamily: "Lexend",
        maxWidth,
        padding,
        background,
      }}
    >
      <section className="flex justify-between items-start flex-wrap gap-4">

        {/* LEFT SIDE */}
        <div className="min-w-0 flex-1 flex flex-col gap-2">
          <h3 className="font-semibold text-[20px] sm:text-[24px] leading-[100%] text-[#162B6E]">
            {title}
          </h3>
          <span className="font-semibold text-[13px] sm:text-[15px] leading-[100%] text-[#207EC5]">
            {subtitle}
          </span>
        </div>

        {/* RIGHT SIDE (Fix applied here) */}
        <div className="flex gap-4 flex-wrap items-center justify-end w-full sm:w-auto">

          {showViewQuizBtn && (
            <div className="w-full sm:w-auto">
              <InAppButton
                paddingLeft="17px"
                paddingRight="17px"
                borderRadius="6px"
                border="1px solid #E2E8F0"
                height="40px"
                width="100%"     // allows full width on small screens
              >
                <div className="text-[#0F172A] text-[14px] font-[500] leading-[143%] text-center">
                  View All Quizzes
                </div>
              </InAppButton>
            </div>
          )}

          {/* Arrow Controls */}
          <div className="flex gap-[16px] flex-shrink-0">
            <TfiArrowCircleLeft
              size={32}
              color={showLeftArrow ? "#737477" : "#cccccc"}
              className={`select-none ${showLeftArrow ? "hover:cursor-pointer" : "cursor-not-allowed"
                }`}
              onMouseDown={showLeftArrow ? () => startScrolling("left") : undefined}
              onMouseUp={stopScrolling}
              onMouseLeave={stopScrolling}
              onTouchStart={showLeftArrow ? () => startScrolling("left") : undefined}
              onTouchEnd={stopScrolling}
            />
            <TfiArrowCircleRight
              size={32}
              color={showRightArrow ? "#737477" : "#cccccc"}
              className={`select-none ${showRightArrow ? "hover:cursor-pointer" : "cursor-not-allowed"
                }`}
              onMouseDown={showRightArrow ? () => startScrolling("right") : undefined}
              onMouseUp={stopScrolling}
              onMouseLeave={stopScrolling}
              onTouchStart={showRightArrow ? () => startScrolling("right") : undefined}
              onTouchEnd={stopScrolling}
            />
          </div>
        </div>
      </section>

      <section
        className="overflow-x-auto scrollbar-hide w-full min-w-0 [container-type:inline-size]"
        ref={scrollRef}
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {children}
      </section>
    </div>
  );
};

export default UserLessonDataComponent;

