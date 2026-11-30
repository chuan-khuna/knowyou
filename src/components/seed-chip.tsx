import { useEffect, useRef, useState } from "react";
import { copyEffect } from "@/lib/anime-fx";
import { sound } from "@/lib/sound";

/**
 * A play's seed code as a chip that copies it. Double-click, or Enter when
 * focused, copies it; with `tap`, a single press does, as on a result. The
 * chip says คัดลอกแล้ว for 1.5 s, announced politely, and throws a small drawn
 * flourish (`copyEffect`). Where the clipboard is missing or blocked, the
 * code is selected instead, ready to copy by hand.
 */
export function SeedChip({
  code,
  link,
  tap = false,
  className = "",
}: {
  code: string;
  /** A share link to copy in place of the bare code, as on the quiz result. */
  link?: string;
  /** Copy on a single press (a tap, a click, Enter or Space). */
  tap?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  const select = () => {
    if (codeRef.current) getSelection()?.selectAllChildren(codeRef.current);
  };
  const copy = (chip: HTMLElement) => {
    if (!navigator.clipboard) return select();
    navigator.clipboard.writeText(link ?? code).then(() => {
      setCopied(true);
      sound.copy();
      copyEffect(chip);
    }, select);
  };
  const done = link ? "คัดลอกลิงก์แล้ว" : "คัดลอกแล้ว";
  const title = link
    ? "ดับเบิลคลิกเพื่อคัดลอกลิงก์ ส่งให้เพื่อนเล่นชุดเดียวกัน"
    : tap
      ? "กดเพื่อคัดลอกรหัส"
      : "ดับเบิลคลิกเพื่อคัดลอกรหัส ใส่รหัสนี้และจำนวนข้อเท่ากันเพื่อเล่นชุดเดียวกัน";
  return (
    <button
      type="button"
      className={`seed-chip ${className}`}
      title={title}
      aria-label={`รหัสชุดคำถาม ${code} ${tap ? "กด" : "กด Enter "}เพื่อคัดลอก${link ? "ลิงก์" : ""}`}
      data-copied={copied || undefined}
      onClick={tap ? (event) => copy(event.currentTarget) : undefined}
      onDoubleClick={tap ? undefined : (event) => copy(event.currentTarget)}
      onKeyDown={
        tap
          ? undefined
          : (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                copy(event.currentTarget);
              }
            }
      }
    >
      <span className="seed-chip-label">{copied ? done : "รหัส"}</span>
      <span ref={codeRef} className="seed-code">
        {code}
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? done : ""}
      </span>
    </button>
  );
}
