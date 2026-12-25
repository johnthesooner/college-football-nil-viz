import type { Metadata } from "next";
import { DuelView } from "@/components/rivals/DuelView";
import { DEFAULT_PAIR, getDuel } from "@/lib/rivals/rivals";

export const metadata: Metadata = {
  title: "Rivals: compare any two schools",
  description: "Pick two Southeastern Conference schools and see which one reports more spending, sport by sport.",
  alternates: { canonical: "/rivals" },
};

export default function RivalsPage() {
  return <DuelView duel={getDuel(DEFAULT_PAIR)!} />;
}
