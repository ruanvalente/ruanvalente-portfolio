"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

import { useLanguage } from "@/context/language-context";

const motionQuery = "(prefers-reduced-motion: no-preference)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const allowMotion = () => window.matchMedia(motionQuery).matches;
const staticOnServer = () => false;

function CopperStage({
  surface,
  state = "static",
}: {
  surface?: RefObject<HTMLDivElement | null>;
  state?: StudyState;
}) {
  return (
    <div className="relative h-32 sm:h-40">
      <Image
        src="/showcase-copper.svg"
        alt=""
        fill
        sizes="(max-width: 639px) 100vw, 720px"
        unoptimized
        className="object-contain p-1"
        data-study-poster=""
      />
      {surface && (
        <div
          ref={surface}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-surface-container-low"
          style={{ visibility: state === "ready" ? "visible" : "hidden" }}
          data-study-state={state}
        />
      )}
    </div>
  );
}

const toolButton =
  "min-h-11 rounded-sm px-1 text-label-sm font-semibold text-primary underline underline-offset-2";
const statusText = "mt-2 min-h-[2lh] text-label-sm text-muted-foreground";

type SceneHandle = ReturnType<
  typeof import("./showcase-study-scene").mountCopperStudy
>;
type StudyState = "static" | "loading" | "ready" | "unavailable";

function InteractiveCopper() {
  const { t } = useLanguage();
  const surface = useRef<HTMLDivElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const rotateButton = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const scene = useRef<SceneHandle | null>(null);
  const [state, setState] = useState<StudyState>("static");

  useEffect(() => () => request.current?.abort(), []);

  function showStatic(next: "static" | "unavailable") {
    if (document.activeElement === rotateButton.current) {
      toggleButton.current?.focus({ preventScroll: true });
    }
    request.current?.abort();
    request.current = null;
    scene.current = null;
    setState(next);
  }

  async function explore() {
    const host = surface.current;
    if (!host || request.current) return;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!context) {
      setState("unavailable");
      return;
    }

    const pending = new AbortController();
    const releaseContext = () =>
      context.getExtension("WEBGL_lose_context")?.loseContext();
    pending.signal.addEventListener("abort", releaseContext, { once: true });
    request.current = pending;
    setState("loading");

    try {
      const { mountCopperStudy } = await import("./showcase-study-scene");
      if (pending.signal.aborted) return;
      const model = mountCopperStudy(host, canvas, context, () =>
        showStatic("unavailable")
      );
      pending.signal.removeEventListener("abort", releaseContext);
      pending.signal.addEventListener("abort", model.dispose, { once: true });
      scene.current = model;
      setState("ready");
    } catch {
      if (!pending.signal.aborted) showStatic("unavailable");
    }
  }

  const showing3D = state === "ready";
  const loading = state === "loading";
  const status = {
    static: t("showcase.study.static"),
    loading: t("showcase.study.loading"),
    ready: t("showcase.study.ready"),
    unavailable: t("showcase.study.unavailable"),
  }[state];

  return (
    <>
      <CopperStage surface={surface} state={state} />
      <div className="px-3 pt-2 pb-2">
        <div className="grid grid-cols-2 items-center gap-2">
          <button
            type="button"
            aria-disabled={loading}
            ref={toggleButton}
            onClick={() => {
              if (showing3D) showStatic("static");
              else void explore();
            }}
            className={`${toolButton} justify-self-start`}
          >
            {t(showing3D ? "showcase.study.back" : "showcase.study.explore")}
          </button>
          {showing3D && (
            <button
              type="button"
              ref={rotateButton}
              onClick={() => scene.current?.rotate()}
              className={`${toolButton} justify-self-end`}
            >
              {t("showcase.study.rotate")}
            </button>
          )}
        </div>
        <p role="status" className={statusText}>
          {status}
        </p>
      </div>
    </>
  );
}

export function ShowcaseStudy() {
  const { t } = useLanguage();
  const interactive = useSyncExternalStore(
    subscribe,
    allowMotion,
    staticOnServer
  );

  return (
    <figure
      aria-label={t("showcase.study.label")}
      className="overflow-hidden border-t border-border/80 bg-surface-container-low"
      data-showcase-study=""
    >
      {interactive ? (
        <InteractiveCopper />
      ) : (
        <>
          <CopperStage />
          <div className="px-3 pt-2 pb-2">
            <div className="min-h-11" />
            <p className={statusText}>{t("showcase.study.static")}</p>
          </div>
        </>
      )}
    </figure>
  );
}
