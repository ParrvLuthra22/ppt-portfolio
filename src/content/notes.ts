import type { ChapterId } from "./types";

/* Speaker notes, one per beat, copied exactly from each legacy scene's notes array. */
export const notes = {
  intro: [
    "Parrv Luthra. Third-year B.Tech in AI, co-founder and CTO of upSosh.\nThe deck plays on its own; everything you see is rendered live in the browser.",
    "What follows is the work, running, not screenshots of it.",
  ],
  drishti: [
    "Drishti: situational awareness for ordinary CCTV. Every feed on this wall is being read by a model in real time.",
    "YOLOv8n finds people, ByteTrack keeps each one’s ID from frame to frame.",
    "The VideoMAE model I fine-tuned on RWF-2000 flags a fight as it starts: 88.74% F1. A LangGraph agent scores the risk and Claude Haiku writes the summary an operator reads.",
    "Runs at about 15 FPS on an M3 MacBook. 76 tests, CI green, open source under MIT.",
  ],
  vantage: [
    "Vantage: self-hosted observability and evaluation for LLM agents. This is one agent run, drawn as it happens.",
    "Every step is a span: the plan, each model call, each tool call. Here a fetch times out, and you can see exactly what the agent did next.",
    "Then the run is scored. Evals run over the traces, so a change that quietly breaks the agent shows up before users find it.",
    "It’s open source under MIT, installable from GitHub as vantage-observability, and runs on your own servers.",
  ],
  vesper: [
    "Vesper: an AI agent runtime for macOS, with a butler’s manners.",
    "You talk to it; it plans with tool calls and answers in its own voice.",
    "Anything destructive stops at the Guardian gate until you say yes.",
    "Groq does the planning off-machine, because my Mac is an 8 GB M3. A FastAPI gateway ties together the Tauri HUD, MCP tool servers and semantic memory.",
    "Before Vesper there was Friday: a multi-agent LangGraph assistant with Whisper, Vosk and Kokoro for voice, ChromaDB memory and AppleScript bridges.",
  ],
  agents: [
    "Two systems where agents work together and check each other.",
    "MMAS is a research pipeline in four roles. Search finds sources, Reader pulls out the facts, Writer drafts, and Critic sends the draft back until it holds up. Built with LangChain, Groq, Tavily and Streamlit.",
    "Anvil is an autonomous coding-agent harness, built overnight for AI Harness Hackathon 2026. Give it a GitHub issue URL: it clones the repo, works inside a Docker sandbox, and you watch it from a Textual TUI.",
  ],
  upsosh: [
    "upSosh: small events, booked in a tap. I co-founded it with Aadit Vachher and I’m the CTO.",
    "Run clubs, house parties, cooking classes, college speaker nights: the events that never make it onto ticketing sites. Built for 18 to 30 year olds.",
    "Hosting is free. Guests pay through Razorpay with a flat ₹25 per booking. It’s live in Delhi NCR and we’re onboarding hosts, talking to hosts and guests before we build more.",
  ],
  experience: [
    "Hecta: frontend and automation engineering. The automation cut manual workflow by 80%.",
    "Mercor: a paid project in November 2026, after an AI interview. I recorded real workflows used as training material for AI models.",
    "Research: molecular toxicity prediction on Tox21, guided by a professor from NIT Delhi. I built the shared infrastructure, the evaluation harness and the XGBoost models.",
  ],
  wall: [
    "Fifty-two projects so far. Some of the others: a creator marketplace and a campus opportunity tracker.",
    "A voice-AI hackathon build and an AI complaint dashboard.",
    "Client builds: a garment shop POS and a dermatologist’s patient funnel.",
    "Two brands: Drip Theka and ZU▲RY.",
    "A SaaS suite and a hiring-challenge entry. Everything else is on GitHub.",
  ],
  contact: [
    "Fifty-two projects built so far. Each pillar is one of them.",
    "Twelve hackathons, top ten in every one, top five at Innowave, IIT Roorkee.",
    "Sirf kaam hai: only the work matters. Email parrvcodes@gmail.com, or find me on LinkedIn and GitHub. Thank you.",
  ],
} as const satisfies Record<ChapterId, readonly string[]>;
