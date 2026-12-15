"use client";

import { flushSync } from "react-dom";
import { AnimeSwitch } from "@/components/anime-switch";
import { setTheme, useTheme } from "@/lib/theme";

const REVEAL_MS = 500;

/**
 * The top strip's light/dark switch, an `AnimeSwitch` with a moon: on is dark.
 * The choice is kept in localStorage. `className` is for hiding it on a
 * crowded strip.
 *
 * As the switch plays its flip, the new theme is revealed as a circle growing
 * from the switch, through a view transition. With reduced motion, or without
 * view transitions, the theme changes at once.
 */
export function ThemeToggle({ className }: { className?: string }) {
  return (
    <AnimeSwitch
      label="โหมดมืด"
      title="โหมดมืด"
      checked={useTheme() === "dark"}
      className={className}
      icon={<path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z" />}
      onChange={(dark, el) => {
        const change = () => setTheme(dark ? "dark" : "light");
        if (matchMedia("(prefers-reduced-motion: reduce)").matches || !document.startViewTransition) return change();
        const box = el.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const transition = document.startViewTransition(() => flushSync(change));
        transition.ready.then(
          () => {
            // The new page is live under its snapshot, so the switch keeps playing inside the circle as it grows.
            document.documentElement.animate(
              { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
              { duration: REVEAL_MS, easing: "ease-out", pseudoElement: "::view-transition-new(root)" },
            );
          },
          // A quicker flip skipped this transition; its own reveal shows the theme.
          () => {},
        );
      }}
    />
  );
}
