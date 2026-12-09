import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ShowcaseSection } from "@/components/shared/showcase-section";
import { ShowcaseCard } from "@/components/shared/showcase-card";
import { ContactForm, buildMailto } from "@/components/shared/contact-form";
import { CopyEmailButton } from "@/components/shared/copy-email-button";
import type { ShowcaseItem } from "@/constants/config";
import { LanguageProvider } from "@/context/language-context";
import { SITE_EMAIL } from "@/lib/site";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

const t = createTranslator("en");

function renderWithLanguage(ui: React.ReactElement, lang: Language = "en") {
  return render(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
}

const originalExecCommand = document.execCommand;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalExecCommand === undefined) {
    delete (document as unknown as Record<string, unknown>).execCommand;
  } else {
    document.execCommand = originalExecCommand;
  }
  const clipboard = (window.navigator as unknown as Record<string, unknown>)
    .clipboard;
  if (clipboard !== undefined) {
    delete (window.navigator as unknown as Record<string, unknown>).clipboard;
  }
});

describe("ShowcaseSection", () => {
  it("renders the Ninho card without an external link", () => {
    const { container } = renderWithLanguage(<ShowcaseSection t={t} />);
    expect(screen.getByText("Repository not public yet")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Ninho/ })
    ).not.toBeInTheDocument();
    expect(container.querySelectorAll("a")).toHaveLength(8);
  });

  it("renders a white View Project pill on every visual with a real link", () => {
    renderWithLanguage(<ShowcaseSection t={t} />);
    const pills = screen.getAllByRole("link", {
      name: /— View Project$/,
    });
    expect(pills).toHaveLength(4);
    expect(pills[0]).toHaveAttribute(
      "href",
      "https://github.com/ruanvalente/ver-o-preco-marketplace"
    );
    expect(pills[1]).toHaveAttribute(
      "href",
      "https://github.com/ruanvalente/diabem"
    );
    expect(pills[2]).toHaveAttribute(
      "href",
      "https://github.com/ruanvalente/diabemapp"
    );
    expect(pills[3]).toHaveAttribute(
      "href",
      "https://github.com/ruanvalente/image-compressor"
    );
  });

  it("renders one mock per showcase item", () => {
    renderWithLanguage(<ShowcaseSection t={t} />);
    expect(screen.getByText("Search the marketplace")).toBeInTheDocument();
    expect(screen.getAllByText("R$ --")).toHaveLength(4);
    expect(screen.getByText("Routines")).toBeInTheDocument();
    expect(screen.getByText("Find the Pairs")).toBeInTheDocument();
    expect(screen.getByText("Daily timeline")).toBeInTheDocument();
    expect(screen.getByText("Note")).toBeInTheDocument();
    expect(screen.getByText("Drop images here")).toBeInTheDocument();
  });

  it("links Ver-o-Preço to its real GitHub repository", () => {
    renderWithLanguage(<ShowcaseSection t={t} />);
    expect(
      screen.getByRole("link", {
        name: "Ver-o-Preço Marketplace — ver-o-preco-marketplace",
      })
    ).toHaveAttribute(
      "href",
      "https://github.com/ruanvalente/ver-o-preco-marketplace"
    );
  });

  it("links DiaBem and DiaBemApp to their own real repositories", () => {
    renderWithLanguage(<ShowcaseSection t={t} />);
    expect(
      screen.getByRole("link", { name: "DiaBem — diabem" })
    ).toHaveAttribute("href", "https://github.com/ruanvalente/diabem");
    expect(
      screen.getByRole("link", { name: "DiaBemApp — diabemapp" })
    ).toHaveAttribute("href", "https://github.com/ruanvalente/diabemapp");
  });

  it("translates DiaBemApp copy and mock into pt-BR", () => {
    renderWithLanguage(
      <ShowcaseSection t={createTranslator("pt-BR")} />,
      "pt-BR"
    );

    expect(
      screen.getByText(/Aplicativo iOS\/iPadOS para acompanhar a rotina/)
    ).toBeInTheDocument();
    expect(screen.getByText("Linha do tempo diária")).toBeInTheDocument();
    expect(screen.getByText("Anotação")).toBeInTheDocument();
  });
  it("renders a malformed link href as-is instead of crashing", () => {
    const item: ShowcaseItem = {
      id: "vero-preco",
      title: "Ver-o-Preço Marketplace",
      descriptionKey: "projects.descriptions.vero_preco",
      tags: ["Next.js"],
      links: [{ href: "not a url" }],
      mock: "veropreco",
    };
    renderWithLanguage(<ShowcaseCard item={item} />);
    expect(
      screen.getByRole("link", {
        name: "Ver-o-Preço Marketplace — not a url",
      })
    ).toHaveAttribute("href", "not a url");
  });
});

describe("ContactForm", () => {
  it("builds a mailto URL with encoded subject and body", () => {
    expect(buildMailto("Ana", "ana@example.com", "Hello!")).toBe(
      `mailto:${SITE_EMAIL}?subject=${encodeURIComponent("Portfolio — Ana")}&body=${encodeURIComponent("Name: Ana\nEmail: ana@example.com\n\nHello!")}`
    );
  });

  it("opens the mail app with the filled-in data on submit", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    renderWithLanguage(<ContactForm />);

    await user.type(screen.getByLabelText("Name"), "Ana");
    await user.type(screen.getByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Message"), "Hello!");
    await user.click(screen.getByRole("button", { name: "Open email app" }));

    expect(assign).toHaveBeenCalledWith(
      buildMailto("Ana", "ana@example.com", "Hello!")
    );
  });
});

describe("CopyEmailButton", () => {
  it("copies SITE_EMAIL via clipboard and shows feedback", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    renderWithLanguage(<CopyEmailButton />);

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(writeText).toHaveBeenCalledWith(SITE_EMAIL);
    expect(await screen.findByText("Email copied")).toBeInTheDocument();
  });

  it("falls back to execCommand without navigator.clipboard", async () => {
    const user = userEvent.setup();
    delete (window.navigator as unknown as Record<string, unknown>).clipboard;
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand as typeof document.execCommand;
    renderWithLanguage(<CopyEmailButton />);

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(await screen.findByText("Email copied")).toBeInTheDocument();
  });
});
