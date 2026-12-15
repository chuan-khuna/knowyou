"use client";

import { QuizScreen } from "@/components/quiz-screen";
import { attackOnTitanQuiz } from "@/games/attack-on-titan";

/** A client component, because the quiz holds functions a server page can't pass down. */
export function AttackOnTitanQuiz() {
  return (
    <QuizScreen
      quiz={attackOnTitanQuiz}
      title="คุณรู้จัก Attack on Titan ดีแค่ไหน"
      intro={
        <>
          <p>ตอบคำถามเรื่องราวตั้งแต่วันที่วอลล์มาเรียแตก จนถึงตอนจบของมังงะตอนที่ 139 เลือกได้ว่าจะเล่นกี่ข้อ เริ่มจากข้อง่าย ๆ แล้วค่อย ๆ ยากขึ้น</p>
          <p>คำถามสปอยล์ทั้งเรื่องจนถึงตอนจบ ถ้ายังดูไม่จบ ระวังด้วยนะ</p>
          <p>จบแล้วดูคะแนนและระดับของคุณ ไม่มีจับเวลา คิดได้เต็มที่</p>
        </>
      }
    />
  );
}
