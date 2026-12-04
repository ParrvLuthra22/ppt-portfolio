# Visual parity: legacy vs new

1600x900, Chromium + SwiftShader. "Visible" = pixels differing by more than 24/255 in any channel.

| file | scene | beat | bt | visible % | mean diff |
|---|---|---|---|---|---|
| 00-intro-b0.png | intro | 0 | 4.70 | 0.107 | 2.43 |
| 00-intro-b1.png | intro | 1 | 3.70 | 0.101 | 2.41 |
| 01-drishti-b0.png | drishti | 0 | 3.80 | 0.145 | 2.37 |
| 01-drishti-b1.png | drishti | 1 | 4.00 | 0.160 | 2.32 |
| 01-drishti-b2.png | drishti | 2 | 3.90 | 0.160 | 2.30 |
| 01-drishti-b3.png | drishti | 3 | 3.30 | 0.159 | 2.30 |
| 02-vantage-b0.png | vantage | 0 | 3.90 | 0.153 | 2.19 |
| 02-vantage-b1.png | vantage | 1 | 4.70 | 0.149 | 2.21 |
| 02-vantage-b2.png | vantage | 2 | 3.70 | 0.158 | 2.16 |
| 02-vantage-b3.png | vantage | 3 | 3.50 | 0.150 | 2.18 |
| 03-vesper-b0.png | vesper | 0 | 3.60 | 0.273 | 2.67 |
| 03-vesper-b1.png | vesper | 1 | 6.60 | 0.434 | 2.82 |
| 03-vesper-b2.png | vesper | 2 | 3.50 | 3.725 | 7.62 |
| 03-vesper-b3.png | vesper | 3 | 3.70 | 0.477 | 3.45 |
| 03-vesper-b4.png | vesper | 4 | 3.50 | 0.570 | 3.37 |
| 04-agents-b0.png | agents | 0 | 3.50 | 0.139 | 2.36 |
| 04-agents-b1.png | agents | 1 | 3.90 | 0.156 | 2.38 |
| 04-agents-b2.png | agents | 2 | 4.30 | 0.157 | 2.32 |
| 05-upsosh-b0.png | upsosh | 0 | 3.80 | 0.157 | 2.38 |
| 05-upsosh-b1.png | upsosh | 1 | 4.30 | 0.164 | 2.37 |
| 05-upsosh-b2.png | upsosh | 2 | 4.70 | 0.161 | 2.14 |
| 06-experience-b0.png | experience | 0 | 3.70 | 2.289 | 4.67 |
| 06-experience-b1.png | experience | 1 | 3.70 | 1.829 | 4.39 |
| 06-experience-b2.png | experience | 2 | 3.70 | 1.634 | 4.43 |
| 07-wall-b0.png | wall | 0 | 3.90 | 0.151 | 2.83 |
| 07-wall-b1.png | wall | 1 | 3.30 | 0.144 | 2.83 |
| 07-wall-b2.png | wall | 2 | 3.30 | 0.144 | 2.83 |
| 07-wall-b3.png | wall | 3 | 3.30 | 0.143 | 2.83 |
| 07-wall-b4.png | wall | 4 | 3.30 | 0.146 | 2.80 |
| 08-contact-b0.png | contact | 0 | 4.50 | 0.140 | 2.43 |
| 08-contact-b1.png | contact | 1 | 3.90 | 0.147 | 2.43 |
| 08-contact-b2.png | contact | 2 | 4.30 | 0.168 | 2.80 |

Expected differences: the Scroll / Play switch (bottom-left) and its hint are not in legacy (~0.1% everywhere),
nor is the Explore button (top-right, ~0.05% more on every scene that has it).
Vesper's amp/listen/warn and Experience's travel are computed from time rather than integrated per frame, so after
a cold go() they show the settled state autoplay reaches (Vesper beats 2-4 orange, Experience streak offsets), where
legacy shows whatever its smoothers had accumulated.

Console errors: none
