import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { workParams } from "@/components/Work/metadata";
import { getProject, profile } from "@/content";

export const alt = "Project card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const generateStaticParams = workParams;

const BG = "#050506",
  BONE = "#efe9df",
  DIM = "rgba(239,233,223,.62)",
  FAINT = "rgba(239,233,223,.38)";

/** Share card: dark, the project title in Instrument Serif, the eyebrow in JetBrains Mono. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProject((await params).slug);
  const [serif, mono] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/InstrumentSerif-Regular.ttf")),
    readFile(join(process.cwd(), "assets/fonts/JetBrainsMono-Medium.ttf")),
  ]);
  const title = p?.title ?? profile.name;
  // the name is already on the card's last line: no eyebrow is better than a repeat
  const eyebrow = p?.eyebrow ?? "";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: `radial-gradient(ellipse 90% 70% at 85% 10%, #15151a 0%, ${BG} 60%)`,
          color: BONE,
        }}
      >
        <div style={{ display: "flex", fontFamily: "JetBrains Mono", fontSize: 22, letterSpacing: 4, color: FAINT }}>{eyebrow}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Instrument Serif, JetBrains Mono",
              fontSize: title.length > 16 ? 112 : 156,
              lineHeight: 1,
              letterSpacing: -3,
            }}
          >
            {title}
          </div>
          {p && (
            <div style={{ display: "flex", marginTop: 22, fontFamily: "Instrument Serif", fontSize: 38, color: DIM, maxWidth: 980 }}>
              {p.oneLiner}
            </div>
          )}
        </div>
        <div style={{ display: "flex", fontFamily: "JetBrains Mono", fontSize: 18, letterSpacing: 3, color: FAINT }}>
          {profile.name.toUpperCase()}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Instrument Serif", data: serif, weight: 400, style: "normal" },
        { name: "JetBrains Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
