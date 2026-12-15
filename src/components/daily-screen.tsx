"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import {
  ALL_ANIME,
  DAILY_RECORD_KEY,
  MAX_POINTS,
  QUESTION_MS,
  QUESTIONS_PER_DAILY,
  RARITIES,
  RARITY,
  bangkokDate,
  countPlay,
  dailySeed,
  encodeDailyRecord,
  isPractice,
  parseDailyRecord,
  readDailyShareQuery,
  selectionName,
  streak,
  thaiDate,
  type AskedQuestion,
  type CountedDays,
  type Daily,
  type DailyAnswer,
  type DailyLog,
  type DailyPlay,
  type FinishedDailyPlay,
  type HitTry,
  type OpenAnswer,
  type Rarity,
} from "@/games/daily";
import { SEED_CODE_LENGTH, seedCode, seedFromCode } from "@/games/quiz";
import { expectLanding, fromButton, hit, press, type SakugaButtonElement } from "@/lib/sakuga";
import { sound } from "@/lib/sound";
import { BigButton, Shell } from "@/components/play-screen";
import { SeedCodeField, SettingPicker } from "@/components/play-settings";
import { ResultHeading } from "@/components/result-heading";
import { TermNotes } from "@/components/glosses";
import { TitleCard, cardMotion } from "@/components/title-card";
import { SeedChip } from "@/components/seed-chip";
import { QuestionTimer } from "@/components/question-timer";

interface DailyScreenProps {
  readonly daily: Daily;
}

/** The intro's choice: today's daily of all anime, or ขั้นสูง with the player's titles and a seed code. */
type Setting = "all" | "advanced";

type Screen =
  | { readonly kind: "checking" }
  /** `at` is when the intro opened: its date, today's seed and the streak are read from it. */
  | { readonly kind: "intro"; readonly at: number }
  | { readonly kind: "playing"; readonly log: DailyLog };

/** How often the clock re-reads the time while a question is open, in ms. */
const TICK_MS = 200;
/** How many of a rarity's right answers the result shows before ดูทั้งหมด. */
const NAMES_SHOWN = 8;
/** How far apart เลือกทั้งหมด and ไม่เลือกเลย mend or break the title cards, in ms. */
const BULK_STAGGER_MS = 30;

const HIT_LINES: Record<Rarity, string> = {
  1: "ชื่อที่ใครก็นึกออก ลองชื่อแรร์กว่านี้ดูพรุ่งนี้",
  2: "ไม่ใช่ชื่อแรกที่คนนึกถึง",
  3: "ไม่ใช่ชื่อแรกที่คนนึกถึง",
  4: "ชื่อนี้น้อยคนจะนึกออก",
  5: "ชื่อนี้น้อยคนจะนึกออก",
};

/** An SR, SSR or UR hit flips a card; N and R show the quiet badge. */
const isPull = (hit: HitTry) => hit.answer.rarity >= 3;

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be full or blocked; the play still works, it just won't survive a refresh.
  }
}

/**
 * The daily's screens: the intro with today's daily, the streak and ตั้งค่า,
 * one open question at a time with its 30-second timer, then the result: the
 * total, the result band, the share line and every question's right answers.
 * The play is its log; the screen keeps the log, the counted days and a
 * clock, and reads everything else from `daily.play(log, now)`. The log and
 * the counted days are saved on every change, so a refresh replays the play
 * with the time already spent and shows a result again.
 */
