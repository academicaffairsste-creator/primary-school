import type { Metadata } from "next";
import { GamePage } from "@/components/game/game-page";

export const metadata: Metadata = { title: "Trò chơi lớp học" };

export default function Page() {
  return <GamePage />;
}
