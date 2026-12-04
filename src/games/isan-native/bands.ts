import type { ScoreBand } from "@/games/quiz";

/** How native the player's Isan is, lowest first, covering 0 to 20 with no gap or overlap. 13 and up is native. */
export const SCORE_BANDS: readonly ScoreBand[] = [
  { min: 0, max: 4, title: "คนต่างถิ่น", line: "เว้าอีสานยังบ่เป็นจักคำ ลองไปกินข้าวเหนียวกับหมู่อีสานจักมื้อเด้อ" },
  { min: 5, max: 8, title: "ลูกหลานหัดเว้า", line: "ฟังออกบ้างแล้ว แต่ยังต้องถามแม่ใหญ่อีกหลายคำ" },
  { min: 9, max: 12, title: "อีสานพลัดถิ่น", line: "เว้าได้ ฟังออก แต่คำผู้เฒ่าเริ่มหลงลืมไปแล้ว" },
  { min: 13, max: 16, title: "อีสานเนทีฟ", line: "คนอีสานแท้ๆ คำเว้าก็ฮู้ ฮีตคองก็ฮู้" },
  { min: 17, max: 20, title: "ผู้เฒ่ายังยอม", line: "คำเก่าที่คนรุ่นใหม่ลืมไปแล้ว เจ้ายังจำได้หมด" },
];
