"use client";

import { QuizScreen } from "@/components/quiz-screen";
import { isanNativeQuiz } from "@/games/isan-native";

/** A client component, because the quiz holds functions a server page can't pass down. */
export function IsanNativeQuiz() {
  return (
    <QuizScreen
      quiz={isanNativeQuiz}
      title="คุณเป็นคนอีสานเนทีฟรึป่าว"
      intro={
        <>
          <p>คำเว้า คำผู้เฒ่า ของกินในครัว ญาติพี่น้อง ฮีตสิบสองและผญา เลือกได้ว่าจะเล่นกี่ข้อ เริ่มจากคำที่ได้ยินทุกวันแล้วค่อย ๆ ลึกลงไปถึงคำที่มีแต่ผู้เฒ่ายังใช้</p>
          <p>ข้อละ 30 วินาที หมดเวลานับว่าผิด จบแล้วดูคะแนนว่าคุณเป็นอีสานแท้แค่ไหน</p>
        </>
      }
    />
  );
}
