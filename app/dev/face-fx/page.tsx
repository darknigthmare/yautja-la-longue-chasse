import type { Metadata } from "next";
import YautjaFaceFxLab from "./lab";

export const metadata: Metadata = {
  title: "Atelier visage, camouflage et SFX · Yautja",
  description: "Atelier de calibration technique V267 des visages modulaires, biomask et camouflages.",
  robots: { index: false, follow: false, nocache: true },
};
export default function YautjaFaceFxPage() { return <YautjaFaceFxLab />; }
