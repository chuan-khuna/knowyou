import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { SakugaButtonElement, SakugaDialElement, SakugaStepperElement, SakugaToggleElement } from "@/lib/sakuga";

/** A Sakuga element as JSX: the HTML attributes every element takes, plus its own. */
type Host<E extends HTMLElement, Own> = DetailedHTMLProps<HTMLAttributes<E>, E> & Own;

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      /** Upstream button/README.md. The text inside is the label; `variant="secondary"` is the light reaction. */
      "sakuga-button": Host<SakugaButtonElement, { variant?: "secondary"; disabled?: boolean }>;
      /** Upstream radio/README.md. The choices are `<option>`s inside it, read once when it is defined. */
      "sakuga-radio": Host<HTMLElement, { label: string; value?: string | number; disabled?: boolean }>;
      /** Upstream toggle/README.md, a switch of painted frames. `label` is its name; `change` fires on a flip. */
      "sakuga-toggle": Host<SakugaToggleElement, { label: string; checked?: boolean; disabled?: boolean }>;
      /**
       * Upstream stepper/README.md, patched by scripts/vendor-sakuga.ts: `label` names the spinbutton,
       * `decrease-label` and `increase-label` its caps. Give `min` and `max` before `value`: React sets
       * them in order, and the value is clamped to the range as it is set.
       */
      "sakuga-stepper": Host<SakugaStepperElement, { label: string; "decrease-label"?: string; "increase-label"?: string; min?: number; max?: number; value?: number }>;
      /**
       * Upstream dial/README.md, patched by scripts/vendor-sakuga.ts: `readonly` shows a value, `label`
       * names it, `readout` is its text, and `still` draws no effects. A `value` given before it is set
       * up places the needle; a later one sweeps it there.
       */
      "sakuga-dial": Host<SakugaDialElement, { readonly?: boolean; still?: boolean; label?: string; readout?: string; value?: number }>;
    }
  }
}
