# Haikyu!! open questions: notes

Notes for `src/games/haikyu/open-questions.json` (ticket 08). Each question's `source` is a saved
`haikyuu.fandom.com` page that names every answer; `bun scripts/quiz-sources.ts check haikyu`
prints 20/20.

## Thai spellings with no source

These Thai spellings are on none of `tmp/haikyu/_names.md`, `src/games/haikyu/glossary.json`,
`src/games/haikyu/questions.json`, the house list in `.scratch/haikyu-quiz/spec.md`, or Thai
Wikipedia. They are new house spellings. Please check them.

- **Karasuno alumni:** คาวาดะ, ทาชิโระ ฮิเดมิ, คุโรคาวะ ฮิโรกิ
- **Karasuno nickname:** โนยะ (Noya)
- **Aoba Johsai:** ยูดะ คาเนโอะ, ซาวาอุจิ โมโตมุ, ชิโดะ เฮสุเกะ
- **Shiratorizawa:** โซเอคาวะ จิน, ยุโนะฮามะ, ชิบาตะ ยู, อาคาคุระ ไค, ซากาเอะ ยูโช, อุเมดะ, อุตสึอิ ทาคาชิ
- **Date Tech:** ฟุคิอาเกะ จินโกะ, โอนากาวะ ทาโร่
- **Johzenji:** โอคุดาเกะ เซย์จิ
- **Inarizaki:** โอมิมิ เร็น, กินจิมะ ฮิโตชิ, ริเซกิ เฮสุเกะ, โคซาคุ ยูโตะ
- **Kamomedai:** ซุวะ ไอคิจิ, โนซาวะ อิซุรุ, โนริคุระ อิซาโอะ, โทคุระ เลียม, คันบายาชิ เคย์อิจิโร่
- **Wakutani Minami:** ฮานายามะ คาซึมาสะ, คาวาตาบิ ชุนกิ, อากิอุ คาซึเทรุ, ชิโรอิชิ ยูกิ, นารุโกะ เท็ปเป, มัตสึชิมะ สึโยชิ, นาคาชิมะ อิซามุ
- **Kakugawa:** โคมากิ ยุซุรุ, อาซามุชิ ไคโตะ, มินามิดะ ไทชิ, นุรุคาวะ โยชิอากิ, มาคาโดะ เอย์จิ, อินางากิ อิซาโอะ
- **Ohgiminami:** โทวาดะ โยชิกิ, อากิมิยะ โนโบรุ, ทาซาวะ ยูกิ, โอยาสุ โซมะ, โยโกเตะ ชุน, นัตสึเสะ อิบุกิ, คารามัตสึ ทาคุมิ, โมริทาเกะ อายูมุ
- **MSBY Black Jackals:** เมเอียน ชูโงะ, อินุนากิ ชิออน, โอลิเวอร์ บาร์นส์, เอเดรีย โทมัส, อเล็กซองดร์ จอฟเฟ
- **Schweiden Adlers:** โซโคลอฟ ทัตสึโตะ, นิชิอุระ เคย์โงะ, อินุโบซากิ เทรุสึงุ
- **Pro clubs:** อาซัส เซาเปาโล, อาลี โรมา, ซีเอ ซานฮวน, อีเจพี ไรจิน, ทาจิบานะ เรดฟัลคอนส์, ออร์เซล วาร์ซาวา, ติกร์ เยคาเตรินบุร์ก, อาซึมะ ฟาร์มาซี กรีนร็อกเก็ตส์, เจแปน เรลเวย์ วอร์ริเออร์ส, วีซี คานางาวะ, เดเซโอ ฮอร์เน็ตส์, ฮิคาริ ชินยากุ เรดแรบบิตส์, วีซี ฮิโรชิมะ, ฮิอาชิ ออโตโมทีฟ ไลออนส์, ทามาเดน เอเลแฟนต์ส, โทไก จูโค เอสเปรันซา, โยตสึยะ มอเตอร์ สปิริตส์, พีเน็กต์ จากัวร์ส, คินิโระ สปอร์ตส์ จัมเปอร์ส
- **Schools:** ชิริทสึ ซาคาเอะ (Shiritsu Sakae)
- **Serves and blocks:** เสิร์ฟลูกลอย, ฟลอตเสิร์ฟ, จัมป์เสิร์ฟ, จัมป์ฟลอตเสิร์ฟ, เสิร์ฟมือล่าง, อันเดอร์แฮนด์เสิร์ฟ, เสิร์ฟท็อปสปิน, ท็อปสปินเสิร์ฟ, สกายบอลเสิร์ฟ, เสิร์ฟสกายบอล, คอมมิตบล็อก, คิลบล็อก, ซอฟต์บล็อก, ลีดบล็อก

## Spellings taken from Thai Wikipedia

The name sheet takes its base from Thai Wikipedia
(`tmp/haikyu/รายชื่อตัวละครในไฮคิว!! คู่ตบฟ้าประทาน.txt`). These names are not on the sheet,
so the bank copies Thai Wikipedia: ซาซายะ ทาเคฮิโตะ, โอบาระ ยูทากะ, อะนะโฮริ ชูอิจิ, โอนากะ วาตารุ,
นุมะจิริ รินทาโร่, อิซากะ โนบุโยชิ, ซึจิยุ อาราตะ, and the nicknames สึกะ and สึกกี้. Two names change:

- Thai Wikipedia gives Fukiage's given name as ฮิโตชิ, but 仁悟 is Jingo. The bank keeps the family name ฟุคิอาเกะ and writes จินโกะ.
- Thai Wikipedia writes Onagawa's given name as ทาโร. The bank writes ทาโร่, as in รินทาโร่.

## Judgement calls

- **Kaneo Yuda.** The wiki titles the page "Kaneo Yuda" but gives no kanji, so the family name is
  not certain. The bank treats Yuda as the family name: ยูดะ คาเนโอะ.
- **Former players count.** Where a school page lists former players, the question says
  "ผู้เล่นหรืออดีตผู้เล่น" and accepts them: Okudake (Johzenji), Isamu Nakashima (Wakutani
  Minami), Moniwa, Kamasaki and Sasaya (Date Tech), and Utsui and Lucio Katō (Shiratorizawa).
  Shiratorizawa's incoming player Nagamatsu is left out.
- **Twins.** Inarizaki's Miya twins have no มิยะ / Miya alias, because both answers would read the same.
  A player types อัตสึมุ or โอซามุ.
- **Rarity against the proposal.** Page counts rise for names that are also common words or
  place names. Lead (ลีดบล็อก) and Matsushima are counted on many pages but stay rare. Inagaki
  (Kakugawa) also stays rare. Fame that page counts miss moves an answer up: Bokuto is N for MSBY,
  Akiteru and the Little Giant are N among Karasuno alumni, and Sugawara and Nishinoya are R.
- **Not used.** Itachiyama names only three players, so it has no question. The 2021 Japan team
  shares its best-known answers with MSBY and Adlers, so it has no question. Kitagawa Daiichi
  shares Oikawa, Iwaizumi, Kindaichi and Kunimi with Aoba Johsai, so it has no question.
- **The app.** `haikyuDaily` is exported but not yet added to `src/app/daily/anime-daily.tsx`.
  The title selection (ticket 05) adds it to the app.
