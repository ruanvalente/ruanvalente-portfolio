import copyData from "@/content/copy.json";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ShowcaseSection } from "@/components/shared/showcase-section";
import { ContactForm, buildMailto } from "@/components/shared/contact-form";
import { ContactSection } from "@/components/shared/contact-section";
import { CopyEmailButton } from "@/components/shared/copy-email-button";
import { projectCatalogFixture } from "@/test/fixtures/project-catalog";
import { LanguageProvider } from "@/context/language-context";
import { SITE_EMAIL } from "@/lib/site";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

const copyLabels = copyData.strings;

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

const catalog = projectCatalogFixture();

describe("ShowcaseSection", () => {
  it("does not show the decorative artwork by default in shared previews", () => {
    const { container } = renderWithLanguage(
      <ShowcaseSection t={t} catalog={catalog} />
    );

    expect(
      container.querySelector('img[src="/showcase-copper.svg"]')
    ).not.toBeInTheDocument();
  });

  it("adds only one lazy, decorative artwork to the Ver-o-Preço card", () => {
    const { container } = renderWithLanguage(
      <ShowcaseSection t={t} catalog={catalog} showCopperArtwork />
    );

    const artwork = container.querySelectorAll(
      'img[src="/showcase-copper.svg"]'
    );
    expect(artwork).toHaveLength(1);
    expect(artwork[0].closest("article")).toHaveAttribute(
      "id",
      "showcase-vero-preco"
    );
    expect(artwork[0]).toHaveAttribute("alt", "");
    expect(artwork[0]).toHaveAttribute("loading", "lazy");
    expect(screen.getByText("Search the marketplace")).toBeInTheDocument();
  });

  it("renders the Ninho card without an external link", () => {
    const { container } = renderWithLanguage(
      <ShowcaseSection t={t} catalog={catalog} />
    );
    expect(
      screen.getAllByText("Repository link unavailable")[0]
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Ninho/ })
    ).not.toBeInTheDocument();
    expect(container.querySelectorAll("a")).toHaveLength(6);
  });

  it("renders one mock per showcase item", () => {
    renderWithLanguage(<ShowcaseSection t={t} catalog={catalog} />);
    expect(screen.getByText("Search the marketplace")).toBeInTheDocument();
    expect(screen.getAllByText("R$ --")).toHaveLength(4);
    expect(screen.getByText("Routines")).toBeInTheDocument();
    expect(screen.getByText("Find the Pairs")).toBeInTheDocument();
    expect(screen.getByText("Daily timeline")).toBeInTheDocument();
    expect(screen.getByText("Note")).toBeInTheDocument();
    expect(screen.getByText("Drop images here")).toBeInTheDocument();
  });

  it("links Ver-o-Preço to its real GitHub repository", () => {
    renderWithLanguage(<ShowcaseSection t={t} catalog={catalog} />);
    expect(
      screen.getByRole("link", {
        name: "Ver-o-Preço Marketplace — View repository",
      })
    ).toHaveAttribute(
      "href",
      "https://github.com/ruanvalente/ver-o-preco-marketplace"
    );
  });

  it("only links the public DiaBem repository", () => {
    renderWithLanguage(<ShowcaseSection t={t} catalog={catalog} />);
    expect(
      screen.getByRole("link", { name: "DiaBem — View repository" })
    ).toHaveAttribute("href", "https://github.com/ruanvalente/diabem");
    expect(
      screen.queryByRole("link", { name: /DiaBemApp/ })
    ).not.toBeInTheDocument();
  });

  it("translates DiaBemApp copy and mock into pt-BR", () => {
    renderWithLanguage(
      <ShowcaseSection
        t={createTranslator("pt-BR")}
        lang="pt-BR"
        catalog={catalog}
      />,
      "pt-BR"
    );

    expect(
      screen.getByText(/Aplicativo iOS\/iPadOS para acompanhar a rotina/)
    ).toBeInTheDocument();
    expect(screen.getByText("Linha do tempo diária")).toBeInTheDocument();
    expect(screen.getByText("Anotação")).toBeInTheDocument();
  });
});

