"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import {
  MIN_QUESTIONS_PER_PLAY,
  QUESTIONS_PER_PLAY,
  SEED_CODE_LENGTH,
  encodeQuizRecord,
  quizRecordKey,
  randomSeed,
  readShareQuery,
  restoreAskedAt,
  restoreQuiz,
  seedCode,
  seedFromCode,
  shareQuery,
  type AnsweredQuizQuestion,
  type FinishedQuizPlay,
  type Quiz,
  type QuizCard,
  type QuizOption,
  type QuizPlay,
  type Tier,
} from "@/games/quiz";
import { setRevealOn, useRevealOn } from "@/lib/quiz-reveal";
import { answerEffect, expectLanding, finishEffect, nextEffect, pressPoint, startEffect, stepEffect, warmEffects } from "@/lib/anime-fx";
import { sound } from "@/lib/sound";
import { AdsCafe, AdsFigure, AdsManga, AdsRamen, AdsSketchbook } from "@/components/ads";
import { BigButton, optionButton, PlayAgainBar, Shell, type Press } from "@/components/play-screen";
import { ResultHeading } from "@/components/result-heading";
import { GlossLines, NameWithAka, TermNotes } from "@/components/glosses";
import { AnimeSwitch } from "@/components/anime-switch";
import { SeedCodeField, SettingPicker, fieldOf } from "@/components/play-settings";
import { SeedChip } from "@/components/seed-chip";
import { QuestionTimer } from "@/components/question-timer";

interface QuizScreenProps {
  readonly quiz: Quiz;
  readonly title: string;
  /** The lines under the title on the intro screen. */
  readonly intro: ReactNode;
}

const TIER_LABELS: Record<Tier, string> = {
  easy: "ง่าย",
  medium: "ปานกลาง",
  hard: "ยาก",
  "very-hard": "ยากมาก",
};

/**
 * `seen` counts the answers the player has moved past. While the reveal
 * switch is on and `seen` trails the play's answer log, the last answer is on
 * show with its right or wrong. `askedAt` is when the clock of a timed quiz's
 * question on screen started; it is null while no clock runs: on an untimed
 * quiz, during a reveal, and on the result.
 */
type Screen =
  | { readonly kind: "checking" }
  | { readonly kind: "intro" }
  | { readonly kind: "playing"; readonly play: QuizPlay; readonly seen: number; readonly askedAt: number | null };

/** How often a running clock redraws. */
const TICK_MS = 200;

/** The intro's choice: one of the preset counts, or ขั้นสูง with its own count and seed code. */
const PRESET_COUNTS = [QUESTIONS_PER_PLAY, 30] as const;
type Setting = (typeof PRESET_COUNTS)[number] | "advanced";

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be full or blocked; the play still works, it just won't survive a refresh.
  }
}

/**
 * The screen every quiz title shares: intro with the count and the reveal
 * switch, one question at a time, then the score, the fan title and every
 * answer. With the reveal switch on, each answer shows its right or wrong
 * before the next question; with it off, nothing says until the result. On a
 * timed quiz each question's clock runs out into a timeout, which counts as
 * wrong. A play with at least one answer is kept in localStorage under the
 * title's key until the player starts again, so a refresh doesn't lose it, nor
 * the time a question has already used.
 */
