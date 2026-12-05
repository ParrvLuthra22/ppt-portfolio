import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { seo } from "@/content";

/** The "PL" monogram: Instrument Serif in bone on black, for the favicon and the home screen icon. */
export async function monogram(px: number): Promise<ImageResponse> {
  const serif = await readFile(join(process.cwd(), "assets/fonts/InstrumentSerif-Regular.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#050506",
          color: "#efe9df",
          fontFamily: "Instrument Serif",
          fontSize: px * 0.56,
          letterSpacing: -px * 0.02,
          paddingBottom: px * 0.06,
        }}
      >
        {seo.monogram}
      </div>
    ),
    { width: px, height: px, fonts: [{ name: "Instrument Serif", data: serif, style: "normal", weight: 400 }] },
  );
}
