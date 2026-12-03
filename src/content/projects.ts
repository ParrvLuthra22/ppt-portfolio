import type { Project } from "./types";

/*
 * Wording is copied exactly from legacy/index.html (scene text() functions,
 * the CARDS array and the notes arrays). Separators keep legacy spacing:
 * "  ·  " in titles and eyebrows, " · " inside wall-card footers.
 * Anything legacy does not state is left empty with a TODO(parrv).
 */

/* ---------------------------------------------------------------- featured */

export const drishti = {
  slug: "drishti",
  title: "Drishti",
  // TODO(parrv): legacy shows no eyebrow for Drishti (every other featured project has one).
  eyebrow: "",
  oneLiner: "Sanskrit for sight. Real-time situational awareness for CCTV.",
  // TODO(parrv): role — solo build or team? If team, team size and your exact part.
  // TODO(parrv): period — when was Drishti built?
  status: "Open source under MIT",
  stack: ["YOLOv8n", "ByteTrack", "VideoMAE", "LangGraph", "Claude Haiku"],
  links: [{ label: "github.com/ParrvLuthra22/Drishti", href: "https://github.com/ParrvLuthra22/Drishti" }],
  facts: [
    "YOLOv8n finds every person in frame. ByteTrack keeps each one’s identity from frame to frame, so the system knows who is where, and for how long.",
    "A VideoMAE model I fine-tuned on RWF-2000 flags violence as it starts. A LangGraph agent scores the risk; Claude Haiku writes the alert.",
  ],
  // TODO(parrv): architecture — legacy says "6 phases, perception to dashboard" but never names them. Names of the 6 phases?
  stats: [
    { value: "88.74%", label: "F1 on fight detection" },
    { value: "~15 FPS", label: "live on an M3 MacBook" },
    { value: "76 tests", label: "CI green, ruff clean" },
    { value: "6 phases", label: "perception to dashboard" },
    { value: "MIT", label: "github.com/ParrvLuthra22/Drishti" },
  ],
} as const satisfies Project;

export const vantage = {
  slug: "vantage",
  title: "Vantage",
  eyebrow: "AGENT OBSERVABILITY  ·  EVALS",
  oneLiner: "See what your agent actually did.",
  // TODO(parrv): role — solo build or team? If team, your exact part.
  // TODO(parrv): period — when was Vantage built?
  status: "Open source under MIT",
  // TODO(parrv): stack — legacy never lists what Vantage is built with.
  stack: [],
  links: [
    { label: "github.com/ParrvLuthra22/vantage", href: "https://github.com/ParrvLuthra22/vantage" },
    // TODO(parrv): PyPI URL for vantage-sdk (legacy names the package but gives no link).
  ],
  facts: [
    "Self-hosted observability and evaluation for LLM agents.",
    "Every run becomes a trace: the plan, each model call and each tool call, in order, with what went in, what came out and how long it took.",
    "Then it’s scored. Evals run over the traces, so a prompt or model change that quietly breaks the agent shows up before your users find it.",
  ],
  stats: [
    { value: "Self-hosted", label: "your traces stay on your servers" },
    { value: "vantage-sdk", label: "pip install, from PyPI" },
    { value: "MIT", label: "github.com/ParrvLuthra22/vantage" },
  ],
} as const satisfies Project;

export const vesper = {
  slug: "vesper",
  title: "Vesper",
  eyebrow: "AGENT RUNTIME  ·  MACOS",
  oneLiner: "An AI agent for your Mac, with a butler’s manners.",
  // TODO(parrv): role — solo build or team? If team, your exact part.
  // TODO(parrv): period — when was Vesper built?
  // TODO(parrv): status — is Vesper open source / released / in progress?
  stack: ["Groq", "FastAPI", "Tauri", "MCP"],
  // TODO(parrv): links — repo URL for Vesper, if public.
  links: [],
  facts: [
    "Vesper plans with tool calls. A Guardian gate sits between the planner and your Mac, and holds anything risky until you approve it.",
  ],
  stats: [
    { value: "Groq", label: "planning runs off-machine: the Mac is an 8 GB M3" },
    { value: "FastAPI", label: "one gateway for the HUD, tools and memory" },
    { value: "Tauri", label: "the HUD you talk to" },
    { value: "MCP", label: "tools as servers, plus semantic memory" },
  ],
} as const satisfies Project;

