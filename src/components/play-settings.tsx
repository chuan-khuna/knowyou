"use client";

import type { ReactNode } from "react";
import { SEED_CODE_LENGTH, randomSeed, seedCode } from "@/games/quiz";
import { pickEffect, rollEffect } from "@/lib/anime-fx";

/**
 * The intro's ตั้งค่า row, shared by the quiz and the daily: one card-stock
 * button per choice, the picked one pressed. Picking another throws three
 * ticks (`pickEffect`).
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
    <fieldset className="mt-8">
      <legend className="font-semibold">ตั้งค่า</legend>
      <div className="mt-3 grid gap-3" style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0, 1fr))` }}>
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className="stock num"
            aria-pressed={value === choice.value}
            onClick={(event) => {
              if (value !== choice.value) pickEffect(event.currentTarget);
              onChange(choice.value);
            }}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** The input in the same `.stepper` as `button`, for an effect that pops its value. */
export function fieldOf(button: Element): HTMLInputElement | null {
  return button.closest(".stepper")?.querySelector("input") ?? null;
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
        <button
          type="button"
          aria-label="สุ่มรหัส"
          title="สุ่มรหัส"
          onClick={(event) => {
            rollEffect(event.currentTarget, fieldOf(event.currentTarget));
            onChange(seedCode(randomSeed()));
          }}
        >
          <DiceIcon />
        </button>
      </div>
      <p id="seed-code-hint" className="mt-2 text-sm text-muted">
        {hint}
      </p>
    </div>
  );
}
