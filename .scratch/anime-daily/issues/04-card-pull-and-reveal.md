# 04: Card pull for rare hits, the reveal-list result and the share line

**What to build:** the screens the user picked from the prototype. An SR, SSR or UR hit flips a gacha card coloured by rarity; N and R keep the quiet badge. The result is the reveal list: a summary card (total, band, seven rarity marks, streak, seed code, title selection, share) then one block per question with the player's tries, their answer highlighted and every right answer grouped by rarity, 8 per rarity with ดูทั้งหมด. Share copies a spoiler-free line.

**Blocked by:** 03

**Status:** ready-for-agent

Prototype: `scratchpad/daily-proto/` (throwaway; input A with C's card for SR+, result 1).

- [ ] Card pull respects `prefers-reduced-motion` and the sound switch.
- [ ] The share line has no answer names.
- [ ] Verified in the browser in light and dark themes, with screenshots.
- [ ] The drawn sound-word effect on the result (ticket 01's ตึ้ง!!) overlaps the band title at 390 px; keep it clear of text.
