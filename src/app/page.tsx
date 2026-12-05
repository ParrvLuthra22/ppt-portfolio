import Deck from "@/components/Deck";
import { StaticSite } from "@/components/Static/StaticSite";

export default function Home() {
  return (
    <>
      {/* the portfolio as text: what search engines read, and the fallback when the film can't play */}
      <StaticSite />
      <Deck />
    </>
  );
}
