import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TRANSLATIONS } from "@/constants/translations";
import { createTranslator } from "@/lib/i18n";
import { ExperiencesSection } from "@/components/shared/experiences-section";

const configMocks = vi.hoisted(() => ({
  experiences: undefined as
    | Array<{
        title: string;
        company: string;
        period: string;
        description: string;
        technologies: string[];
      }>
    | undefined,
}));

vi.mock("@/constants/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/constants/config")>();
  return {
    ...actual,
    get EXPERIENCES() {
      return configMocks.experiences ?? actual.EXPERIENCES;
    },
  };
});

afterEach(() => {
  configMocks.experiences = undefined;
});

function mockExperiences(count: number) {
  configMocks.experiences = Array.from({ length: count }, (_, index) => ({
    title: `Job ${index}`,
    company: `Company ${index}`,
    period: `Period ${index}`,
    description: `Description ${index}`,
    technologies: [`Tech ${index}`],
  }));
}

describe("ExperiencesSection", () => {
  it("renders all four jobs in English", () => {
    render(<ExperiencesSection t={createTranslator("en")} lang="en" />);
    expect(screen.getByText("Frontend Mid-Level")).toBeInTheDocument();
    expect(screen.getByText("Frontend Developer II")).toBeInTheDocument();
    expect(screen.getByText("Frontend Developer JR")).toBeInTheDocument();
    expect(screen.getByText("Junior Frontend Developer")).toBeInTheDocument();
  });

  it("renders all four jobs in Portuguese", () => {
    render(<ExperiencesSection t={createTranslator("pt-BR")} lang="pt-BR" />);
    expect(screen.getByText("Frontend Pleno")).toBeInTheDocument();
    expect(screen.getByText("Desenvolvedor Frontend II")).toBeInTheDocument();
    expect(
      screen.getByText("Desenvolvedor Web FrontEnd JR")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Desenvolvedor Frontend Júnior")
    ).toBeInTheDocument();
  });

  it("falls back to the other language when a translation is missing", () => {
    const key = "experience.job1.title";
    const ptBr = TRANSLATIONS["pt-BR"] as Record<string, string>;
    const original = ptBr[key];
    delete ptBr[key];
    try {
      render(<ExperiencesSection t={createTranslator("pt-BR")} lang="pt-BR" />);
      expect(document.body.textContent).not.toContain(key);
      expect(screen.getByText("Frontend Developer II")).toBeInTheDocument();
      expect(screen.getByText("CELK Sistemas")).toBeInTheDocument();
    } finally {
      ptBr[key] = original;
    }
  });

  it("groups three experiences as 2+1 with a single header", () => {
    mockExperiences(3);
    const { container } = render(
      <ExperiencesSection t={createTranslator("en")} lang="en" />
    );

    const rows = container.querySelectorAll("ol[data-ui='career-path']");
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelectorAll(":scope > li")).toHaveLength(2);
    expect(rows[1].querySelectorAll(":scope > li")).toHaveLength(1);
    expect(container.querySelectorAll("header")).toHaveLength(1);
    expect(screen.getByText("Frontend Mid-Level")).toBeInTheDocument();
    expect(screen.getByText("Frontend Developer JR")).toBeInTheDocument();
  });

  it("groups five experiences as 2+2+1 with a single header", () => {
    mockExperiences(5);
    const { container } = render(
      <ExperiencesSection t={createTranslator("en")} lang="en" />
    );

    const rows = container.querySelectorAll("ol[data-ui='career-path']");
    expect(rows).toHaveLength(3);
    expect(rows[0].querySelectorAll(":scope > li")).toHaveLength(2);
    expect(rows[1].querySelectorAll(":scope > li")).toHaveLength(2);
    expect(rows[2].querySelectorAll(":scope > li")).toHaveLength(1);
    expect(container.querySelectorAll("header")).toHaveLength(1);
    expect(screen.getByText("Job 4")).toBeInTheDocument();
  });
});
