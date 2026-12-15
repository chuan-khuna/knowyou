"use client";

import { useEffect } from "react";
import { loadSakuga } from "@/lib/sakuga";

/** Loads Sakuga VFX once the page has hydrated (`@/lib/sakuga`). Renders nothing. */
export function SakugaLoader() {
  useEffect(() => {
    void loadSakuga();
  }, []);
  return null;
}
