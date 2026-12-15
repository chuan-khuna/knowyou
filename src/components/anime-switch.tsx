"use client";

import type { ReactNode, Ref } from "react";
import { press, type SakugaToggleElement } from "@/lib/sakuga";

/**
 * An on/off switch, a `<sakuga-toggle>`: upstream's painted flip, a knob that
 * smears across, slams into the end and floods the track, with カチッ! painted
 * in. Every byou switch is one: เฉลยทุกข้อ, the theme, and sound. `label` is
 * its name for a screen reader.
 *
 * Inside a `<label>`, a tap on the label's text flips it: the label clicks the
 * host, and the host passes the click to the button inside. Before Sakuga has
 * defined the element, a tap flips it here.
 *
 * Every switch looks the same, so one with no text beside it, in the top
 * strip, takes an `icon` that says which it is: a label holding the icon and
 * the switch, so a tap on the icon flips it too.
 */
export function AnimeSwitch({
  label,
  checked,
  onChange,
  title,
  className,
  icon,
  ref,
}: {
  label: string;
  checked: boolean;
  /** The new state, and the switch, for a caller that draws from where it is. */
  onChange: (checked: boolean, el: SakugaToggleElement) => void;
  title?: string;
  className?: string;
  /** A small line icon, shown before the switch. */
  icon?: ReactNode;
  ref?: Ref<SakugaToggleElement>;
}) {
  const toggle = (
    <sakuga-toggle
      ref={ref}
      label={label}
      title={title}
      checked={checked}
      className={icon ? undefined : className}
      onChange={(event) => onChange(event.currentTarget.checked, event.currentTarget)}
      onClick={(event) => {
        const host = event.currentTarget;
        if (!customElements.get("sakuga-toggle")) onChange(!checked, host);
        // A click on the host itself, from a label, never reached the button inside.
        else if (event.nativeEvent.composedPath()[0] === host) press(host);
      }}
    />
  );
  if (!icon) return toggle;
  return (
    <label className={className ? `strip-switch ${className}` : "strip-switch"} title={title}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {icon}
      </svg>
      {toggle}
    </label>
  );
}
