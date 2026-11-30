/**
 * The anime daily that /rarest plays: every title with open questions, in the
 * home page's order, and the daily's mixed questions. Adding a title is one
 * entry in ANIME_DAILY_TITLES, once its open questions are merged.
 */

import { bleachDaily } from "@/games/bleach/daily";
import { createDaily, mixedQuestions, type DailyTitle } from "@/games/daily";
import { dragonBallDaily } from "@/games/dragon-ball/daily";
import { haikyuDaily } from "@/games/haikyu/daily";
import { kurokoNoBasketDaily } from "@/games/kuroko-no-basket/daily";
import { narutoDaily } from "@/games/naruto/daily";
import { princeOfTennisDaily } from "@/games/prince-of-tennis/daily";
import { rebornDaily } from "@/games/reborn/daily";
import { soloLevelingDaily } from "@/games/solo-leveling/daily";

/** All anime: the titles a mixed question's answers may come from. */
export const ANIME_DAILY_TITLES: readonly DailyTitle[] = [
  bleachDaily,
  dragonBallDaily,
  haikyuDaily,
  kurokoNoBasketDaily,
  narutoDaily,
  princeOfTennisDaily,
  rebornDaily,
  soloLevelingDaily,
];

export const animeDaily = createDaily(ANIME_DAILY_TITLES, mixedQuestions(ANIME_DAILY_TITLES));
