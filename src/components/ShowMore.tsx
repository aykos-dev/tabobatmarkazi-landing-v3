"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";

interface ShowMoreProps {
  /** One `<li>` per entry, in display order. */
  items: ReactNode[];
  /** How many show before the button. */
  initial?: number;
  className?: string;
  /** Button text while collapsed, e.g. "Yana 25 ta xizmat". */
  moreLabel: string;
  lessLabel: string;
}

/** An ordered list that shows its first entries and reveals the rest on request. */
export function ShowMore({ items, initial = 5, className, moreLabel, lessLabel }: ShowMoreProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const hidden = items.length - initial;

  function toggle() {
    const next = !open;
    setOpen(next);
    // Keyboard and screen-reader users land on the first newly shown entry.
    if (next) {
      window.requestAnimationFrame(() =>
        listRef.current?.children[initial]?.querySelector<HTMLElement>("a, button")?.focus(),
      );
    }
  }

  return (
    <>
      <ol ref={listRef} id={listId} className={className}>
        {open || hidden <= 0 ? items : items.slice(0, initial)}
      </ol>
      {hidden > 0 && (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={listId}
          className="mt-4 inline-flex h-12 items-center gap-2 font-bold underline-offset-4 hover:underline"
        >
          {open ? lessLabel : moreLabel}
          {open ? (
            <ChevronUp aria-hidden className="size-5" strokeWidth={2.5} />
          ) : (
            <ChevronDown aria-hidden className="size-5" strokeWidth={2.5} />
          )}
        </button>
      )}
    </>
  );
}
