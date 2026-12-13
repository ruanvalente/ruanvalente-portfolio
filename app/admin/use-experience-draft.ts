import { useRef, useState } from "react";

import {
  DRAFT_ENDPOINT,
  type DraftSnapshot,
  type DraftWrite,
} from "@/lib/admin/draft/contract";
import {
  moveExperience,
  newExperience,
  normalizeExperienceDraft,
  type Direction,
  type ExperienceEntry,
} from "./experiences/experience-edits";

export type DraftFailure =
  "invalid" | "unauthorized" | "conflict" | "unavailable";

const failureByStatus: Partial<Record<number, DraftFailure>> = {
  400: "invalid",
  401: "unauthorized",
  409: "conflict",
};

type RequestState = "idle" | "pending" | DraftFailure;
type DraftContent = DraftSnapshot["content"];

type Workspace = {
  snapshot: DraftSnapshot;
  content: DraftContent;
  selectedId: string;
};

async function fetchDraft(change?: DraftWrite) {
  const options: RequestInit = { cache: "no-store" };

  if (change) {
    options.method = "PUT";
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(change);
  }

  try {
    const response = await fetch(DRAFT_ENDPOINT, options);
    if (!response.ok) {
      return { failure: failureByStatus[response.status] ?? "unavailable" };
    }

    return { snapshot: (await response.json()) as DraftSnapshot };
  } catch {
    return { failure: "unavailable" } as const;
  }
}

function openWorkspace(
  snapshot: DraftSnapshot,
  previousId?: string
): Workspace {
  const { content } = snapshot;
  const previous = content.experiences.find(({ id }) => id === previousId);

  return {
    snapshot,
    content,
    selectedId: previous?.id ?? content.experiences[0]?.id ?? "",
  };
}

export function useExperienceDraft() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [requestState, setRequestState] = useState<RequestState>("idle");
  const inFlight = useRef(false);

  const pending = requestState === "pending";
  const failure = requestState === "idle" || pending ? null : requestState;
  const unsaved = Boolean(
    workspace &&
    JSON.stringify(workspace.content) !==
      JSON.stringify(workspace.snapshot.content)
  );

  async function request(change?: DraftWrite) {
    if (inFlight.current) return;
    inFlight.current = true;
    setRequestState("pending");
    const result = await fetchDraft(change);
    inFlight.current = false;

    if (result.failure) {
      setRequestState(result.failure);
      return;
    }

    setWorkspace((previous) =>
      openWorkspace(result.snapshot, previous?.selectedId)
    );
    setRequestState("idle");
  }

  function selectExperience(selectedId: string) {
    setWorkspace((previous) => previous && { ...previous, selectedId });
  }

  function edit(update: (previous: Workspace) => Workspace) {
    if (inFlight.current) return;
    setWorkspace((previous) => previous && update(previous));
  }

  function changeExperience(entry: ExperienceEntry) {
    edit((previous) => ({
      ...previous,
      content: {
        ...previous.content,
        experiences: previous.content.experiences.map((item) =>
          item.id === entry.id ? entry : item
        ),
      },
    }));
  }

  function addExperience() {
    const entry = newExperience(crypto.randomUUID());
    edit((previous) => ({
      ...previous,
      selectedId: entry.id,
      content: {
        ...previous.content,
        experiences: [...previous.content.experiences, entry],
      },
    }));
  }

  function removeExperience(id: string) {
    edit((previous) => {
      const experiences = previous.content.experiences.filter(
        (entry) => entry.id !== id
      );
      return {
        ...previous,
        selectedId: experiences[0]?.id ?? "",
        content: { ...previous.content, experiences },
      };
    });
  }

  function reorder(id: string, direction: Direction) {
    edit((previous) => {
      const existing = previous.content.experiences;
      const experiences = moveExperience(existing, id, direction);
      if (experiences === existing) return previous;
      return { ...previous, content: { ...previous.content, experiences } };
    });
  }

  function write(operation: DraftWrite["operation"]) {
    if (!workspace) return;

    const { revision, baseSha } = workspace.snapshot;
    const version = { revision, baseSha };
    const change: DraftWrite =
      operation === "save"
        ? {
            ...version,
            operation,
            content: normalizeExperienceDraft(workspace.content),
          }
        : { ...version, operation };

    void request(change);
  }

  return {
    workspace,
    pending,
    failure,
    unsaved,
    selectExperience,
    changeExperience,
    addExperience,
    removeExperience,
    reorder,
    load: () => void request(),
    save: () => write("save"),
    discard: () => write("discard"),
  };
}
