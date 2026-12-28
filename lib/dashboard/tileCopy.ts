/** Static learner tile copy. This is presentation-only: no curriculum or access data. */
const tileCopy = {
  english: {
    journeysTitle: "Journeys",
    stepsTitle: "Steps",
    journeyHub: "Journey Hub",
    journeyTagline: "Meaningful Yorùbá learning — one Journey at a time",
    stepsTagline: "Immersing you in Yorùbá, one step at a time",
    stepsSubtitle: "Building fluency through culture, sound, and everyday moments.",
    comingSoon: "Coming Soon",
    notAvailable: "This content is not yet available.",
    unlock: "Unlock with Zabbot",
    trial: "Start your 7-day free trial or subscribe.",
    viewPlans: "View plans",
    comingSoonAria: "Content coming soon",
    subscriptionAria: "Subscription required",
    minute: "min",
    step: "step",
    steps: "steps",
    bite: "Bite",
    bites: "Bites",
  },
  yoruba: {
    journeysTitle: "Àwọn Ìrìn-àjò",
    stepsTitle: "Àwọn Ìgbésẹ̀",
    journeyHub: "Ibùdó Ìrìn-àjò",
    journeyTagline: "Kíkọ́ Yorùbá tó nítumọ̀ — ìrìn-àjò kan lẹ́ẹ̀kan.",
    stepsTagline: "Kọ́ Èdè Yorùbá, díẹ̀ díẹ̀",
    stepsSubtitle: "Mú kí o mọ Yorùbá dáadáa nípasẹ̀ àṣà, ohùn àti ìṣẹ̀lẹ̀ ojoojúmọ́.",
    comingSoon: "Ó ń bọ̀ láìpẹ́",
    notAvailable: "Ẹ̀kọ́ yìí kò tíì wa nílẹ̀",
    unlock: "Ṣí sílẹ̀ pẹ̀lú Zabbot",
    trial: "Bẹ̀rẹ̀ ìdánwò ọ̀fẹ́ ọlọ́jọ́ méje tàbí ṣe ìforúkọsílẹ̀.",
    viewPlans: "Wo àwọn ètò ìforúkọsílẹ̀",
    comingSoonAria: "Ó ń bọ̀ láìpẹ́",
    subscriptionAria: "Ṣí sílẹ̀ pẹ̀lú Zabbot",
    minute: "ìṣẹ́jú",
    step: "ìgbésẹ̀",
    steps: "ìgbésẹ̀",
    bite: "ìpín ẹ̀kọ́",
    bites: "ìpín ẹ̀kọ́",
  },
};

export function getTileCopy(language: string) {
  return language === "yoruba" ? tileCopy.yoruba : tileCopy.english;
}