export const friday = {
  slug: "friday",
  title: "Friday",
  eyebrow: "BEFORE VESPER",
  oneLiner: "A multi-agent LangGraph assistant for macOS.",
  // TODO(parrv): role — solo build or team? If team, your exact part.
  // TODO(parrv): period — when was Friday built?
  // TODO(parrv): status — is Friday retired, archived, open source?
  stack: ["LangGraph", "Whisper", "Vosk", "Kokoro", "ChromaDB", "AppleScript"],
  // TODO(parrv): links — repo URL for Friday, if public.
  links: [],
  facts: [
    "Whisper, Vosk and Kokoro to listen and speak, ChromaDB for memory, and AppleScript bridges to drive the Mac.",
    "Everything Vesper does better, Friday taught me first.",
  ],
} as const satisfies Project;

export const mmas = {
  slug: "mmas",
  title: "MMAS",
  eyebrow: "MULTI-AGENT RESEARCH SYSTEM",
  oneLiner: "A research pipeline in four roles.",
  // TODO(parrv): what MMAS stands for, if you want it spelled out anywhere.
  // TODO(parrv): role — solo build or team? If team, your exact part.
  // TODO(parrv): period — when was MMAS built?
  // TODO(parrv): status — open source / deployed / archived?
  stack: ["LangChain", "Groq", "Tavily", "Streamlit"],
  // TODO(parrv): links — repo URL and live Streamlit URL for MMAS, if public.
  links: [],
  facts: [
    "Search finds sources, Reader pulls out the facts, Writer drafts, and Critic sends the draft back until it holds up.",
  ],
  architecture: { steps: ["SEARCH", "READER", "WRITER", "CRITIC"] },
} as const satisfies Project;

export const anvil = {
  slug: "anvil",
  title: "Anvil",
  eyebrow: "AI HARNESS HACKATHON 2026  ·  BUILT OVERNIGHT, TEAM OF THREE",
  oneLiner: "An autonomous coding-agent harness.",
  // TODO(parrv): role — team of three: what was your exact part?
  period: "2026",
  status: "v1.0",
  stack: ["Python", "Textual", "Docker"],
  links: [{ label: "github.com/ParrvLuthra22/anvil", href: "https://github.com/ParrvLuthra22/anvil" }],
  facts: [
    "Give it a GitHub issue URL: it clones the repo itself, works inside a Docker sandbox (git worktrees when Docker isn’t there) and runs from a Textual TUI.",
    "multi-language repos",
  ],
  architecture: { steps: ["ISSUE URL", "CLONE", "SANDBOX", "AGENT", "FIX"] },
} as const satisfies Project;

export const upsosh = {
  slug: "upsosh",
  title: "upSosh",
  eyebrow: "CO-FOUNDER AND CTO",
  oneLiner: "Small events, booked in a tap.",
  role: "Co-founder and CTO",
  // TODO(parrv): period — when was upSosh founded / when did you start?
  status: "Live in Delhi NCR and onboarding hosts.",
  stack: ["Razorpay", "Neon Postgres", "Render"],
  // TODO(parrv): links — live URL for upSosh (and repo, if public).
  links: [],
  facts: [
    "Co-founded with Aadit Vachher.",
    "Run clubs, house parties, cooking classes, college speaker nights. Built for 18 to 30 year olds who host them and go to them.",
    "Guests pay through Razorpay, with a flat ₹25 per booking. Live in Delhi NCR and onboarding hosts. We’re talking to hosts and guests before we build more.",
  ],
} as const satisfies Project;

