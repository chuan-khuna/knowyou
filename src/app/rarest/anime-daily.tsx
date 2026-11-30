"use client";

import { DailyScreen } from "@/components/daily-screen";
import { animeDaily } from "@/games/anime-daily";

/** A client component, because the daily holds functions a server page can't pass down. */
export function AnimeDaily() {
  return <DailyScreen daily={animeDaily} />;
}
