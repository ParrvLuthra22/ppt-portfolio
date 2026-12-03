# Visual parity: legacy vs new

1600x900, Chromium + SwiftShader. "Visible" = pixels differing by more than 24/255 in any channel.

| file | scene | beat | bt | visible % | mean diff |
|---|---|---|---|---|---|
| 00-intro-b0.png | intro | 0 | 4.70 | 0.096 | 2.42 |
| 00-intro-b1.png | intro | 1 | 3.70 | 0.090 | 2.40 |
| 01-drishti-b0.png | drishti | 0 | 3.80 | 0.102 | 2.34 |
| 01-drishti-b1.png | drishti | 1 | 4.00 | 0.120 | 2.28 |
| 01-drishti-b2.png | drishti | 2 | 3.90 | 0.118 | 2.26 |
| 01-drishti-b3.png | drishti | 3 | 3.30 | 0.124 | 2.26 |
| 02-vantage-b0.png | vantage | 0 | 3.90 | 0.114 | 2.15 |
| 02-vantage-b1.png | vantage | 1 | 4.70 | 0.103 | 2.17 |
| 02-vantage-b2.png | vantage | 2 | 3.70 | 0.117 | 2.11 |
| 02-vantage-b3.png | vantage | 3 | 3.50 | 0.114 | 2.14 |
| 03-vesper-b0.png | vesper | 0 | 3.60 | 0.236 | 2.64 |
| 03-vesper-b1.png | vesper | 1 | 6.60 | 0.401 | 2.78 |
| 03-vesper-b2.png | vesper | 2 | 3.50 | 3.681 | 7.59 |
| 03-vesper-b3.png | vesper | 3 | 3.70 | 0.440 | 3.41 |
| 03-vesper-b4.png | vesper | 4 | 3.50 | 0.520 | 3.33 |
| 04-agents-b0.png | agents | 0 | 3.50 | 0.103 | 2.32 |
| 04-agents-b1.png | agents | 1 | 3.90 | 0.103 | 2.34 |
| 04-agents-b2.png | agents | 2 | 4.30 | 0.103 | 2.27 |
| 05-upsosh-b0.png | upsosh | 0 | 3.80 | 0.102 | 2.34 |
| 05-upsosh-b1.png | upsosh | 1 | 4.30 | 0.101 | 2.32 |
| 05-upsosh-b2.png | upsosh | 2 | 4.70 | 0.122 | 2.10 |
| 06-experience-b0.png | experience | 0 | 3.70 | 2.282 | 4.66 |
| 06-experience-b1.png | experience | 1 | 3.70 | 1.816 | 4.39 |
| 06-experience-b2.png | experience | 2 | 3.70 | 1.607 | 4.42 |
| 07-wall-b0.png | wall | 0 | 3.90 | 0.102 | 2.78 |
| 07-wall-b1.png | wall | 1 | 3.30 | 0.102 | 2.78 |
| 07-wall-b2.png | wall | 2 | 3.30 | 0.103 | 2.79 |
| 07-wall-b3.png | wall | 3 | 3.30 | 0.103 | 2.79 |
| 07-wall-b4.png | wall | 4 | 3.30 | 0.103 | 2.76 |
| 08-contact-b0.png | contact | 0 | 4.50 | 0.102 | 2.39 |
| 08-contact-b1.png | contact | 1 | 3.90 | 0.102 | 2.39 |
| 08-contact-b2.png | contact | 2 | 4.30 | 0.126 | 2.75 |

Expected differences: the Scroll / Play switch (bottom-left) and its hint are not in legacy (~0.1% everywhere).
Vesper's amp/listen/warn and Experience's travel are computed from time rather than integrated per frame, so after
a cold go() they show the settled state autoplay reaches (Vesper beats 2-4 orange, Experience streak offsets), where
legacy shows whatever its smoothers had accumulated.

Console errors: none
