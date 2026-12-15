"use client";

import type { CSSProperties, ReactNode } from "react";
import { SEED_CODE_LENGTH, randomSeed, seedCode } from "@/games/quiz";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * The intro's ตั้งค่า row, shared by the quiz and the daily: a
 * `<sakuga-radio>`, one card-stock pill per choice in a row, the picked one
 * with a filled dot. The arrow keys move the pick; picking throws upstream's
 * radio reaction with ป๊อก.
 */
export function SettingPicker<T extends string | number>({
  choices,
  value,
  onChange,
}: {
  choices: readonly { readonly value: T; readonly label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="mt-8">
      <p className="font-semibold" aria-hidden="true">
        ตั้งค่า
      </p>
      <sakuga-radio
        label="ตั้งค่า"
        value={String(value)}
        // React 19 passes onChange to the element's own change event, which carries its picked value as a string.
        onChange={(event) => {
          const picked = choices.find((choice) => String(choice.value) === (event.currentTarget as HTMLElement & { value: string }).value);
          if (picked) onChange(picked.value);
        }}
        // Until its file has loaded, the element is plain markup: a tap on a choice picks it here.
        onClick={(event) => {
          if (customElements.get("sakuga-radio")) return;
          const tapped = (event.target as Element).closest("option")?.value;
          const picked = choices.find((choice) => String(choice.value) === tapped);
          if (picked) onChange(picked.value);
        }}
        className="mt-3"
        style={{ "--choices": choices.length } as CSSProperties}
      >
        {choices.map((choice) => (
          <option key={choice.value} value={String(choice.value)} data-picked={choice.value === value || undefined}>
            {choice.label}
          </option>
        ))}
      </sakuga-radio>
    </div>
  );
}

/** The input in the same `.stepper` as `button`, for a press that pops its value. */
export function fieldOf(button: Element): HTMLInputElement | null {
  return button.closest(".stepper")?.querySelector("input") ?? null;
}

/** A field's value changing under a press: it pops a size up and springs back. */
export function popValue(field: Element | null): void {
  if (!field || matchMedia(REDUCED_MOTION).matches) return;
  field.animate([{ scale: "1" }, { scale: "1.22", offset: 0.3 }, { scale: "0.96", offset: 0.65 }, { scale: "1" }], { duration: 300, easing: "ease-out" });
}

/** A die showing five, for the seed code field's random button. */
function DiceIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="3" y="3" width="14" height="14" rx="3.5" />
      <circle cx="7.25" cy="7.25" r="1" fill="currentColor" stroke="none" />
      <circle cx="12.75" cy="7.25" r="1" fill="currentColor" stroke="none" />
      <circle cx="10" cy="10" r="1" fill="currentColor" stroke="none" />
      <circle cx="7.25" cy="12.75" r="1" fill="currentColor" stroke="none" />
      <circle cx="12.75" cy="12.75" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** The die tumbling a full turn as it rolls a new code. */
function tumble(die: Element | null): void {
  if (!die || matchMedia(REDUCED_MOTION).matches) return;
  die.animate(
    [{ rotate: "0deg", scale: "1" }, { rotate: "200deg", scale: "1.3", offset: 0.5 }, { rotate: "380deg", scale: "0.9", offset: 0.8 }, { rotate: "360deg", scale: "1" }],
    { duration: 420, easing: "ease-out" },
  );
}

/**
 * ขั้นสูง's seed code: up to 6 letters or digits, uppercased as typed, with
 * any other character dropped, and a dice button (สุ่มรหัส) that fills in a
 * random code. `placeholder` and `hint` say what an empty field means.
 */
export function SeedCodeField({
  text,
  onChange,
  placeholder,
  hint,
}: {
  text: string;
  onChange: (text: string) => void;
  placeholder: string;
  hint: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor="seed-code-field" className="block font-semibold">
        รหัสชุดคำถาม
      </label>
      <div className="stepper seed-input mt-3">
        <input
          id="seed-code-field"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={SEED_CODE_LENGTH}
          placeholder={placeholder}
          value={text}
          onChange={(event) => onChange(event.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, SEED_CODE_LENGTH))}
          aria-describedby="seed-code-hint"
          className="seed-code uppercase"
        />
        <sakuga-button
          variant="secondary"
          className="sk-step"
          title="สุ่มรหัส"
          onClick={(event) => {
            popValue(fieldOf(event.currentTarget));
            tumble(event.currentTarget.querySelector("svg"));
            onChange(seedCode(randomSeed()));
          }}
        >
          <DiceIcon />
          <span className="sr-only">สุ่มรหัส</span>
        </sakuga-button>
      </div>
      <p id="seed-code-hint" className="mt-2 text-sm text-muted">
        {hint}
      </p>
    </div>
  );
}