/* -------------------------------------------------------- the wall: cards */

export const creatorlyff = {
  slug: "creatorlyff",
  title: "CreatorLyff",
  eyebrow: "LIVE",
  oneLiner: "A two-sided marketplace that matches brands with creators.",
  // TODO(parrv): role — solo build or team? If team, your exact part.
  // TODO(parrv): period — when was CreatorLyff built?
  status: "Live",
  stack: ["MERN"],
  // TODO(parrv): links — live URL for CreatorLyff (it's tagged LIVE) and repo, if public.
  links: [],
  facts: [],
  wall: { tag: "LIVE", footer: "MERN" },
} as const satisfies Project;

export const lccTracker = {
  slug: "lcc-tracker",
  title: "LCC Opportunity Tracker",
  eyebrow: "TEAM OF FOUR",
  oneLiner:
    "Pulls in off-campus openings, lets LCC admins review them, and gives students one place to find them.",
  // TODO(parrv): role — team of four: what was your exact part?
  // TODO(parrv): period — when was it built?
  // TODO(parrv): status — in use by LCC? live?
  // TODO(parrv): stack — legacy lists features (job ingestion, admin review, student portal), not the stack.
  stack: [],
  // TODO(parrv): links — repo / live URL, if public.
  links: [],
  facts: ["job ingestion", "admin review", "student portal"],
  wall: { tag: "TEAM OF FOUR", footer: "job ingestion · admin review · student portal" },
} as const satisfies Project;

export const echosphere = {
  slug: "echosphere",
  title: "EchoSphere",
  eyebrow: "VOICE AI HACKATHON",
  oneLiner: "Incident Commander: a real-time voice agent built on Agora Conversational AI, as a team of two.",
  // TODO(parrv): role — team of two: what was your exact part?
  // TODO(parrv): period — which hackathon, and when?
  // TODO(parrv): status — any placing or result at the hackathon?
  stack: ["Agora Conversational AI"],
  // TODO(parrv): links — repo / demo URL, if public.
  links: [],
  facts: [],
  wall: { tag: "VOICE AI HACKATHON", footer: "Agora Conversational AI" },
} as const satisfies Project;

export const complaintDashboard = {
  slug: "complaint-dashboard",
  title: "Complaint dashboard",
  eyebrow: "AI",
  oneLiner: "Complaint analysis with a dual-engine architecture.",
  // TODO(parrv): role — solo, team or client build?
  // TODO(parrv): period — when was it built?
  // TODO(parrv): status — live / in use / archived?
  stack: ["Groq", "Next.js", "Neon", "Prisma"],
  // TODO(parrv): links — repo / live URL, if public.
  links: [],
  facts: [],
  wall: { tag: "AI", footer: "Groq · Next.js · Neon · Prisma" },
} as const satisfies Project;

export const garmentPos = {
  slug: "garment-pos",
  title: "Garment shop POS",
  eyebrow: "RETAIL",
  oneLiner: "Point of sale for a garment shop, with barcode scanning over Wi-Fi.",
  // TODO(parrv): role — legacy notes call it a client build; solo or team?
  // TODO(parrv): period — when was it built?
  // TODO(parrv): status — in use at the shop?
  stack: ["Next.js", "SQLite"],
  // TODO(parrv): links — none expected for a client build; confirm.
  links: [],
  facts: [],
  wall: { tag: "RETAIL", footer: "Next.js · SQLite" },
} as const satisfies Project;

export const dermFunnel = {
  slug: "derm-funnel",
  title: "Dermatologist funnel",
  eyebrow: "HEALTHCARE",
  oneLiner: "A patient funnel kit for a dermatologist, with PhonePe payments.",
  // TODO(parrv): role — legacy notes call it a client build; solo or team?
  // TODO(parrv): period — when was it built?
  // TODO(parrv): status — live?
  stack: ["Next.js", "AWS RDS", "PhonePe"],
  // TODO(parrv): links — live URL, if you can share it.
  links: [],
  facts: [],
  wall: { tag: "HEALTHCARE", footer: "Next.js · AWS RDS" },
} as const satisfies Project;

