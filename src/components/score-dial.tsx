"use client";

import { useEffect, useState } from "react";
import { afterLanding, landingDue } from "@/lib/sakuga";

/** How long the needle runs hot after its sweep before it rests, so nothing loops on a result. */
const HOT_MS = 1000;

/**
 * A score out of a total on a result, as a read-only `<sakuga-dial>`: the
 * needle stands at score ÷ total of the way round, and the readout says
 * "7/20". When the result is landing, the needle waits at zero and sweeps up
 * once the card has slammed down, with the dial's own escalation, then rests.
 * A result restored after a refresh, or with reduced motion, shows the needle
 * in place. Before Sakuga loads it shows the score as text.
 */
export function ScoreDial({ score, total, className }: { score: number; total: number; className?: string }) {
  const target = total > 0 ? (2 * score) / total : 0;
  // Read once, while the first render runs and before the card's landing claims it.
  const [sweeps] = useState(landingDue);
  const [value, setValue] = useState(sweeps ? 0 : target);
  const [still, setStill] = useState(!sweeps);

  useEffect(() => {
    if (!sweeps) return;
    let live = true;
    let rest = 0;
    void afterLanding().then(() => {
      if (!live) return;
      setValue(target);
      rest = window.setTimeout(() => setStill(true), HOT_MS);
    });
    return () => {
      live = false;
      clearTimeout(rest);
    };
  }, [sweeps, target]);

  return (
    <sakuga-dial
      readonly
      still={still || undefined}
      label={`คะแนน ${score} จาก ${total}`}
      readout={`${score}/${total}`}
      value={value}
      className={className}
    >
      {score}/{total}
    </sakuga-dial>
  );
}
