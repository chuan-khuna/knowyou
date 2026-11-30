# 03: Saved play, refresh and streak

**What to build:** a refresh mid-question resumes the play with the time already spent (a question whose 30 s ran out while away is a timeout); a refresh after the result shows the result again; the first finished play of today's daily seed counts the day, and the intro shows the streak by Thailand date. Later plays and other seeds are practice and say so.

**Blocked by:** 01

**Status:** ready-for-agent

- [x] One versioned browser record holds the play in progress and the counted days; parsing drops a bad record without throwing.
- [x] Tests: round trip, a bad record dropped, a refresh after 40 s timing out the open question, a streak across today and yesterday, a streak broken by a missed day, a second play the same day not counted.
- [x] Verified in the browser: refresh mid-question and after the result, with screenshots.
