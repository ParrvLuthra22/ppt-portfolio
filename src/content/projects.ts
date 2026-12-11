import type { Project } from "./types";

/*
 * Wording is copied exactly from legacy/index.html (scene text() functions,
 * the CARDS array and the notes arrays). Separators keep legacy spacing:
 * "  ·  " in titles and eyebrows, " · " inside wall-card footers.
 * Anything legacy does not state is left empty with a TODO(parrv).
 */

/* ---------------------------------------------------------------- featured */

const drishtiFacts = [
  "YOLOv8n finds every person in frame. ByteTrack keeps each one’s identity from frame to frame, so the system knows who is where, and for how long.",
  "A VideoMAE model I fine-tuned on RWF-2000 flags violence as it starts. A LangGraph agent scores the risk; Claude Haiku writes the alert.",
] as const;
const drishtiStack = ["YOLOv8n", "ByteTrack", "VideoMAE", "LangGraph", "Claude Haiku"] as const;

export const drishti = {
  slug: "drishti",
  title: "Drishti",
  // TODO(parrv): legacy shows no eyebrow for Drishti (every other featured project has one).
  eyebrow: "",
  oneLiner: "Sanskrit for sight. Real-time situational awareness for CCTV.",
  // TODO(parrv): role — solo build or team? If team, team size and your exact part.
  // TODO(parrv): period — when was Drishti built?
  status: "Open source under MIT",
  stack: drishtiStack,
  links: [
    { label: "github.com/ParrvLuthra22/Drishti", href: "https://github.com/ParrvLuthra22/Drishti" },
    { label: "huggingface.co/Parrv/drishti-fight-detector", href: "https://huggingface.co/Parrv/drishti-fight-detector", kind: "Model on Hugging Face" },
  ],
  facts: drishtiFacts,
  /* Explore mode. Monitor titles and live counts come from the simulation (see scenes.drishti.demo). */
  hotspots: {
    monitor: { title: "Camera feed", body: drishtiFacts[0], demo: true },
    focus: { title: "Fight detection", body: `${drishtiStack.join("  →  ")}\n\n${drishtiFacts[1]}`, demo: true },
  },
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
  install: 'pip install "git+https://github.com/ParrvLuthra22/vantage.git#subdirectory=packages/sdk"',
  oneLiner: "See what your agent actually did.",
  // TODO(parrv): role — solo build or team? If team, your exact part.
  // TODO(parrv): period — when was Vantage built?
  status: "Open source under MIT",
  // TODO(parrv): stack — legacy never lists what Vantage is built with.
  stack: [],
  links: [
    { label: "github.com/ParrvLuthra22/vantage", href: "https://github.com/ParrvLuthra22/vantage" },
  ],
  facts: [
    "Self-hosted observability and evaluation for LLM agents.",
    "Every run becomes a trace: the plan, each model call and each tool call, in order, with what went in, what came out and how long it took.",
    "Then it’s scored. Evals run over the traces, so a prompt or model change that quietly breaks the agent shows up before your users find it.",
  ],
  /* Explore mode: one card per span of the illustrative trace, keyed by span label. */
  hotspots: {
    "agent.run": { title: "agent.run", body: "In: “How do I rotate an API key?”\nOut: a two-step answer with one source", demo: true },
    "llm · plan": { title: "llm · plan", body: "In: the question and the tool list\nOut: search the docs, read, then answer", demo: true },
    "tool · search_docs": { title: "tool · search_docs", body: "In: query “rotate API key”\nOut: 3 matching pages", demo: true },
    "llm · read results": { title: "llm · read results", body: "In: 3 page summaries\nOut: fetch the settings page in full", demo: true },
    "tool · fetch_url": { title: "tool · fetch_url", body: "In: the settings page URL\nOut: nothing; the call timed out", demo: true },
    "tool · fetch_url · retry": { title: "tool · fetch_url · retry", body: "In: the same URL, second attempt\nOut: the page text", demo: true },
    "llm · answer": { title: "llm · answer", body: "In: the page text\nOut: the final answer, citing the page", demo: true },
  },
  stats: [
    { value: "Self-hosted", label: "your traces stay on your servers" },
    { value: "vantage-observability", label: "install from GitHub" },
    { value: "MIT", label: "github.com/ParrvLuthra22/vantage" },
  ],
} as const satisfies Project;

const vesperFacts = [
  "Vesper plans with tool calls. A Guardian gate sits between the planner and your Mac, and holds anything risky until you approve it.",
] as const;