export function QuizScreen({ quiz, title, intro }: QuizScreenProps) {
  const [screen, setScreen] = useState<Screen>({ kind: "checking" });
  const [now, setNow] = useState(0);
  const [setting, setSetting] = useState<Setting>(QUESTIONS_PER_PLAY);
  const [countText, setCountText] = useState(String(QUESTIONS_PER_PLAY));
  const [codeText, setCodeText] = useState("");
  const revealOn = useRevealOn();
  const storageKey = quizRecordKey(quiz);

  // A preset is a count with a random seed; ขั้นสูง takes both from its fields.
  const advanced = setting === "advanced";
  const count = advanced ? Number(countText) : setting;
  const countValid = !advanced || (countText !== "" && Number.isInteger(count) && count >= MIN_QUESTIONS_PER_PLAY && count <= quiz.size);

  /** The clock for `play` from `at`, when the quiz is timed and a question is on screen. */
  const clockFrom = useCallback(
    (play: QuizPlay, at: number) => (quiz.questionMs !== undefined && play.phase === "asking" ? at : null),
    [quiz],
  );

  useEffect(() => {
    const shared = readShareQuery(window.location.search);
    if (shared !== null) {
      // Drop the query, so a refresh mid-play restores the play instead of reopening the link.
      window.history.replaceState(null, "", window.location.pathname);
      if (shared.count >= MIN_QUESTIONS_PER_PLAY && shared.count <= quiz.size) {
        setSetting("advanced");
        setCountText(String(shared.count));
        setCodeText(seedCode(shared.seed));
        setScreen({ kind: "intro" });
        return;
      }
    }
    const raw = readStored(storageKey);
    const play = restoreQuiz(quiz, raw);
    if (play === null) writeStored(storageKey, null);
    // A record saved during a reveal keeps no clock, so the next question's starts now.
    const at = Date.now();
    setNow(at);
    setScreen(play === null ? { kind: "intro" } : { kind: "playing", play, seen: play.answered.length, askedAt: clockFrom(play, restoreAskedAt(raw) ?? at) });
  }, [quiz, storageKey, clockFrom]);

  useEffect(() => {
    if (screen.kind === "checking") return;
    const keep = screen.kind === "playing" && screen.play.answerKeys.length > 0;
    writeStored(storageKey, keep ? encodeQuizRecord(screen.play, screen.askedAt) : null);
  }, [screen, storageKey]);

  // Switching the reveal off, here or in another tab, moves past an answer on show.
  useEffect(() => {
    if (!revealOn && screen.kind === "playing" && screen.seen < screen.play.answered.length) {
      if (screen.play.phase === "finished") {
        sound.guess();
        expectLanding();
      }
      const at = Date.now();
      setNow(at);
      setScreen({ ...screen, seen: screen.play.answered.length, askedAt: clockFrom(screen.play, at) });
    }
  }, [revealOn, screen, clockFrom]);

  const startWith = useCallback(
    (n: number, seed: number = randomSeed()) => {
      sound.start();
      writeStored(storageKey, null);
      const play = quiz.start(seed, n);
      const at = Date.now();
      setNow(at);
      setScreen({ kind: "playing", play, seen: 0, askedAt: clockFrom(play, at) });
    },
    [quiz, storageKey, clockFrom],
  );
  // An empty seed code field means a random play; the field only ever holds a valid code or nothing.
  const start = useCallback(() => {
    if (countValid) startWith(count, (advanced ? seedFromCode(codeText) : null) ?? undefined);
  }, [countValid, count, advanced, codeText, startWith]);
  const playAgain = useCallback(
    () => startWith(screen.kind === "playing" ? screen.play.total : QUESTIONS_PER_PLAY),
    [startWith, screen],
  );
  // Back to ตั้งค่า as the player left it; the save effect drops the record once the intro shows.
  const reset = useCallback(() => setScreen({ kind: "intro" }), []);

  const play = screen.kind === "playing" ? screen.play : null;
  const startButton = useRef<HTMLButtonElement>(null);
  const advanceButton = useRef<HTMLButtonElement>(null);

  useEffect(warmEffects, []);

  const revealing = revealOn && screen.kind === "playing" && screen.seen < screen.play.answered.length;
  const askedAt = screen.kind === "playing" ? screen.askedAt : null;
  // The clock only runs on a question on screen, so a reveal or the result has none.
  const left = quiz.questionMs !== undefined && askedAt !== null ? quiz.questionMs - (now - askedAt) : null;

  useEffect(() => {
    if (askedAt === null) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [askedAt]);

  /** Moves to `next`, the play after an answer or a timeout: its reveal, or the next question with its clock. */
  const moveTo = useCallback(
    (from: QuizPlay, next: QuizPlay, press: Press | null) => {
      if (revealOn) {
        if (next.answered.at(-1)!.correct) sound.right();
        else sound.wrong();
        if (press) answerEffect(press.el, press.at);
        setScreen({ kind: "playing", play: next, seen: from.answered.length, askedAt: null });
        return;
      }
      if (next.phase === "finished") {
        sound.guess();
        if (press) finishEffect(press.el, press.at);
        else expectLanding();
      } else {
        sound.answer();
        if (press) answerEffect(press.el, press.at);
      }
      const at = Date.now();
      setNow(at);
      setScreen({ kind: "playing", play: next, seen: next.answered.length, askedAt: clockFrom(next, at) });
    },
    [revealOn, clockFrom],
  );

  const choose = useCallback(
    (key: string, press: Press = { el: optionButton(key) }) => {
      if (play?.phase !== "asking" || revealing) return;
      moveTo(play, quiz.answer(play, key), press);
    },
    [quiz, play, revealing, moveTo],
  );

  // The clock ran out on the question on screen, or ran out while the page was closed.
  useEffect(() => {
    if (left === null || left > 0 || play?.phase !== "asking" || revealing) return;
    moveTo(play, quiz.timeOut(play), null);
  }, [left, play, revealing, quiz, moveTo]);

  const advance = useCallback(() => {
    if (!play || !revealing) return;
    if (play.phase === "finished") sound.guess();
    const at = Date.now();
    setNow(at);
    setScreen({ kind: "playing", play, seen: play.answered.length, askedAt: clockFrom(play, at) });
  }, [play, revealing, clockFrom]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      // A focused button takes Enter itself, so a count preset picks its count rather than starting.
      if (event.key === "Enter" && event.target instanceof HTMLButtonElement) return;
      if (event.key === "Enter" && (screen.kind === "intro" || revealing)) {
        event.preventDefault();
        if (screen.kind === "intro") {
          if (countValid) startEffect(startButton.current);
          return start();
        }
        if (play) (play.phase === "finished" ? finishEffect : nextEffect)(advanceButton.current);
        return advance();
      }
      if (play?.phase !== "asking" || revealing) return;
      const option = play.question.options[Number(event.key) - 1];
      if (option) choose(option.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen.kind, play, revealing, countValid, start, choose, advance]);

  if (screen.kind === "checking") return <Shell>{null}</Shell>;

  if (screen.kind === "intro") {
    return (
      <Shell>
        <h1 className="mt-10 text-3xl sm:text-[2.75rem]">{title}</h1>
        <div className="mt-5 space-y-3 text-lg">{intro}</div>
        <SettingPicker
          choices={[...PRESET_COUNTS.map((count) => ({ value: count, label: `${count} ข้อ` })), { value: "advanced", label: "ขั้นสูง" }]}
          value={setting}
          onChange={setSetting}
        />
        {advanced ? (
          <div className="mt-6 grid gap-8 sm:grid-cols-2">
            <CountField size={quiz.size} text={countText} valid={countValid} onChange={setCountText} />
            <SeedCodeField
              text={codeText}
              onChange={setCodeText}
              placeholder="สุ่ม"
              hint={`A ถึง Z หรือ 0 ถึง 9 ไม่เกิน ${SEED_CODE_LENGTH} ตัว เว้นว่างเพื่อสุ่ม ใส่รหัสและจำนวนข้อเดียวกับเพื่อนเพื่อเล่นชุดเดียวกัน`}
            />
          </div>
        ) : null}
        <label className="toggle-row mt-8">
          <span className="flex-1">
            <span className="block text-lg font-semibold">เฉลยทุกข้อ</span>
            <span className="block text-sm text-muted">ดูว่าถูกหรือผิดทันทีหลังตอบแต่ละข้อ เปิดปิดระหว่างเล่นได้</span>
          </span>
          <AnimeSwitch checked={revealOn} onChange={setRevealOn} />
        </label>
        <BigButton ref={startButton} onClick={start} fx={startEffect} disabled={!countValid}>
          เริ่มเลย
        </BigButton>
        <AdsCafe />
      </Shell>
    );
  }

  const current = screen.play;
  const status = (number: number) => (
    <>
      {/* A phone's strip has no room for it; the result shows the code on every width. */}
      <SeedChip code={seedCode(current.seed)} className="hidden sm:inline-flex" />
      <Progress number={number} total={current.total} score={revealOn ? current.score : null} />
      <RevealToggle on={revealOn} />
    </>
  );

  if (revealing) {
    const last = current.answered.at(-1)!;
    return (
      <Shell status={status(last.question.number)} onReset={reset} crowded>
        <QuestionHeading card={last.question} />
        <Reveal answer={last} />
        <BigButton ref={advanceButton} onClick={advance} fx={current.phase === "finished" ? finishEffect : nextEffect} autoFocus>
          {current.phase === "finished" ? "ดูคะแนน" : "ข้อต่อไป"}
        </BigButton>
        <p className="mt-4 hidden select-none text-center text-sm text-muted sm:block">กด Enter เพื่อไปต่อ</p>
        <AdsSketchbook />
      </Shell>
    );
  }

  if (current.phase === "finished") {
    return (
      <Shell>
        <Result play={current} playAgain={playAgain} />
      </Shell>
    );
  }

  return (
    <Shell status={status(current.question.number)} onReset={reset} crowded>
      <QuestionHeading card={current.question} />
      {left === null || quiz.questionMs === undefined ? null : <QuestionTimer left={left} total={quiz.questionMs} />}
      <ol className="mt-6 grid gap-4">
        {current.question.options.map((option, i) => (
          <li key={option.key}>
            <button
              type="button"
              onClick={(event) => choose(option.key, { el: event.currentTarget, at: pressPoint(event) })}
              className="stock option"
              data-option-key={option.key}
            >
              <kbd className="option-key">{i + 1}</kbd>
              <OptionLabel option={option} />
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-8 hidden select-none text-center text-sm text-muted sm:block">กดปุ่มตัวเลขบนคีย์บอร์ดเพื่อตอบได้</p>
      <AdsManga />
    </Shell>
  );
}

function StepIcon({ plus }: { plus: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M4 10h12" />
      {plus ? <path d="M10 4v12" /> : null}
    </svg>
  );
}

/** ขั้นสูง's count: any whole number from the minimum to the bank's size. */
function CountField({ size, text, valid, onChange }: { size: number; text: string; valid: boolean; onChange: Dispatch<SetStateAction<string>> }) {
  // A step from an empty or out-of-range field lands back in range.
  const step = (current: string, by: number) => {
    const n = Number(current);
    const from = current === "" || !Number.isFinite(n) ? QUESTIONS_PER_PLAY : Math.round(n);
    return Math.min(size, Math.max(MIN_QUESTIONS_PER_PLAY, from + by));
  };
  return (
    <div className="min-w-0">
      <label htmlFor="count-field" className="block font-semibold">
        จำนวนข้อ
      </label>
      <div className="stepper mt-3">
        <button
          type="button"
          aria-label="ลดจำนวนข้อ"
          onClick={(event) => {
            stepEffect(event.currentTarget, fieldOf(event.currentTarget), -1);
            onChange((current) => String(step(current, -1)));
          }}
          disabled={Number(text) <= MIN_QUESTIONS_PER_PLAY}
        >
          <StepIcon plus={false} />
        </button>
        <input
          id="count-field"
          type="number"
          inputMode="numeric"
          min={MIN_QUESTIONS_PER_PLAY}
          max={size}
          step={1}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!valid}
          aria-describedby="count-range"
        />
        <button
          type="button"
          aria-label="เพิ่มจำนวนข้อ"
          onClick={(event) => {
            stepEffect(event.currentTarget, fieldOf(event.currentTarget), 1);
            onChange((current) => String(step(current, 1)));
          }}
          disabled={Number(text) >= size}
        >
          <StepIcon plus />
        </button>
      </div>
      <p id="count-range" className={`mt-2 text-sm ${valid ? "text-muted" : "verdict--wrong"}`}>
        ใส่ได้ {MIN_QUESTIONS_PER_PLAY} ถึง {size} ข้อ (ทั้งหมด {size})
      </p>
    </div>
  );
}

/** The top strip's เฉลยทุกข้อ switch: an open eye when each answer is shown right away, a crossed eye when not. */
function RevealToggle({ on }: { on: boolean }) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label="เฉลยทุกข้อ"
      aria-pressed={on}
      title={on ? "เฉลยทุกข้อ: เปิด" : "เฉลยทุกข้อ: ปิด"}
      onClick={() => setRevealOn(!on)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        {on ? null : <line x1="3" x2="21" y1="3" y2="21" />}
      </svg>
    </button>
  );
}

function Progress({ number, total, score }: { number: number; total: number; score: number | null }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className="progress-chip" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={number} aria-label={`ข้อ ${number} จาก ${total}`}>
        <span className="num" aria-hidden="true">
          <span className="progress-now">{number}</span>
          <span className="progress-total">/{total}</span>
        </span>
        <span className="progress-track" aria-hidden="true">
          <span className="progress-fill" style={{ transform: `scaleX(${number / total})` }} />
        </span>
      </span>
      {/* A phone's strip has no room beside three buttons; the reveal itself says right or wrong. */}
      {score === null ? null : (
        <span className="score-chip num hidden sm:inline-flex" aria-label={`ได้ ${score} คะแนน`}>
          <Mark correct />
          <span aria-hidden="true">{score}</span>
        </span>
      )}
    </span>
  );
}

function QuestionHeading({ card }: { card: QuizCard }) {
  return (
    <>
      <p className="mt-6">
        <span className="tier-badge" data-tier={card.tier}>
          ระดับ{TIER_LABELS[card.tier]}
        </span>
      </p>
      <h2 key={card.id} className="mt-3 max-w-none text-xl text-pretty">
        {card.prompt}
      </h2>
      <TermNotes terms={card.terms} />
    </>
  );
}

function Reveal({ answer }: { answer: AnsweredQuizQuestion }) {
  const rightLabel = answer.question.options.find((o) => o.key === answer.rightKey)!.label;
  return (
    <>
      {/* The option tags show right or wrong; this line only tells a screen reader. */}
      <p className="sr-only" role="status">
        {answer.correct ? "ถูกต้อง!" : answer.timedOut ? `หมดเวลา คำตอบคือ ${rightLabel}` : `ยังไม่ถูก คำตอบคือ ${rightLabel}`}
      </p>
      {/* No option says a timeout, so the bar stays on show, empty. */}
      {answer.timedOut ? <TimedOut /> : null}
      <ol className="mt-6 grid gap-4">
        {answer.question.options.map((option, i) => {
          const right = option.key === answer.rightKey;
          const chosen = option.key === answer.chosenKey;
          const tone = right ? "option--right" : chosen ? "option--wrong" : "option--faded";
          return (
            <li key={option.key}>
              <div className={`stock option option--locked ${tone}`}>
                <kbd className="option-key">{i + 1}</kbd>
                <OptionLabel option={option} className="flex-1" />
                {right ? (
                  <span className="option-tag">
                    <Mark correct />
                    คำตอบที่ถูก
                  </span>
                ) : chosen ? (
                  <span className="option-tag">
                    <Mark correct={false} />
                    คุณเลือก
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {answer.note ? <p className="cue mt-6 text-lg">{answer.note}</p> : null}
    </>
  );
}

/** A timed-out question's reveal: the empty bar, coral, and หมดเวลา where the seconds were. */
function TimedOut() {
  return (
    <div className="timer mt-4" data-low aria-hidden="true">
      <div className="timer-track" />
      <span className="timer-num">หมดเวลา</span>
    </div>
  );
}

function OptionLabel({ option, className = "" }: { option: QuizOption; className?: string }) {
  return (
    <span className={`text-left ${className}`}>
      <span className="block text-lg">
        <NameWithAka label={option.label} gloss={option.gloss} />
      </span>
      {option.gloss ? <GlossLines gloss={option.gloss} /> : null}
    </span>
  );
}

function Mark({ correct }: { correct: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="mark" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {correct ? <path d="M4 10.5l4 4 8-9" /> : <path d="M5 5l10 10M15 5L5 15" />}
    </svg>
  );
}

/** The page's own address with the play's seed code and count, so a friend opens the same set. */
function shareLink(play: FinishedQuizPlay): string {
  return `${window.location.origin}${window.location.pathname}${shareQuery(play.seed, play.total)}`;
}

function Result({ play, playAgain }: { play: FinishedQuizPlay; playAgain: () => void }) {
  return (
    <div>
      <section className="sheet--gold mt-8 rounded-card p-6 sm:p-8">
        <p className="font-semibold">คะแนนของคุณ</p>
        <p className="guess">
          {play.score}/{play.total}
        </p>
        <ResultHeading className="mt-4 max-w-none text-3xl">{play.band.title}</ResultHeading>
        <p className="mt-2 text-lg">{play.band.line}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <SeedChip code={seedCode(play.seed)} link={shareLink(play)} className="inline-flex" />
          <span className="count-chip num">{play.total} ข้อ</span>
        </div>
      </section>

      <PlayAgainBar onClick={playAgain} pin="top" />

      <AdsFigure />

      <section className="mt-12">
        <h2 className="text-2xl">เฉลย</h2>
        <ol className="sheet mt-4 divide-y divide-rule overflow-hidden">
          {play.answered.map((answer) => (
            <ReviewItem key={answer.question.id} answer={answer} />
          ))}
        </ol>
      </section>

      <AdsRamen />
    </div>
  );
}

function ReviewItem({ answer }: { answer: AnsweredQuizQuestion }) {
  const option = (key: string) => answer.question.options.find((o) => o.key === key)!;
  const right = option(answer.rightKey);
  return (
    <li className="flex gap-3 px-5 py-4">
      <span className={answer.correct ? "verdict--right" : "verdict--wrong"}>
        <Mark correct={answer.correct} />
        <span className="sr-only">{answer.correct ? "ถูก" : "ผิด"}</span>
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-muted">
          {answer.question.number}. {answer.question.prompt}
        </span>
        <span className="block font-semibold">
          <NameWithAka label={right.label} gloss={right.gloss} />
        </span>
        {right.gloss ? <GlossLines gloss={right.gloss} /> : null}
        {answer.correct ? null : <span className="block text-sm">{answer.timedOut ? "หมดเวลา" : `คุณตอบ: ${option(answer.chosenKey).label}`}</span>}
        {answer.note ? <span className="mt-1 block text-sm text-muted">{answer.note}</span> : null}
      </span>
    </li>
  );
}
