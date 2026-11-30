"use client";

import { DailyScreen } from "@/components/daily-screen";
import { bleachDaily } from "@/games/bleach/daily";
import { createDaily } from "@/games/daily";
import { haikyuDaily } from "@/games/haikyu/daily";
import { kurokoNoBasketDaily } from "@/games/kuroko-no-basket/daily";
import { narutoDaily } from "@/games/naruto/daily";
import { princeOfTennisDaily } from "@/games/prince-of-tennis/daily";
import { rebornDaily } from "@/games/reborn/daily";
import { soloLevelingDaily } from "@/games/solo-leveling/daily";

/**
 * Every title the daily asks about, in the home page's order: all anime.
 * Adding a title is one entry here, once its open questions are merged.
 */
const daily = createDaily([bleachDaily, haikyuDaily, kurokoNoBasketDaily, narutoDaily, princeOfTennisDaily, rebornDaily, soloLevelingDaily]);

/** A client component, because the daily holds functions a server page can't pass down. */
export function AnimeDaily() {
  return <DailyScreen daily={daily} />;
}