export const vesper = {
  slug: "vesper",
  title: "Vesper",
  eyebrow: "AGENT RUNTIME  ·  MACOS",
  oneLiner: "An AI agent for your Mac, with a butler’s manners.",
  // TODO(parrv): role — solo build or team? If team, your exact part.
  // TODO(parrv): period — when was Vesper built?
  // TODO(parrv): status — is Vesper open source / released / in progress?
  stack: ["Groq", "FastAPI", "Tauri", "MCP"],
  links: [
    { label: "github.com/ParrvLuthra22/vesper", href: "https://github.com/ParrvLuthra22/vesper" },
  ],
  facts: vesperFacts,
  /* Explore mode. The orb's states are how the deck draws Vesper; the rings are a reading of the fact above. */
  hotspots: {
    orb: {
      title: "Vesper",
      body: "Listening: the rings swell while you talk.\nSpeaking: the orb pulses with Vesper’s voice.\nGuardian: it turns red and waits for your yes before anything risky runs.",
    },
    guardian: { title: "The Guardian gate", body: vesperFacts[0] },
    planner: { title: "The planner", body: "Vesper plans with tool calls. Planning runs on Groq, off the Mac." },
    tools: { title: "MCP tool servers", body: "Tools run as MCP servers, beside a semantic memory, behind one FastAPI gateway." },
  },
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
  links: [
    { label: "github.com/ParrvLuthra22/aiassistantadvanced", href: "https://github.com/ParrvLuthra22/aiassistantadvanced" },
  ],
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
  links: [
    { label: "github.com/ParrvLuthra22/MMAS", href: "https://github.com/ParrvLuthra22/MMAS" },
    { label: "multimodelagentsystem.streamlit.app", href: "https://multimodelagentsystem.streamlit.app/", kind: "Live demo (may take ~30 s to wake)" },
  ],
  facts: [
    "Search finds sources, Reader pulls out the facts, Writer drafts, and Critic sends the draft back until it holds up.",
  ],
  architecture: { steps: ["SEARCH", "READER", "WRITER", "CRITIC"] },
  /* Explore mode: each node's job, split from the fact above. */
  hotspots: {
    SEARCH: { title: "Search", body: "Finds sources." },
    READER: { title: "Reader", body: "Pulls out the facts." },
    WRITER: { title: "Writer", body: "Drafts." },
    CRITIC: { title: "Critic", body: "Sends the draft back until it holds up." },
  },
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
  links: [
    { label: "github.com/ParrvLuthra22/anvil", href: "https://github.com/ParrvLuthra22/anvil" },
  ],
  facts: [
    "Give it a GitHub issue URL: it clones the repo itself, works inside a Docker sandbox (git worktrees when Docker isn’t there) and runs from a Textual TUI.",
    "multi-language repos",
  ],
  architecture: { steps: ["ISSUE URL", "CLONE", "SANDBOX", "AGENT", "FIX"] },
  /* Explore mode: each step, from the first fact above. */
  hotspots: {
    "ISSUE URL": { title: "Issue URL", body: "You give it a GitHub issue URL." },
    CLONE: { title: "Clone", body: "It clones the repo itself." },
    SANDBOX: { title: "Sandbox", body: "It works inside a Docker sandbox, or git worktrees when Docker isn’t there." },
    AGENT: { title: "Agent", body: "The agent works the issue; you follow it from a Textual TUI." },
    FIX: { title: "Fix", body: "What comes back: a fix for the issue." },
  },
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
  /* Explore mode: the map pins are illustrative; each card's title is the pin's event type. */
  hotspots: {
    pin: { title: "Event", body: "An example of the small events upSosh lists. Free to host, ₹25 flat to book.", demo: true },
  },
  links: [
    { label: "github.com/ParrvLuthra22/upSosh", href: "https://github.com/ParrvLuthra22/upSosh" },
    { label: "up-sosh.vercel.app", href: "https://up-sosh.vercel.app/" },
  ],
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
  links: [
    { label: "github.com/ParrvLuthra22/creatormarketplace", href: "https://github.com/ParrvLuthra22/creatormarketplace" },
    { label: "creatormarketplace.vercel.app", href: "https://creatormarketplace.vercel.app" },
  ],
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
  links: [
    { label: "github.com/ParrvLuthra22/lcc-scraper", href: "https://github.com/ParrvLuthra22/lcc-scraper" },
  ],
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
  links: [
    { label: "github.com/ParrvLuthra22/aicomplaintregistrationdashboard", href: "https://github.com/ParrvLuthra22/aicomplaintregistrationdashboard" },
  ],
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
  links: [
    { label: "github.com/ParrvLuthra22/garment-pos", href: "https://github.com/ParrvLuthra22/garment-pos" },
  ],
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
  // TODO(parrv): links — repo link not approved yet. Client build: never link the live site.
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
  links: [
    { label: "github.com/ParrvLuthra22/dripTheka", href: "https://github.com/ParrvLuthra22/dripTheka" },
    { label: "drip-theka.vercel.app", href: "https://drip-theka.vercel.app" },
  ],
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
  links: [
    { label: "github.com/ParrvLuthra22/Zuary", href: "https://github.com/ParrvLuthra22/Zuary" },
    { label: "zuary.vercel.app", href: "https://zuary.vercel.app" },
  ],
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

/** Every project, in deck order: the order of the work pages and of "Next project". */
export const projectList: readonly Project[] = Object.values(projects);

export function getProject(slug: string): Project | undefined {
  return Object.hasOwn(projects, slug) ? projects[slug as ProjectSlug] : undefined;
}

/** The project after this one, wrapping round to the first. */
export function nextProject(slug: string): Project {
  const i = projectList.findIndex((p) => p.slug === slug);
  return projectList[(i + 1) % projectList.length];
}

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
