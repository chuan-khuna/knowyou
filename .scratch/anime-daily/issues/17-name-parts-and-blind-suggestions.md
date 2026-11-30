# 17: Given name, family name and swapped order; suggestions that hide rarity

**What to build:** the user asked for two marking changes.

1. **Name parts and order.** A full name typed in either order scores: อุจิวะ อิทาจิ, อิทาจิ อุจิวะ, Uchiha Itachi and Itachi Uchiha are the same answer, in Thai and romaji. Typing only a given name or only a family name offers the answers that carry that name as "did you mean" chips, and picking one scores it. A part that only one answer carries is offered too, not scored outright, unless the bank already lists it as an alias (อิทาจิ, Itachi keep scoring directly).
2. **Suggestions never tell rarity.** No chip shows a rarity badge or colour, and the order of chips doesn't depend on rarity or on the bank's order (which is rarity order). Today `nearest` breaks ties by the more common rarity; that goes.

**Blocked by:** 14 (it is editing the daily module now).

**Status:** ready-for-agent

Example: in "บอกชื่อสมาชิกแสงอุษา 1 คน", typing อุจิวะ offers อุจิวะ อิทาจิ and อุจิวะ โอบิโตะ; typing Kurosaki in a Bleach question offers every Kurosaki that answers it.

- [x] Name parts are the space-separated words of each listed name, normalized the same way as whole names; a part shorter than 2 letters is ignored. A one-word name has no parts (it is already a listed name), so the I of I Bora offers nothing.
- [x] A reversed name never shadows another answer's listed name; `dailyIssues` reports a reversed form that collides with another answer. Every shipped bank passes the new rule.
- [x] Chips are ordered by closeness, then by a fixed order unrelated to rarity (Thai collation of the canonical name); at most `MAX_SUGGESTIONS`, which may rise for a family name shared by many answers if the screen has room. Say what you chose. `MAX_SUGGESTIONS` stays 3, and a part that more than 3 answers carry offers none of them. Such a part names the group the prompt asks for: 16 Uchihas in the Uchiha clan question, 13 "High" schools. A fixed 3 of them would be free answers, the first an SSR, for typing the group back, and all of them would be the type-ahead list the spec rejects. Measured over the shipped banks: 6,061 parts are carried by 1 to 3 answers, 50 by more.
- [x] Tests through the public interface: swapped order in Thai and romaji scores; a family name shared by two answers offers both and scores neither; a given name listed as an alias still scores; the chip order is the same when the rarities are shuffled. `daily.test.ts` "name parts and order" (13 tests) and `bank.test.ts` (2 tests).
- [x] The spec's Marking and Suggestions decisions are updated, with the screen line, the suggestions assumption and the marking tests.
- [x] Verified in the browser at 390 px: a swapped-order hit, a family-name suggestion picked and scored, and no rarity shown on any chip. Naruto, seed 00000A, แสงอุษา: อิทาจิ อุจิวะ scored อุจิวะ อิทาจิ (N +1); อุจิวะ offered อุจิวะ อิทาจิ and อุจิวะ โอบิโตะ with no badge, and the โอบิโตะ chip scored. Seed 000001, the Uchiha clan question: Uchiha offered nothing, and the typo Shisui Uchia offered Shisui Uchiha.
