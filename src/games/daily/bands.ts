import type { ScoreBand } from "@/games/quiz";

/** Fan titles over a daily's total, lowest first, covering 0 to MAX_POINTS (217) with no gap or overlap. */
export const RESULT_BANDS: readonly ScoreBand[] = [
  { min: 0, max: 19, title: "แฟนผ่านทาง", line: "รู้จักแต่ตัวเอกหน้าปก ลองดูเฉลยแล้วกลับมาใหม่พรุ่งนี้" },
  { min: 20, max: 49, title: "นักดูตามกระแส", line: "ชื่อดังตอบได้ครบ แต่ตัวรองยังหลบสายตาคุณอยู่" },
  { min: 50, max: 89, title: "สายดูจบทุกภาค", line: "ตัวหลักจำได้หมด แถมยังขุดชื่อแรร์ขึ้นมาได้บ้างแล้ว" },
  { min: 90, max: 139, title: "สายอ่านมังงะล่วงหน้า", line: "ชื่อที่คนส่วนใหญ่ลืมไปแล้ว คุณยังจำได้แม่น" },
  { min: 140, max: 217, title: "นักสะสม UR", line: "ทุกชื่อที่คุณตอบหายากระดับตำนาน วิกิยังต้องมาถามคุณ" },
];