export function DailyScreen({ daily }: DailyScreenProps) {
  const [screen, setScreen] = useState<Screen>({ kind: "checking" });
  const [days, setDays] = useState<CountedDays>({});
  const [now, setNow] = useState(0);
  const allTitles = daily.titles.map((title) => title.id);
  const [setting, setSetting] = useState<Setting>("all");
  const [picks, setPicks] = useState<readonly string[]>(allTitles);
  const [codeText, setCodeText] = useState("");

  // ขั้นสูง takes the titles and the seed from its fields; an empty seed code means today's daily.
  const advanced = setting === "advanced";
  const selection = advanced ? picks : allTitles;
  const seedAt = (at: number) => (advanced ? seedFromCode(codeText) : null) ?? dailySeed(at);

  // The clock, the saved daily and a share link are the browser's, so they wait for it. A share link
  // fills ขั้นสูง and opens the intro, unless the day's counted play is still in progress: that resumes,
  // so a link can't restart it. A finished play shows again until the Bangkok date it finished on ends.
  useEffect(() => {
    const at = Date.now();
    const shared = readDailyShareQuery(daily.titles, window.location.search);
    if (shared !== null) {
      // Drop the query, so a refresh mid-play restores the play instead of reopening the link.
      window.history.replaceState(null, "", window.location.pathname);
      setSetting("advanced");
      setPicks(shared.selection);
      setCodeText(seedCode(shared.seed));
    }
    const saved = parseDailyRecord(daily, readStored(DAILY_RECORD_KEY));
    const savedDays = saved?.days ?? {};
    const log = saved?.play ?? null;
    const finishedToday = (done: DailyLog) => bangkokDate(done.events.at(-1)?.at ?? done.startedAt) === bangkokDate(at);
    const asking = log !== null && daily.play(log, at).phase === "asking";
    const showing = log !== null && (shared === null ? asking || finishedToday(log) : asking && !isPractice(savedDays, log));
    setDays(savedDays);
    setNow(at);
    setScreen(showing ? { kind: "playing", log } : { kind: "intro", at });
  }, [daily]);

  useEffect(() => {
    if (screen.kind === "checking") return;
    writeStored(DAILY_RECORD_KEY, encodeDailyRecord({ play: screen.kind === "playing" ? screen.log : null, days }));
  }, [screen, days]);

  const play: DailyPlay | null = screen.kind === "playing" ? daily.play(screen.log, now) : null;
  const ticking = play?.phase === "asking" && play.question.status === "open";

  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [ticking]);

  const record = (log: DailyLog, at: number) => {
    setNow(at);
    setScreen({ kind: "playing", log });
    return daily.play(log, at);
  };

  const start = () => {
    if (screen.kind !== "intro" || selection.length === 0) return;
    sound.start();
    const at = Date.now();
    record(daily.start(selection, seedAt(at), at), at);
  };

  // The guess's button, ส่ง or a suggestion chip, has drawn its own light press.
  const answer = (text: string) => {
    if (screen.kind !== "playing") return;
    const at = Date.now();
    const after = record(daily.answer(screen.log, text, at), at);
    const question = after.phase === "asking" ? after.question : null;
    if (question?.status === "hit") {
      if (isPull(question.hit)) sound.rare();
      else sound.right();
    } else if (question?.status === "open") {
      sound.wrong();
    }
  };

  /** Moves past the question on screen: `skip` first locks an open one with 0 points. */
  const moveOn = (skip: boolean) => {
    if (screen.kind !== "playing") return;
    const at = Date.now();
    const after = record(daily.next(skip ? daily.skip(screen.log, at) : screen.log, at), at);
    if (after.phase === "finished") {
      sound.guess();
      expectLanding();
      setDays(countPlay(days, after));
    } else {
      sound.answer();
    }
  };

  const reset = () => setScreen({ kind: "intro", at: Date.now() });

  const startButton = useRef<SakugaButtonElement>(null);
  useEffect(() => {
    if (screen.kind !== "intro") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.altKey || event.ctrlKey || event.metaKey) return;
      if (fromButton(event)) return;
      event.preventDefault();
      // Enter presses เริ่มเลย as a tap would; a disabled one ignores it.
      press(startButton.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, setting, picks, codeText]);

  if (screen.kind === "checking") return <Shell>{null}</Shell>;

  if (screen.kind === "intro") {
    const seed = seedAt(screen.at);
    const today = seed === dailySeed(screen.at);
    const practice = isPractice(days, { seed, startedAt: screen.at });
    const run = streak(days, screen.at);
    return (
      <Shell>
        <h1 className="mt-10 text-3xl sm:text-[2.75rem]">ตอบให้แรร์</h1>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          {selection.length > 0 ? <span className="title-tag">{selectionName(daily.titles, selection)}</span> : null}
          {today ? (
            <span>ประจำวันที่ {thaiDate(screen.at)}</span>
          ) : (
            <span>
              รหัส <span className="seed-code">{seedCode(seed)}</span>
            </span>
          )}
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          {run > 0 ? <StreakChip run={run} /> : null}
          <span className="text-sm text-ink-2">
            {practice
              ? today
                ? "วันนี้เล่นไปแล้ว รอบนี้เป็นรอบซ้อม ไม่นับสตรีค"
                : "รหัสนี้ไม่ใช่ชุดของวันนี้ รอบนี้เป็นรอบซ้อม ไม่นับสตรีค"
              : run > 0
                ? `เล่นให้จบวันนี้ สตรีคจะเป็น ${run + 1} วัน`
                : "เล่นให้จบวันนี้ เริ่มนับสตรีควันแรก"}
          </span>
        </p>
        <div className="mt-5 space-y-3 text-lg">
          <p>
            {QUESTIONS_PER_DAILY} คำถาม ข้อละ {QUESTION_MS / 1000} วินาที พิมพ์ชื่อที่นึกออกเป็นภาษาไทย โรมาจิ หรืออังกฤษก็ได้
          </p>
          <p>ตอบชื่อไหนที่ถูกก็ได้แต้ม แต่ชื่อยิ่งแรร์ยิ่งได้มาก ตอบผิดไม่เสียแต้ม ลองใหม่ได้จนกว่าจะหมดเวลา</p>
        </div>
        <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2" aria-label="แต้มของแต่ละระดับความแรร์">
          {RARITIES.map((rarity) => (
            <li key={rarity} className="flex items-center gap-2 text-sm">
              <RarityBadge rarity={rarity} />
              <span className="num text-muted">{RARITY[rarity].points} แต้ม</span>
            </li>
          ))}
        </ul>
        <SettingPicker
          choices={[
            { value: "all", label: ALL_ANIME },
            { value: "advanced", label: "ขั้นสูง" },
          ]}
          value={setting}
          onChange={setSetting}
        />
        {advanced ? (
          <>
            <TitlePicker titles={daily.titles} picks={picks} onChange={setPicks} />
            <div className="mt-8 grid gap-8 sm:grid-cols-2">
              <SeedCodeField
                text={codeText}
                onChange={setCodeText}
                placeholder="วันนี้"
                hint={`A ถึง Z หรือ 0 ถึง 9 ไม่เกิน ${SEED_CODE_LENGTH} ตัว เว้นว่างเพื่อเล่นชุดของวันนี้ (${seedCode(dailySeed(screen.at))}) ใส่รหัสและเรื่องเดียวกับเพื่อนเพื่อเล่นชุดเดียวกัน`}
              />
            </div>
          </>
        ) : null}
        <BigButton ref={startButton} onClick={start} disabled={selection.length === 0}>
          เริ่มเลย
        </BigButton>
      </Shell>
    );
  }

  if (!play) return null;
  if (play.phase === "finished") {
    return (
      <Shell>
        <Result
          play={play}
          selection={selectionName(daily.titles, play.log.selection)}
          practice={isPractice(days, play.log)}
          run={streak(days, now)}
          onAgain={reset}
        />
      </Shell>
    );
  }

  const { question } = play;
  const status = (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className="progress-chip" role="progressbar" aria-valuemin={1} aria-valuemax={QUESTIONS_PER_DAILY} aria-valuenow={question.number} aria-label={`ข้อ ${question.number} จาก ${QUESTIONS_PER_DAILY}`}>
        <span className="num" aria-hidden="true">
          <span className="progress-now">{question.number}</span>
          <span className="progress-total">/{QUESTIONS_PER_DAILY}</span>
        </span>
        <span className="progress-track" aria-hidden="true">
          <span className="progress-fill" style={{ transform: `scaleX(${question.number / QUESTIONS_PER_DAILY})` }} />
        </span>
      </span>
      <span className="score-chip num inline-flex">{play.total} แต้ม</span>
    </span>
  );

  // The day's first play of its daily seed is the one that counts, so it has no reset: a player
  // can't look at all seven questions, start over and count a second try. Practice keeps it.
  const ranked = !isPractice(days, play.log);
  return (
    <Shell status={status} onReset={ranked ? undefined : reset} crowded>
      <QuestionView key={question.number} question={question} now={now} onAnswer={answer} onMoveOn={moveOn} />
    </Shell>
  );
}

