import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { DuelView } from "@/components/rivals/DuelView";
import { LATEST_SEASON } from "@/lib/explore/data";
import { canonicalPair, describeDuel, getDuel, PAIR_SLUGS } from "@/lib/rivals/rivals";

type Props = { params: Promise<{ pair: string }> };

export const generateStaticParams = () => PAIR_SLUGS.map((pair) => ({ pair }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const duel = getDuel((await params).pair);
  if (!duel) return {};
  return {
    title: `${duel.a.school} against ${duel.b.school}: team budgets`,
    description: `${describeDuel(duel)} Every shared sport compared, ${LATEST_SEASON}.`,
    alternates: { canonical: `/rivals/${duel.slug}` },
  };
}

export default async function RivalPairPage({ params }: Props) {
  const { pair } = await params;
  const canonical = canonicalPair(pair);
  if (!canonical) notFound();
  // Texas-Oklahoma and Oklahoma-Texas are the same page.
  if (canonical !== pair) permanentRedirect(`/rivals/${canonical}`);
  return <DuelView duel={getDuel(pair)!} />;
}
