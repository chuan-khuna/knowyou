/**
 * The countdown under a question, shared by the daily and a timed quiz: a bar
 * that empties and the whole seconds left, coral in the last 10 seconds. The
 * caller owns the clock and passes the milliseconds left.
 */
export function QuestionTimer({ left, total }: { left: number; total: number }) {
  const clamped = Math.min(total, Math.max(0, left));
  const seconds = Math.ceil(clamped / 1000);
  return (
    <div className="timer mt-4" data-low={seconds <= 10 || undefined} role="timer" aria-label={`เหลือ ${seconds} วินาที`}>
      <div className="timer-track">
        <div className="timer-fill" style={{ transform: `scaleX(${clamped / total})` }} />
      </div>
      <span className="timer-num" aria-hidden="true">
        {seconds} วิ
      </span>
    </div>
  );
}