function QuestionView({
  question,
  now,
  onAnswer,
  onMoveOn,
}: {
  question: AskedQuestion;
  now: number;
  onAnswer: (text: string) => void;
  onMoveOn: (skip: boolean) => void;
}) {
  const [text, setText] = useState("");
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const send = useRef<SakugaButtonElement>(null);
  const misses = question.tries.filter((t) => t.kind === "miss");
  const lastTry = question.tries.at(-1);
  const open = question.status === "open";
  const last = question.number === QUESTIONS_PER_DAILY;

  // Each miss shakes the field and leaves the name selected, so the next guess types over it.
  useEffect(() => {
    if (misses.length === 0) return;
    input.current?.select();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      field.current?.animate(
        [{ translate: "0" }, { translate: "-6px 0" }, { translate: "5px 0" }, { translate: "-3px 0" }, { translate: "2px 0" }, { translate: "0" }],
        { duration: 380, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
      );
    }
  }, [misses.length]);

  const guess = () => {
    if (text.trim() !== "") onAnswer(text);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    guess();
  };

  const left = question.status === "open" ? question.deadline - now : question.status === "hit" ? question.deadline - question.hit.at : 0;
  const pull = question.status === "hit" && isPull(question.hit) ? question.hit : null;

  return (
    <>
      <p className="mt-6 flex items-center gap-2">
        <span className="title-tag">{question.title.name}</span>
        <span className="text-xs text-muted">
          ข้อ {question.number} จาก {QUESTIONS_PER_DAILY}
        </span>
      </p>
      <h2 className="mt-3 max-w-none text-2xl text-pretty">{question.question}</h2>
      <TermNotes terms={question.terms} />
      <QuestionTimer left={left} total={QUESTION_MS} />

      {/* A rare hit's card takes the field's place, as the gacha pull it is. */}
      <form onSubmit={submit} className="mt-6" hidden={pull !== null}>
        <div
          ref={field}
          className="answer-field"
          data-state={!open ? "locked" : lastTry?.kind === "miss" && lastTry.text === text ? "miss" : undefined}
        >
          <input
            ref={input}
            type="text"
            value={question.status === "hit" ? question.hit.text : text}
            onChange={(event) => setText(event.target.value)}
            disabled={!open}
            placeholder="พิมพ์ชื่อ ภาษาไทยหรือโรมาจิ"
            aria-label="คำตอบ"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            autoFocus
            // Enter presses ส่ง, as a tap would, so a typed guess shows the same reaction.
            onKeyDown={(event) => {
              if (event.key !== "Enter" || !send.current || event.nativeEvent.isComposing) return;
              event.preventDefault();
              press(send.current);
            }}
          />
          {open ? (
            // A click, not type="submit": the element's own submit needs it defined, and this works before that too.
            <sakuga-button ref={send} variant="secondary" onClick={guess} className="sk-primary sk-send">
              ส่ง
            </sakuga-button>
          ) : null}
        </div>
      </form>

      <div role="status" className="mt-4 space-y-3">
        {pull ? <PullCard hit={pull} title={question.title.name} /> : null}
        {question.status === "hit" && !pull ? <HitPanel hit={question.hit} /> : null}
        {question.status === "timeout" ? <p className="miss-note text-lg">หมดเวลา ข้อนี้ได้ 0 แต้ม</p> : null}
        {open && lastTry?.kind === "miss" ? (
          <>
            <p className="miss-note">ไม่มี “{lastTry.text}” ในคำตอบข้อนี้</p>
            {lastTry.suggestions.length > 0 ? (
              <div>
                <p className="text-sm">หรือหมายถึง</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {lastTry.suggestions.map((s) => (
                    <sakuga-button
                      key={s.text}
                      variant="secondary"
                      className="sk-chip"
                      onClick={() => {
                        setText(s.text);
                        onAnswer(s.text);
                      }}
                    >
                      <span>{s.text}</span>
                      {s.name !== s.text ? <span className="suggest-chip-sub">{s.name}</span> : null}
                    </sakuga-button>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        ) : null}
        {open && !lastTry ? <p className="text-xs text-muted">กด Enter เพื่อส่ง ตอบผิดไม่เสียแต้ม</p> : null}
      </div>

      {misses.length > 0 ? (
        <div className="mt-6">
          <p className="text-xs text-muted">ลองแล้ว {misses.length} ครั้ง ไม่เสียแต้ม</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {misses.map((miss, i) => (
              <li key={i} className="try-chip">
                <Cross />
                <s>{miss.text}</s>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {open ? (
        <div className="mt-10 flex items-center justify-between border-t border-rule pt-4">
          <span className="text-xs text-muted">ตอบผิดได้ไม่จำกัดจนกว่าจะหมดเวลา</span>
          <sakuga-button
            variant="secondary"
            className="sk-text"
            onClick={(event) => {
              // Skipping the last question ends the play, so it hits.
              if (last) hit(event.currentTarget);
              onMoveOn(true);
            }}
          >
            ข้ามข้อนี้
          </sakuga-button>
        </div>
      ) : (
        <BigButton onClick={() => onMoveOn(false)} light={!last} autoFocus>
          {last ? "ดูผล" : "ข้อต่อไป"}
        </BigButton>
      )}
    </>
  );
}

function RarityBadge({ rarity, big = false }: { rarity: Rarity; big?: boolean }) {
  return (
    <span className={big ? "rarity rarity--big" : "rarity"} data-rarity={rarity}>
      {RARITY[rarity].label}
    </span>
  );
}

/** An answer's first Latin name, romaji or English, to show under its Thai name. */
function latinName(answer: OpenAnswer): string | undefined {
  return answer.names.find((name) => /[a-z]/i.test(name));
}

/** The quiet hit, for N and R: the rarity, its points, the canonical name and one Latin name under it. */
function HitPanel({ hit }: { hit: HitTry }) {
  const { names, rarity } = hit.answer;
  const latin = latinName(hit.answer);
  return (
    <section className="hit-panel" data-rarity={rarity}>
      <div className="flex items-center justify-between gap-4">
        <RarityBadge rarity={rarity} big />
        <span className="hit-points num">+{hit.points}</span>
      </div>
      <p className="mt-4 text-xl font-semibold">
        {names[0]}
        {latin ? <span className="block text-sm font-normal text-muted">{latin}</span> : null}
      </p>
      <p className="mt-2 text-sm text-ink-2">{HIT_LINES[rarity]}</p>
    </section>
  );
}

/**
 * The rare hit, for SR, SSR and UR: a gacha card flips over, framed in the
 * rarity's colour (purple, gold, rainbow), with the title, the name, its Latin
 * name and the points. A mixed question's card names the answer's own title.
 * With reduced motion it is simply there.
 */
function PullCard({ hit, title }: { hit: HitTry; title: string }) {
  const { names, rarity } = hit.answer;
  const from = "title" in hit.answer ? hit.answer.title.name : title;
  const latin = latinName(hit.answer);
  return (
    <div className="pull">
      <div className="pull-card" data-rarity={rarity}>
        <div className="pull-back" aria-hidden="true" />
        <section className="pull-face" aria-label={`${RARITY[rarity].label} ${names[0]} +${hit.points} แต้ม`}>
          <div>
            <p className="pull-rarity">{RARITY[rarity].label}</p>
            <p className="pull-stars" aria-hidden="true">
              {"★".repeat(rarity)}
            </p>
          </div>
          <p className="pull-name">
            <span className="pull-from">{from}</span>
            {names[0]}
            {latin ? <span className="pull-latin">{latin}</span> : null}
          </p>
          <p className="pull-line">{HIT_LINES[rarity]}</p>
          <span className="pull-points num">+{hit.points} แต้ม</span>
        </section>
      </div>
    </div>
  );
}

function Cross() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="mark" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

function StreakChip({ run }: { run: number }) {
  return <span className="score-chip num inline-flex">สตรีค {run} วัน</span>;
}

/**
 * ขั้นสูง's titles: one card toggle per title, pressed while picked, cracked
 * while not. At least one must be on; with none, the hint turns red and
 * เริ่มเลย is disabled. เลือกทั้งหมด and ไม่เลือกเลย sit beside the heading;
 * each is aria-disabled while it would change nothing. They mend or break the
 * cards that change one after another, 30 ms apart.
 */
function TitlePicker({ titles, picks, onChange }: { titles: Daily["titles"]; picks: readonly string[]; onChange: (picks: readonly string[]) => void }) {
  const all = titles.every((title) => picks.includes(title.id));
  const none = picks.length === 0;
  const setAll = (next: readonly string[]) => (event: MouseEvent<HTMLButtonElement>) => {
    const changing = titles.filter((title) => picks.includes(title.id) !== next.includes(title.id));
    if (changing.length === 0) return;
    const picker = event.currentTarget.closest("fieldset");
    changing.forEach((title, k) => {
      const card = picker?.querySelector<HTMLElement>(`[data-title="${title.id}"]`);
      if (card) cardMotion(card, title.id, picks.includes(title.id), k * BULK_STAGGER_MS);
    });
    onChange(next);
  };
  return (
    <fieldset className="mt-6">
      <legend className="float-left font-semibold">เรื่องที่ถาม</legend>
      <div className="-mt-1 flex flex-wrap justify-end">
        <button type="button" className="text-button" aria-disabled={all} onClick={setAll(titles.map((title) => title.id))}>
          เลือกทั้งหมด
        </button>
        <button type="button" className="text-button" aria-disabled={none} onClick={setAll([])}>
          ไม่เลือกเลย
        </button>
      </div>
      <div className="clear-both mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {titles.map((title) => {
          const on = picks.includes(title.id);
          return (
            <TitleCard
              key={title.id}
              id={title.id}
              name={title.name}
              on={on}
              onToggle={() => onChange(on ? picks.filter((id) => id !== title.id) : [...picks, title.id])}
            />
          );
        })}
      </div>
      <p className={`mt-2 text-sm ${none ? "verdict--wrong" : "text-muted"}`}>
        {none ? "เลือกอย่างน้อย 1 เรื่อง" : `เลือกได้หลายเรื่อง ${QUESTIONS_PER_DAILY} ข้อจะแบ่งไปตามเรื่องที่เลือกให้เท่า ๆ กัน`}
      </p>
    </fieldset>
  );
}

/**
 * The result: a summary card (the total, the result band, a rarity mark per
 * question, the streak, the seed code that a tap copies, and the title selection), then
 * every question with the player's tries and all its right answers.
 */
function Result({
  play,
  selection,
  practice,
  run,
  onAgain,
}: {
  play: FinishedDailyPlay;
  /** The title selection's name, such as "Bleach". */
  selection: string;
  practice: boolean;
  run: number;
  onAgain: () => void;
}) {
  return (
    <div>
      <section className="sheet--gold mt-8 rounded-card p-6 sm:p-8">
        <p className="font-semibold">ตอบให้แรร์ · {thaiDate(play.log.startedAt)}</p>
        <p className="guess">
          {play.total}
          <span className="text-2xl">/{MAX_POINTS}</span>
        </p>
        <ResultHeading className="mt-4 max-w-none text-3xl">{play.band.title}</ResultHeading>
        <p className="mt-2 text-lg">{play.band.line}</p>
        <ol className="result-marks mt-5" aria-label="ความแรร์ที่ได้ในแต่ละข้อ">
          {play.asked.map((q) => (
            <li key={q.number}>
              <span className="sr-only">ข้อ {q.number}</span>
              {q.status === "hit" ? (
                <RarityBadge rarity={q.hit.answer.rarity} />
              ) : (
                <span className="rarity rarity--none">
                  <span aria-hidden="true">–</span>
                  <span className="sr-only">ไม่ได้แต้ม</span>
                </span>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-5 flex flex-wrap items-center gap-2">
          {run > 0 ? <StreakChip run={run} /> : null}
          <SeedChip code={seedCode(play.log.seed)} tap className="inline-flex" />
          <span className="count-chip">{selection}</span>
        </p>
        <p className="mt-3 text-sm">{practice ? "รอบซ้อม ไม่นับสตรีค" : "รอบนี้นับสตรีคแล้ว"}</p>
      </section>

      {/* Not pinned: the reveal list is the result's reading, and a band stuck over it would cover the names. */}
      <BigButton onClick={onAgain}>
        เล่นอีกครั้ง
      </BigButton>

      <section className="mt-12">
        <h2 className="text-2xl">เฉลย</h2>
        {play.asked.map((question) => (
          <RevealBlock key={question.number} question={question} />
        ))}
      </section>
    </div>
  );
}

/** One question of the result: its number, title and text, what the player did, and every right answer by rarity. */
function RevealBlock({ question }: { question: AskedQuestion }) {
  const hit = question.status === "hit" ? question.hit : null;
  const misses = question.tries.filter((t) => t.kind === "miss");
  return (
    <section className="sheet reveal-block mt-4">
      <div className="reveal-head">
        <span className="reveal-num num" aria-hidden="true">
          {question.number}
        </span>
        <div>
          <span className="title-tag">{question.title.name}</span>
          <h3 className="mt-2 text-lg font-semibold">
            <span className="sr-only">ข้อ {question.number} </span>
            {question.question}
          </h3>
          <TermNotes terms={question.terms} />
        </div>
      </div>
      <div className="reveal-you" data-hit={hit ? "" : undefined}>
        {hit ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              คุณตอบ <b>{hit.answer.names[0]}</b>
            </span>
            <RarityBadge rarity={hit.answer.rarity} />
            <b className="num">+{hit.points}</b>
            {hit.text !== hit.answer.names[0] ? <span className="text-xs text-muted">พิมพ์ว่า “{hit.text}”</span> : null}
          </p>
        ) : (
          <p>
            <b>{question.status === "skipped" ? "ข้าม" : "หมดเวลา"}</b> · 0 แต้ม
          </p>
        )}
        {misses.length > 0 ? (
          <div className="mt-2">
            <p className="text-xs text-muted">{hit ? `ตอบผิดก่อน ${misses.length} ครั้ง` : `ลอง ${misses.length} ครั้ง`}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {misses.map((miss, i) => (
                <li key={i} className="try-chip">
                  <Cross />
                  <s>{miss.text}</s>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {RARITIES.map((rarity) => (
        <RarityNames key={rarity} rarity={rarity} answers={question.answers.filter((a) => a.rarity === rarity)} mine={hit?.answer} />
      ))}
    </section>
  );
}

/**
 * A rarity's right answers: the first 8 and the player's own, wherever it
 * sits, with ดูทั้งหมด while any are left out. A mixed question's answers each
 * say their title.
 */
function RarityNames({ rarity, answers, mine }: { rarity: Rarity; answers: readonly DailyAnswer[]; mine: DailyAnswer | undefined }) {
  const [all, setAll] = useState(false);
  const shown = all ? answers : answers.filter((answer, i) => i < NAMES_SHOWN || answer === mine);
  return (
    <div className="reveal-tier">
      <RarityBadge rarity={rarity} />
      {answers.length === 0 ? (
        <p className="pt-1 text-xs text-muted">ไม่มีคำตอบระดับนี้</p>
      ) : (
        <ul className="reveal-names">
          {shown.map((answer) => (
            <li key={answer.names[0]} className="reveal-name" data-mine={answer === mine || undefined} title={latinName(answer)}>
              {answer.names[0]}
              {"title" in answer ? <span className="reveal-name-title"> · {answer.title.name}</span> : null}
              {answer === mine ? <span className="sr-only"> (คำตอบของคุณ)</span> : null}
            </li>
          ))}
          {all || shown.length < answers.length ? (
            <li>
              <button type="button" className="reveal-more" aria-expanded={all} onClick={() => setAll(!all)}>
                {all ? "ย่อ" : `ดูทั้งหมด ${answers.length}`}
              </button>
            </li>
          ) : null}
        </ul>
      )}
    </div>
  );
}
