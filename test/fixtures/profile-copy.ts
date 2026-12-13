import {
  defaultPortrait,
  type ProfileContent,
  type ProfileCopy,
} from "@/lib/profile-content";

const english: ProfileCopy = {
  role: "QA Software Specialist",
  subtitle: "Synthetic subtitle",
  introduction: "Synthetic full introduction",
  mobileIntroduction: "Synthetic mobile introduction",
  portraitAlt: "Synthetic portrait for QA",
  aboutTitle: "Behind the",
  aboutEmphasis: "fixture",
  aboutHeading: "About the fixture",
  aboutFirst: "Synthetic first paragraph",
  aboutSecond: "Synthetic second paragraph",
  aboutThird: "Synthetic third paragraph",
  location: "Synthetic location",
  position: "Synthetic position",
  education: "Synthetic education",
};

const portuguese: ProfileCopy = {
  ...english,
  role: "Especialista de QA",
  portraitAlt: "Retrato sintético para QA",
  aboutTitle: "Por trás do",
  aboutEmphasis: "exemplo",
};

export const profileFixture: ProfileContent = {
  schemaVersion: 1,
  portrait: defaultPortrait,
  translations: { en: english, "pt-BR": portuguese },
};
