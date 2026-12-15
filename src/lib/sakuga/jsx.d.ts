import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { SakugaButtonElement } from "@/lib/sakuga";

/** A Sakuga element as JSX: the HTML attributes every element takes, plus its own. */
type Host<E extends HTMLElement, Own> = DetailedHTMLProps<HTMLAttributes<E>, E> & Own;

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      /** Upstream button/README.md. The text inside is the label; `variant="secondary"` is the light reaction. */
      "sakuga-button": Host<SakugaButtonElement, { variant?: "secondary"; type?: "button" | "submit"; disabled?: boolean }>;
      /** Upstream radio/README.md. The choices are `<option>`s inside it, read once when it is defined. */
      "sakuga-radio": Host<HTMLElement, { label: string; value?: string | number; disabled?: boolean }>;
    }
  }
}
