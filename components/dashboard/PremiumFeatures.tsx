import React from "react";
import InAppButton from "../InAppButton";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { usePageLanguage } from "@/contexts/LanguageContext";

/**
 * Two explicitly reserved zones keep headings and buttons out of the artwork,
 * even when the dashboard grid shrinks to narrow three-column cards.
 * Titles span the card width; art lives only in the bottom-right grid cell.
 */
type FeatureTileProps = {
  title: string;
  description?: string;
  image: string;
  imageAlt: string;
  background: string;
  titleColor: string;
  buttonColor: string;
  onClick: () => void;
};

const FeatureTile = ({
  title, description, image, imageAlt, background, titleColor, buttonColor, onClick,
}: FeatureTileProps) => {
  const { getPageText } = usePageLanguage("userDashboard");
  return (
    <article
      className="relative flex h-full min-h-[270px] flex-col overflow-hidden rounded-lg border border-gray-200 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
      style={{ fontFamily: "Lexend", backgroundColor: background }}
    >
      <div className="relative z-10 w-full px-4 pt-5 pb-2">
        <h3
          className="max-w-full break-normal text-[clamp(1.125rem,1.55vw,1.5rem)] font-bold leading-[1.2] [overflow-wrap:normal]"
          style={{ color: titleColor }}
        >
          {title}
        </h3>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-end gap-1 px-3 pb-0 sm:px-4">
        <div className="relative z-10 flex min-w-0 flex-col items-start justify-end gap-4 pb-4">
          {description && (
            <p className="max-w-full text-[clamp(0.7rem,0.9vw,0.875rem)] leading-relaxed text-[#2E2A2A] [overflow-wrap:normal]">
              {description}
            </p>
          )}
          <InAppButton
            background={buttonColor}
            paddingTop="10px"
            paddingBottom="10px"
            paddingLeft="12px"
            paddingRight="12px"
            borderRadius="35.13px"
            width="100px"
            onClick={onClick}
          >
            <span className="whitespace-nowrap text-xs font-bold text-white">
              {getPageText("get_started")}
            </span>
          </InAppButton>
        </div>
        <div className="relative flex h-full min-h-[155px] min-w-0 items-end justify-end">
          <Image
            src={image}
            alt={imageAlt}
            width={250}
            height={250}
            className="block h-auto max-h-[185px] w-full object-contain object-bottom"
          />
        </div>
      </div>
    </article>
  );
};

const PremiumFeaturesComponents = () => {
  const router = useRouter();
  const { getPageText } = usePageLanguage("userDashboard");
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
      <FeatureTile
        title={getPageText("chat_ore")}
        description={getPageText("ai_powered")}
        image="/userDashboard/ore-image.svg"
        imageAlt="Ọ̀rẹ́ chat companion"
        background="#6BBBEB"
        titleColor="#162B6E"
        buttonColor="#162B6E"
        onClick={() => router.push("/premium/chat-with-ore")}
      />
      <FeatureTile
        title={`${getPageText("pronounce")} ${getPageText("with_para")}`}
        image="/userDashboard/para-image.svg"
        imageAlt="Pàrà pronunciation companion"
        background="#FFF351"
        titleColor="#101828"
        buttonColor="#1671D9"
        onClick={() => router.push("/premium/pronounce-with-para")}
      />
      <FeatureTile
        title={getPageText("listen_with_owe")}
        image="/userDashboard/owe-image.png"
        imageAlt="Òwe listening companion"
        background="#E66D58"
        titleColor="#101828"
        buttonColor="#162B6E"
        onClick={() => router.push("/premium/listen-with-owe")}
      />
    </div>
  );
};

export default PremiumFeaturesComponents;
