# Visual parity: legacy vs new

1600x900, Chromium + SwiftShader. "Visible" = pixels differing by more than 24/255 in any channel.

| file | scene | beat | bt | visible % | mean diff |
|---|---|---|---|---|---|
| 00-intro-b0.png | intro | 0 | 4.70 | 0.097 | 2.42 |
| 00-intro-b1.png | intro | 1 | 3.70 | 0.090 | 2.41 |
| 01-drishti-b0.png | drishti | 0 | 3.80 | 0.136 | 2.37 |
| 01-drishti-b1.png | drishti | 1 | 4.00 | 0.154 | 2.32 |
| 01-drishti-b2.png | drishti | 2 | 3.90 | 0.156 | 2.30 |
| 01-drishti-b3.png | drishti | 3 | 3.30 | 0.156 | 2.30 |
| 02-vantage-b0.png | vantage | 0 | 3.90 | 0.216 | 2.27 |
| 02-vantage-b1.png | vantage | 1 | 4.70 | 0.137 | 2.20 |
| 02-vantage-b2.png | vantage | 2 | 3.70 | 0.152 | 2.15 |
| 02-vantage-b3.png | vantage | 3 | 3.50 | 0.149 | 2.18 |
| 03-vesper-b0.png | vesper | 0 | 3.60 | 0.340 | 2.75 |
| 03-vesper-b1.png | vesper | 1 | 6.60 | 0.433 | 2.81 |
| 03-vesper-b2.png | vesper | 2 | 3.50 | 3.717 | 7.62 |
| 03-vesper-b3.png | vesper | 3 | 3.70 | 0.474 | 3.44 |
| 03-vesper-b4.png | vesper | 4 | 3.50 | 0.555 | 3.37 |
| 04-agents-b0.png | agents | 0 | 3.50 | 0.206 | 2.44 |
| 04-agents-b1.png | agents | 1 | 3.90 | 0.136 | 2.38 |
| 04-agents-b2.png | agents | 2 | 4.30 | 0.138 | 2.31 |
| 05-upsosh-b0.png | upsosh | 0 | 3.80 | 0.340 | 2.59 |
| 05-upsosh-b1.png | upsosh | 1 | 4.30 | 0.136 | 2.36 |
| 05-upsosh-b2.png | upsosh | 2 | 4.70 | 0.157 | 2.14 |
| 06-experience-b0.png | experience | 0 | 3.70 | 2.287 | 4.66 |
| 06-experience-b1.png | experience | 1 | 3.70 | 1.817 | 4.39 |
| 06-experience-b2.png | experience | 2 | 3.70 | 1.607 | 4.42 |
| 07-wall-b0.png | wall | 0 | 3.90 | 0.137 | 2.81 |
| 07-wall-b1.png | wall | 1 | 3.30 | 0.137 | 2.82 |
| 07-wall-b2.png | wall | 2 | 3.30 | 0.137 | 2.82 |
| 07-wall-b3.png | wall | 3 | 3.30 | 0.137 | 2.82 |
| 07-wall-b4.png | wall | 4 | 3.30 | 0.138 | 2.79 |
| 08-contact-b0.png | contact | 0 | 4.50 | 0.136 | 2.43 |
| 08-contact-b1.png | contact | 1 | 3.90 | 0.137 | 2.42 |
| 08-contact-b2.png | contact | 2 | 4.30 | 0.160 | 2.79 |

Expected differences: the Scroll / Play switch (bottom-left) and its hint are not in legacy (~0.1% everywhere),
nor is the Explore button (top-right, ~0.05% more on every scene that has it),
nor the "Open project" pill on the last beat of each project scene.
Vesper's amp/listen/warn and Experience's travel are computed from time rather than integrated per frame, so after
a cold go() they show the settled state autoplay reaches (Vesper beats 2-4 orange, Experience streak offsets), where
legacy shows whatever its smoothers had accumulated.

Console errors: none
