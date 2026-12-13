import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import source from "@/content/profile.json";
import { parseProfileContent } from "@/lib/profile-content";

import { ProfileEditor } from "./profile-editor";
import { ProfilePublish } from "./profile-publish";

const baseSha = "a".repeat(40);
const revision = "b".repeat(36);
const initial = {
  profile: parseProfileContent(source),
  revision: null,
  baseSha,
  portrait: null,
};

afterEach(() => vi.unstubAllGlobals());

it("edits and saves both languages privately, with a preview tied to the server revision", async () => {
  const user = userEvent.setup();
  const edited = structuredClone(source);
  edited.translations["pt-BR"].role = "QA fictício";
  edited.translations.en.role = "Synthetic role";
  const fetch = vi
    .fn()
    .mockResolvedValue(
      Response.json({ ...initial, profile: edited, revision })
    );
  vi.stubGlobal("fetch", fetch);

  render(<ProfileEditor initial={initial} />);
  const title = () => screen.getByLabelText("Título profissional");
  await user.clear(title());
  await user.type(title(), "QA fictício");
  await user.click(screen.getByRole("radio", { name: /^EN/ }));
  await user.clear(title());
  await user.type(title(), "Synthetic role");
  await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));

  expect(await screen.findByRole("link", { name: /Prévia/ })).toHaveAttribute(
    "href",
    `/admin/perfil/previa?revision=${revision}&lang=en`
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    "Rascunho privado salvo"
  );
  const body = fetch.mock.calls[0][1].body as FormData;
  expect(JSON.parse(String(body.get("translations")))).toEqual(
    edited.translations
  );
});

it("keeps the current form values after a conflict", async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(Response.json({ status: "conflict" }, { status: 409 }))
  );
  render(<ProfileEditor initial={initial} />);
  await user.type(screen.getByLabelText("Título profissional"), " com QA");
  await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Seu texto foi mantido/
  );
  expect(screen.getByLabelText("Título profissional")).toHaveValue(
    "Engenheiro de Software com QA"
  );
});

it("requires explicit confirmation before requesting a public PR from the private preview", async () => {
  const user = userEvent.setup();
  const fetch = vi
    .fn()
    .mockResolvedValue(Response.json({ status: "opened", number: 71 }));
  vi.stubGlobal("fetch", fetch);
  render(<ProfilePublish version={{ baseSha, revision }} enabled valid />);
  expect(
    screen.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
  await user.click(screen.getByRole("checkbox", { name: /Conferi a foto/ }));
  await user.click(
    screen.getByRole("button", { name: "Criar PR para revisão" })
  );
  expect(
    await screen.findByRole("link", { name: /Abrir PR #71/ })
  ).toHaveAttribute(
    "href",
    "https://github.com/ruanvalente/ruanvalente-portfolio/pull/71"
  );
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
    baseSha,
    revision,
    confirmed: true,
  });
});