export const dripTheka = {
  slug: "drip-theka",
  title: "Drip Theka",
  eyebrow: "BRAND  ·  CO-FOUNDER",
  oneLiner:
    "A streetwear label I co-founded and run tech for. Pre-order drops, reserved with a 30% deposit.",
  role: "Co-founder",
  // TODO(parrv): period — when did Drip Theka launch?
  // TODO(parrv): status — live?
  stack: ["Next.js 15", "Neon", "Drizzle", "Razorpay"],
  // TODO(parrv): links — live store URL.
  links: [],
  facts: [],
  wall: { tag: "BRAND  ·  CO-FOUNDER", footer: "Next.js 15 · Neon · Drizzle · Razorpay" },
} as const satisfies Project;

export const zuary = {
  slug: "zuary",
  title: "ZU▲RY",
  eyebrow: "BRAND",
  oneLiner: "Premium Indian trousers. Cut sharp.",
  // TODO(parrv): role — your brand, or a client build? Exact part.
  // TODO(parrv): period — when did it launch?
  // TODO(parrv): status — live?
  stack: ["Next.js 15", "Neon", "Drizzle", "Razorpay", "Vercel"],
  // TODO(parrv): links — live store URL.
  links: [],
  facts: [],
  wall: { tag: "BRAND", footer: "Next.js 15 · Neon · Drizzle · Razorpay · Vercel" },
} as const satisfies Project;

export const coolcliq = {
  slug: "coolcliq",
  title: "CoolCliq",
  eyebrow: "SAAS",
  oneLiner: "A suite of four products: BrandOS, Trendly, 360SMM and AIFUNNEL.",
  // TODO(parrv): role — your product, team, or client build? Exact part.
  // TODO(parrv): period — when was it built?
  // TODO(parrv): status — live?
  stack: ["Next.js"],
  // TODO(parrv): links — live URL.
  links: [],
  facts: [],
  wall: { tag: "SAAS", footer: "Next.js" },
} as const satisfies Project;

export const decisionReplay = {
  slug: "decision-replay",
  title: "Decision Replay",
  eyebrow: "HIRING CHALLENGE",
  oneLiner: "My entry for Wispr Flow’s seven-day hiring challenge.",
  // TODO(parrv): role — legacy says "my entry"; confirm it was solo.
  // TODO(parrv): period — when was the challenge?
  // TODO(parrv): status — outcome of the challenge, if you want it shown.
  // TODO(parrv): stack — legacy only says "built in a week".
  stack: [],
  // TODO(parrv): links — repo / demo URL, if public.
  links: [],
  facts: ["built in a week"],
  wall: { tag: "HIRING CHALLENGE", footer: "built in a week" },
} as const satisfies Project;

/* ----------------------------------------------------------------- indexes */

export const projects = {
  drishti,
  vantage,
  vesper,
  friday,
  mmas,
  anvil,
  upsosh,
  creatorlyff,
  "lcc-tracker": lccTracker,
  echosphere,
  "complaint-dashboard": complaintDashboard,
  "garment-pos": garmentPos,
  "derm-funnel": dermFunnel,
  "drip-theka": dripTheka,
  zuary,
  coolcliq,
  "decision-replay": decisionReplay,
} as const satisfies Record<string, Project>;

export type ProjectSlug = keyof typeof projects;

/** Wall cards in legacy order (two per beat). */
export const wallProjects = [
  creatorlyff,
  lccTracker,
  echosphere,
  complaintDashboard,
  garmentPos,
  dermFunnel,
  dripTheka,
  zuary,
  coolcliq,
  decisionReplay,
] as const satisfies readonly Project[];
