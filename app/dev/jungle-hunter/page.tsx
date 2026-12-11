import type { Metadata } from "next";
import JungleHunterLabV3 from "./lab";

export const metadata: Metadata = {
  title: "Jungle Hunter · Apparence et vues indépendantes",
  description: "Étalon du personnage modulaire : identité commune, couleurs et registre des vues indépendantes.",
  robots: { index: false, follow: false, nocache: true },
};

export default function JungleHunterPage() { return <JungleHunterLabV3 />; }
