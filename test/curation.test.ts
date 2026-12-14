import { describe, expect, it } from "vitest";

import {
  displayedProjects,
  isProjectLink,
  parseProjectCatalog,
  ProjectCatalogError,
  publishableProjects,
} from "@/lib/project-catalog";
import { readPublishedProjects } from "@/lib/published-projects";
import { projectCatalogFixture } from "@/test/fixtures/project-catalog";

describe("project curation", () => {
  it("renders every visible project once, and only publishes published-safe content", () => {
    const catalog = readPublishedProjects();
    expect(parseProjectCatalog(catalog)).toEqual(catalog);
    const { regular, featured } = displayedProjects(catalog);
    const ids = [...regular, ...featured].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(
      catalog.projects
        .filter((row) => !row.hidden)
        .map(({ id }) => id)
        .sort()
    );
  });

  it("hides a project everywhere and keeps the chosen showcase order", () => {
    const catalog = projectCatalogFixture();
    catalog.projects.find(({ id }) => id === "ninho")!.hidden = true;
    catalog.featured.reverse();
    const { featured, regular } = displayedProjects(catalog);
    expect([...featured, ...regular].map(({ id }) => id)).not.toContain(
      "ninho"
    );
    expect(featured.map(({ id }) => id)).toEqual(
      catalog.featured.filter((id) => id !== "ninho")
    );
  });

  it("rejects unknown models, dangling highlights and duplicate stable IDs", () => {
    const unknown = projectCatalogFixture();
    expect(() =>
      parseProjectCatalog({
        ...unknown,
        projects: [{ ...unknown.projects[0], mock: "unknown" }],
      })
    ).toThrow(ProjectCatalogError);
    expect(() =>
      parseProjectCatalog({ ...unknown, featured: ["not-found"] })
    ).toThrow(ProjectCatalogError);
    expect(() =>
      parseProjectCatalog({ ...unknown, featured: ["book-challenge"] })
    ).toThrow(ProjectCatalogError);
    expect(() =>
      parseProjectCatalog({
        ...unknown,
        projects: [...unknown.projects, unknown.projects[0]],
      })
    ).toThrow(ProjectCatalogError);
  });

  it("retains incomplete translations as drafts without allowing publication", () => {
    const catalog = projectCatalogFixture();
    catalog.projects[0].translations.en.description = "";
    expect(publishableProjects(parseProjectCatalog(catalog, true))).toBe(false);
    expect(() => parseProjectCatalog(catalog)).toThrow(
      "Complete os dois idiomas"
    );
  });

  it.each([
    ["javascript:example", "demo"],
    ["http://example.com/demo", "demo"],
    ["https://localhost/demo", "demo"],
    ["https://name:pw@example.com/demo", "demo"],
    ["https://github.com.example.com/owner/repo", "repository"],
    ["https://github.com/owner/repo/issues", "repository"],
  ] as const)("rejects an invalid %s link", (url, kind) => {
    expect(isProjectLink(url, kind)).toBe(false);
    const c = projectCatalogFixture();
    c.projects[0].links = [{ href: url, kind }];
    expect(() => parseProjectCatalog(c, true)).toThrow(ProjectCatalogError);
  });
});
