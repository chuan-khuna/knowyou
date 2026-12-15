import type { Metadata } from "next";
import { AttackOnTitanQuiz } from "@/app/attack-on-titan/attack-on-titan-quiz";

export const metadata: Metadata = {
  title: "คุณรู้จัก Attack on Titan ดีแค่ไหน · byou",
  description: "ตอบคำถามแล้วดูว่าคุณเป็นทหารระดับไหน",
};

export default function Page() {
  return <AttackOnTitanQuiz />;
}
