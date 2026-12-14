import { navigationLinks } from "./copy-navigation";
import type { Language } from "@/types";

export const principleIds = [1, 2, 3, 4, 5, 6] as const;
export const principleKey = (id: (typeof principleIds)[number]) =>
  `about.focus.item${id}` as const;

export const copyFields = {
  principles: {
    "about.focus.titleSans": "Título dos princípios",
    "about.focus.titleSerif": "Complemento do título dos princípios",
    "about.focus.item1": "Princípio 1",
    "about.focus.item2": "Princípio 2",
    "about.focus.item3": "Princípio 3",
    "about.focus.item4": "Princípio 4",
    "about.focus.item5": "Princípio 5",
    "about.focus.item6": "Princípio 6",
  },
  cta: {
    "hero.cta.projects": "Botão de projetos na abertura",
    "hero.cta.contact": "Botão de contato na abertura",
    "cta.titleSans": "Título da chamada",
    "cta.titleSerif": "Complemento do título da chamada",
    "cta.subtitle": "Mensagem da chamada",
    "cta.about": "Botão sobre mim",
    "cta.copy": "Botão copiar e-mail na chamada",
  },
  contact: {
    "contact.eyebrow": "Rótulo da seção de contato",
    "contact.titleSans": "Título de contato",
    "contact.titleSerif": "Complemento do título de contato",
    "contact.subtitle": "Mensagem de contato",
    "contact.email": "Rótulo do e-mail",
    "contact.linkedin": "Rótulo do LinkedIn",
    "contact.github": "Rótulo do GitHub",
    "contact.instagram": "Rótulo do Instagram",
    "contact.form.name": "Campo nome",
    "contact.form.email": "Campo e-mail",
    "contact.form.message": "Campo mensagem",
    "contact.form.openMail": "Botão abrir app de e-mail",
    "contact.form.namePlaceholder": "Exemplo de nome",
    "contact.form.emailPlaceholder": "Exemplo de e-mail",
    "contact.form.messagePlaceholder": "Exemplo de mensagem",
    "contact.copy": "Botão copiar endereço",
    "contact.copied": "Confirmação de cópia",
    "contact.copyError": "Aviso de falha na cópia",
    "contact.copyAddress": "Rótulo do campo de cópia manual",
  },
  footer: {
    "footer.signature": "Assinatura",
    "footer.rights": "Texto de direitos autorais",
    "footer.backToTop": "Botão voltar ao topo",
  },
  navigation: {
    "nav.about": "Link Sobre",
    "nav.skills": "Link Habilidades",
    "nav.experience": "Link Experiência",
    "nav.projects": "Link Projetos",
    "nav.showcase": "Link Destaques",
    "nav.contact": "Link Contato",
    "nav.resume": "Botão Currículo",
    "nav.skip": "Atalho para o conteúdo",
    "nav.primary": "Rótulo da navegação principal",
    "nav.mobile": "Rótulo da navegação mobile",
    "nav.menu": "Botão abrir menu",
    "nav.close": "Botão fechar menu",
  },
} as const;

export const copyLabels = {
  ...copyFields.principles,
  ...copyFields.cta,
  ...copyFields.contact,
  ...copyFields.footer,
  ...copyFields.navigation,
};
export type CopyKey = keyof typeof copyLabels;
export const copyKeys = Object.keys(copyLabels) as CopyKey[];

export const contactLabels = {
  email: "Endereço público de e-mail",
  linkedin: "URL do perfil LinkedIn",
  github: "URL do perfil GitHub",
  instagram: "URL do perfil Instagram",
} as const;
export type ContactLinks = Record<keyof typeof contactLabels, string>;
export type SocialChannel = Exclude<keyof ContactLinks, "email">;
export const contactKeys = Object.keys(contactLabels) as (keyof ContactLinks)[];
export const socialChannels = ["linkedin", "github", "instagram"] as const;
export type PortfolioCopy = {
  schemaVersion: 1;
  contact: ContactLinks;
  principles: (typeof principleIds)[number][];
  strings: Record<Language, Record<CopyKey, string>>;
};

export class CopyContentError extends Error {}

const profiles = {
  linkedin: /^https:\/\/(?:www\.)?linkedin\.com\/in\/[a-z0-9][a-z0-9_-]*\/?$/i,
  github: /^https:\/\/github\.com\/[a-z0-9][a-z0-9-]*\/?$/i,
  instagram: /^https:\/\/(?:www\.)?instagram\.com\/[a-z0-9_][a-z0-9_.]*\/?$/i,
};
const mailbox =
  /^[a-z0-9_+~-]+(?:\.[a-z0-9_+~-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i;

export function copyTextLimit(key: CopyKey) {
  if (navigationLinks.some((link) => link.key === key)) return 18;
  if (key.endsWith("subtitle")) return 320;
  if (key.startsWith("about.focus.item")) return 160;
  return 120;
}

function record(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new CopyContentError("Formato de textos inválido.");
  return value as Record<string, unknown>;
}

function readRecord<K extends string>(
  keys: K[],
  read: (key: K) => string
): Record<K, string> {
  return Object.fromEntries(keys.map((key) => [key, read(key)])) as Record<
    K,
    string
  >;
}

function copyText(value: unknown, key: CopyKey, language: Language) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (
    !trimmed ||
    trimmed.length > copyTextLimit(key) ||
    /[<>\r\n]/.test(trimmed)
  )
    throw new CopyContentError(
      `${copyLabels[key]} (${language}): preencha o texto sem HTML e respeite o limite.`
    );
  return trimmed;
}

function readContact(input: unknown) {
  const values = record(input);
  return readRecord(contactKeys, (key) => {
    const value = values[key];
    const text = typeof value === "string" ? value.trim() : "";
    const format = key === "email" ? mailbox : profiles[key];
    if (text.length > 254 || !format.test(text))
      throw new CopyContentError(
        `${contactLabels[key]}: informe um valor válido.`
      );
    return text;
  });
}

function readOrder(value: unknown): PortfolioCopy["principles"] {
  if (
    !Array.isArray(value) ||
    value.length !== principleIds.length ||
    !principleIds.every((id) => value.includes(id))
  )
    throw new CopyContentError("A ordem deve conter os seis princípios.");
  return value;
}

export function parseCopyContent(input: unknown): PortfolioCopy {
  const value = record(input);
  if (value.schemaVersion !== 1)
    throw new CopyContentError("Versão de textos inválida.");
  const strings = record(value.strings);
  function readLanguage(language: Language) {
    const values = record(strings[language]);
    return readRecord(copyKeys, (key) => copyText(values[key], key, language));
  }
  return {
    schemaVersion: 1,
    contact: readContact(value.contact),
    principles: readOrder(value.principles),
    strings: { en: readLanguage("en"), "pt-BR": readLanguage("pt-BR") },
  };
}
