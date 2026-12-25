import type { Metadata } from "next";
import { DemoBar } from "@/components/layout/DemoBar";

export const metadata: Metadata = {
  title: "Demo (sample data)",
  // Made-up data shouldn't turn up in search results.
  robots: { index: false },
  description:
    "Interactive views of college football transfers and NIL deals, built on sample data. Players are fictional and dollar amounts are placeholders.",
};

/** Every demo page gets the sample-data bar, so no demo page can appear without it. */
export default function DemoLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <DemoBar />
      {children}
    </>
  );
}
