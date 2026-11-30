import type { Gloss, PromptTerm } from "@/games/quiz";

/**
 * A foreign name's gloss as the quiz and the daily show it: the label with its
 * other Thai names, then its original and English names, and the terms a
 * prompt names as small cards under the prompt.
 */

/** A label and, when its gloss has other Thai names, those names in small muted text after it: โกคู โงกุน. */
export function NameWithAka({ label, gloss }: { label: string; gloss?: Gloss | undefined }) {
  const aka = gloss?.aka ?? [];
  return (
    <>
      {label}
      {aka.length > 0 ? <span className="aka">{aka.join(", ")}</span> : null}
    </>
  );
}

/** Two lines: the original name, `Romaji, 漢字` or `romanization, 한글`, then the English name. */
export function GlossLines({ gloss }: { gloss: Gloss }) {
  const [latin, native, lang] = "hangul" in gloss ? [gloss.romanization, gloss.hangul, "ko"] : [gloss.romaji, gloss.kanji, "ja"];
  return (
    <>
      <span lang={`${lang}-Latn`} className="block text-sm font-normal text-muted">
        {latin}, <span lang={lang}>{native}</span>
      </span>
      <span lang="en" className="block text-sm font-normal text-muted">
        {gloss.english}
      </span>
    </>
  );
}

/** The glossary terms a prompt names, such as แสงอุษา, one card each under the prompt. Nothing when it names none. */
export function TermNotes({ terms }: { terms: readonly PromptTerm[] }) {
  if (terms.length === 0) return null;
  return (
    <dl className="term-notes mt-3">
      {terms.map((term) => (
        <div key={term.label}>
          <dt>
            <NameWithAka label={term.label} gloss={term.gloss} />
          </dt>
          <dd>
            <GlossLines gloss={term.gloss} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
