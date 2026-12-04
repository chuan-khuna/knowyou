import type { Metadata } from "next";
import { IsanNativeQuiz } from "@/app/isan-native/isan-native-quiz";

export const metadata: Metadata = {
  title: "คุณเป็นคนอีสานเนทีฟรึป่าว · byou",
  description: "ตอบคำถามภาษาและวัฒนธรรมอีสาน ข้อละ 30 วินาที แล้วดูว่าคุณเป็นคนอีสานแท้แค่ไหน",
};

export default function Page() {
  return <IsanNativeQuiz />;
}