describe("ContactForm", () => {
  it("renders a direct email link but no form or contact inputs in the server HTML", () => {
    for (const language of ["en", "pt-BR"] as const) {
      const markup = renderToStaticMarkup(
        <LanguageProvider initialLanguage={language}>
          <ContactSection t={createTranslator(language)} />
        </LanguageProvider>
      );
      const html = new DOMParser().parseFromString(markup, "text/html");

      expect(
        html.querySelector(`#contact a[href="mailto:${SITE_EMAIL}"]`)
      ).not.toBeNull();
      expect(
        html.querySelector("#contact form, #contact input, #contact textarea")
      ).toBeNull();
    }
  });

  it("does not allow contact values to be serialized by native submission", async () => {
    const user = userEvent.setup();
    const { container } = renderWithLanguage(<ContactForm />);

    await user.type(
      screen.getByLabelText(copyLabels["en"]["contact.form.name"]),
      "Test name"
    );
    await user.type(
      screen.getByLabelText(copyLabels.en["contact.form.email"]),
      "test@example.test"
    );
    await user.type(
      screen.getByLabelText(copyLabels["en"]["contact.form.message"]),
      "Test message"
    );

    const form = container.querySelector("form");
    expect(form).not.toBeNull();
    expect(Array.from(new FormData(form!).keys())).toHaveLength(0);
  });

  it("keeps native required-field and email validation", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    renderWithLanguage(<ContactForm />);

    const submit = screen.getByRole("button", {
      name: copyLabels["en"]["contact.form.openMail"],
    });
    await user.click(submit);
    expect(
      screen.getByLabelText(copyLabels["en"]["contact.form.name"])
    ).toBeInvalid();
    await user.type(
      screen.getByLabelText(copyLabels["en"]["contact.form.name"]),
      "Test name"
    );
    await user.type(
      screen.getByLabelText(copyLabels.en["contact.form.email"]),
      "invalid email"
    );
    await user.type(
      screen.getByLabelText(copyLabels["en"]["contact.form.message"]),
      "Test message"
    );
    await user.click(submit);

    expect(
      screen.getByLabelText(copyLabels.en["contact.form.email"])
    ).toBeInvalid();
    expect(assign).not.toHaveBeenCalled();
  });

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

    await user.type(
      screen.getByLabelText(copyLabels["en"]["contact.form.name"]),
      "Ana"
    );
    await user.type(
      screen.getByLabelText(copyLabels.en["contact.form.email"]),
      "ana@example.com"
    );
    await user.type(
      screen.getByLabelText(copyLabels["en"]["contact.form.message"]),
      "Hello!"
    );
    await user.click(
      screen.getByRole("button", {
        name: copyLabels["en"]["contact.form.openMail"],
      })
    );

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

    await user.click(
      screen.getByRole("button", { name: copyLabels["en"]["contact.copy"] })
    );

    expect(writeText).toHaveBeenCalledWith(SITE_EMAIL);
    expect(
      await screen.findByText(copyLabels["en"]["contact.copied"])
    ).toBeInTheDocument();
  });

  it("falls back to execCommand without navigator.clipboard", async () => {
    const user = userEvent.setup();
    delete (window.navigator as unknown as Record<string, unknown>).clipboard;
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand as typeof document.execCommand;
    renderWithLanguage(<CopyEmailButton />);

    await user.click(
      screen.getByRole("button", { name: copyLabels["en"]["contact.copy"] })
    );

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(
      await screen.findByText(copyLabels["en"]["contact.copied"])
    ).toBeInTheDocument();
  });

  it("shows localized failure and a keyboard-selectable address if neither method works", async () => {
    const user = userEvent.setup();
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    document.execCommand = vi.fn(() => false);
    renderWithLanguage(<CopyEmailButton />, "pt-BR");

    await user.click(
      screen.getByRole("button", { name: copyLabels["pt-BR"]["contact.copy"] })
    );

    expect(
      screen.queryByText(copyLabels["pt-BR"]["contact.copied"])
    ).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      copyLabels["pt-BR"]["contact.copyError"]
    );
    const address = screen.getByRole("textbox", {
      name: copyLabels["pt-BR"]["contact.copyAddress"],
    }) as HTMLInputElement;
    await user.tab();
    expect(address).toHaveFocus();
    expect(address).toHaveValue(SITE_EMAIL);
    expect(address.selectionStart).toBe(0);
    expect(address.selectionEnd).toBe(SITE_EMAIL.length);
  });
});
