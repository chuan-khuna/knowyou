# Solo Leveling open questions: notes for review

Ticket: `.scratch/anime-daily/issues/13-open-questions-solo-leveling.md`. Bank:
`src/games/solo-leveling/open-questions.json` (20 questions, drafted from `tmp/solo-leveling/`).

## Thai spellings with no source

No name sheet, glossary, quiz question or Thai Wikipedia line backs these. Correct any that fans
spell otherwise; each appears as the canonical (first) name unless marked alias.

- **Hunters Guild** (`hunters-guild-member`): ชินซอกจิน (Shin Seokjin), อีกอนอุก (Lee Geonguk),
  มยองชอล (Myung-chul), คิมอึนซู (Kim Eunsoo), อีซองกู (Lee Sung-Gu).
- **White Tiger Guild** (`white-tiger-guild-member`): แบคมีโฮ (Baek Miho), ยุนกีจุง (Yoon Kijoong),
  โกมยองฮวาน (Go Myung-Hwan), จูซองชาน (Joo Sungchan).
- **Scavenger Guild** (`scavenger-guild-member`): ลอร่า (Laura), แรนดอล์ฟ (Randolph),
  เดเร็ก จอห์นสัน (Derek Johson, as the wiki spells it), เจอรัลด์ (Gerald).
- **Insects Dungeon raid** (`insects-dungeon-raider`): โชคยูฮวาน (Cho Kyuhwan), อีชอลจิน
  (Lee Chul-Jin), กูจุนแท (Goo Juntae), ซอกมิน (Sukmin), จินซอก (Jinsuk).
- **First Double Dungeon raid** (`double-dungeon-raider`): พัคบอมชิก (Park Beom-Shik),
  จูแจฮวาน (Joo Jae-Hwan).
- **Skills** (`jinwoo-passive-skill`): อายุยืน (Longevity), ภูมิคุ้มกัน (Immunity).
- **Quests** (`system-quest`): รวบรวมวิญญาณปีศาจ (Collect Demon Souls!).
- **Dungeons** (`jinwoo-dungeon`): ประตูกิลด์ฮันเตอร์ส, alias ดันเจี้ยนกิลด์ฮันเตอร์ส (Hunters
  Guild Gate); ประตูแรงก์ A ปูซาน, aliases ประตูปูซาน, ดันเจี้ยนปูซาน (Busan A-Rank Gate); alias
  ดันเจี้ยนประตูแดง.
- **Magic beasts** (`s-rank-magic-beast`, `magic-beast-species`): ยักษ์ดิน (Earth Giant),
  อาร์คลิช (Arch Lich), นาคา (Nagas; the quiz has บอสนาคา), เยติ (Yetis), โกเลมหิน (Stone Golem),
  โกเลมดิน (Earth Golems), โอเกอร์สองหัว (Twin-Headed Ogres), ไรคานเขี้ยวเหล็ก and alias ไรคาน
  (Steel-Fanged Raikan; the quiz used หมาป่าเขี้ยวเหล็ก only as a decoy), alias ออร์ค.
- **Items** (`jinwoo-inventory-item`): กุญแจปราสาทปีศาจ (Demon Castle Key), ยาฟื้นฟูมานา
  (Mana Potion), ยาฟื้นฟูพลังชีวิต (Healing Potion), เขาของวัลแคน (Vulcan's Horn),
  กุญแจประตูปราสาท (Castle Door Key), ใบอนุญาตเข้าชั้น (Entry Permit), เขาปีศาจชั้นต่ำ
  (Low-Grade Demon's Horn).
- **Class aliases** (`hunter-class`): นักสู้, จอมเวท, ผู้รักษา, นักฆ่า, and แทงค์ as an alias of
  แทงเกอร์. The name sheet says never to write แทงค์ for the class; it is accepted as a typed
  answer only, and the canonical name stays แทงเกอร์.

Spellings taken from Thai Wikipedia (`โซโลเลเวลลิง.txt`) rather than the name sheet: เคย์,
ฟุจิชิมะ ทัทสึมิ, อิซาวะ อิปเป, ซอจีอู (wiki: ซอ จีอู), and the aliases เบรุ, ซูกิโมโต้ เรจิ,
คุมาโมโต้ อสึกิ, ชิมิสุ อาคาริ, คิมชูล, โกไลแอธ.

## Scope calls

- Left out as Ragnarok, revised-timeline or novel-only: Sung Suho, Hyeonmoo Gang, Choi Hasul
  and Seo Jiwoo as S-Ranks; the Black Tortoise, Woojin, Asura and Hyena guilds; the Pyeongtaek,
  Gwanak Mountain, Pyramid and Seoul Station Field dungeons; Antares' Fangs; Titans, Mummies and
  the Ragnarok beasts; Suho's shadows. Chivalry and Courage guilds are left out because no saved
  page says which story they belong to.
- Seo Jiwoo stays in `hunters-guild-member`: the Hunters Guild Gate page lists her as an A-Rank
  survivor in the main story.
- `korean-s-rank` accepts Hwang Dongsoo, Korean-born but listed under America on the S-Rank page.
- `draw-sword-s-rank` cites the Draw Sword Guild page, not S-Rank: the S-Rank page glues a
  country tag onto some names ("Minoru HoshinoJP"), so the check could not find them there.
- `jinwoo-passive-skill`: Longevity and Immunity come from the Sung Jinwoo page's skill list;
  the page does not say which chapter gives them.

## Rarity calls that differ from the proposal

The proposal counts pages, which misleads where a name is a common word or an anime headline
sits on few pages. Moved by judgement: ยักษ์ (Giants) down from N, since "Giant" is on many
pages; แทงเกอร์ down to R, since "Tank" counts the shadow; มินบยองกยู down to SSR as a shadow;
เบลเลียน to R; แอนทาเรส to R; ซองจินอู to N as a Monarch; กริชของราชาปีศาจ and เจตจำนงฟื้นฟู
up, as anime-famous items on few pages; ประตูแรงก์ A ปูซาน to SSR, as a webtoon-only gate.
