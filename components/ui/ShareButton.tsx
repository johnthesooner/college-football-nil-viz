"use client";

import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";
import type { Share } from "@/lib/share";

/**
 * Opens the phone's own share menu, or copies the text and link on a computer. The words are shown
 * first, so nobody posts something they haven't read.
 */
export function ShareButton({ share, label }: { share: Share; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 4000);
    return () => clearTimeout(timer);
  }, [state]);

  async function send() {
    const url = window.location.origin + share.path;
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ text: share.text, url });
        return;
      } catch (error) {
        // Closing the menu is a choice, not a failure.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${share.text}\n${url}`);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  const Icon = state === "copied" ? Check : Share2;
  return (
    <div className="max-w-md">
      <p className="whitespace-pre-line rounded border-l-4 border-accent bg-surface-2 px-4 py-3 text-sm leading-relaxed text-text-primary">
        {share.text}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={send}
          className="inline-flex items-center gap-2 rounded bg-accent px-5 py-2.5 text-sm font-bold text-background transition-colors hover:bg-accent/85"
        >
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </button>
        <span aria-live="polite" className="text-sm text-text-secondary">
          {state === "copied" && "Copied with a link. Paste it anywhere."}
          {state === "failed" && "Your browser blocked copying. Select the text above instead."}
        </span>
      </div>
    </div>
  );
}
