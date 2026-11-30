import type { Metadata } from "next";
import { AnimeDaily } from "@/app/rarest/anime-daily";

export const metadata: Metadata = {
  title: "ตอบให้แรร์ · byou",
  description: "7 คำถามต่อวัน พิมพ์ชื่อที่นึกออก ชื่อยิ่งแรร์ยิ่งได้แต้มมาก",
};

export default function Page() {
  return <AnimeDaily />;
}
