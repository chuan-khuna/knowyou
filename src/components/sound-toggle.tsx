"use client";

import { AnimeSwitch } from "@/components/anime-switch";
import { setSoundOn, useSoundOn } from "@/lib/sound";

/** The top strip's mute switch, an `AnimeSwitch` with a speaker: on plays the UI sounds. The choice is kept in localStorage. */
export function SoundToggle() {
  return (
    <AnimeSwitch
      label="เสียง"
      title="เสียง"
      checked={useSoundOn()}
      onChange={setSoundOn}
      icon={<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5zM16 9a5 5 0 0 1 0 6M19.4 18.4a9 9 0 0 0 0-12.7" />}
    />
  );
}
