"use client";

import { DailyScreen } from "@/components/daily-screen";
import { bleachDaily } from "@/games/bleach/daily";
import { createDaily } from "@/games/daily";

const daily = createDaily([bleachDaily]);
const SELECTION = [bleachDaily.id];

/** A client component, because the daily holds functions a server page can't pass down. */
export function AnimeDaily() {
  return <DailyScreen daily={daily} selection={SELECTION} />;
}
