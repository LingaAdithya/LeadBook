import type { LeadRow } from "./types";

export const SEED_LEADS: Omit<LeadRow, "id" | "created_at" | "updated_at">[] = [
  {
    name: "Priya Menon",
    location: "Indiranagar, Bengaluru",
    property_requirement: "3BHK Ready-to-Move Apartment with covered parking",
    budget: "₹2.2 Cr – ₹2.5 Cr",
    buying_timeline: "Immediate (within 30 days)",
    customer_message:
      "Hi, my lease ends on the 25th of next month and we already have pre-approval from HDFC for ₹2 Cr. We saw two units near 100ft Road but weren't happy with the sunlight. Need a quiet, east-facing 3BHK with 2 covered parking slots and proximity to Metro. Can visit this Saturday morning if you have shortlisted options. Concerned about high monthly maintenance fees in newer gated societies.",
    summary:
      "Pre-approved buyer facing a hard lease expiry next month, actively hunting for an east-facing 3BHK in Indiranagar with strong readiness to tour this Saturday.",
    customer_intent: "High-intent active buyer ready to schedule site visits and close quickly.",
    key_requirements: [
      "3BHK ready-to-move apartment",
      "East-facing with strong natural light",
      "2 covered parking slots",
      "Close to Metro station",
      "Quiet street near Indiranagar / 100ft Road",
    ],
    objections: [
      "High monthly maintenance fees in newer gated societies",
      "Disappointed with poor sunlight in previously viewed units",
    ],
    objection_tags: ["high-maintenance-fees", "sunlight-layout"],
    cluster_key: "Indiranagar • 3BHK",
    recommended_next_action:
      "Call within 1 hour to lock a Saturday morning tour of 3 sunlit, east-facing 3BHKs and send a side-by-side maintenance fee breakdown beforehand.",
    suggested_response:
      "Hi Priya, having HDFC pre-approval puts you in a great position ahead of your lease deadline. I've shortlisted 3 quiet, east-facing ready-to-move 3BHKs near the Indiranagar Metro with 2 covered parking slots and great natural light. I'll also share the exact monthly maintenance fee for each so there are no surprises. Would 10:30 AM this Saturday work for a quick walkthrough?",
    priority_score: 94,
    priority_tier: "Hot",
    urgency_reason:
      "Lease ends next month, loan is pre-approved, and buyer requested a site visit this Saturday.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 34,
        maxScore: 35,
        reason: "Hard lease expiry on the 25th of next month.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 29,
        maxScore: 30,
        reason: "HDFC pre-approval in hand and asked for a Saturday tour.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 19,
        maxScore: 20,
        reason: "Clear ₹2.2–2.5 Cr range matching Indiranagar 3BHK pricing.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 12,
        maxScore: 15,
        reason: "Maintenance fee & sunlight concerns are easily pre-filtered.",
      },
    ],
    subtext_signal: {
      status: "ALIGNED",
      stated: "Immediate purchase within 30 days, ₹2.2–2.5 Cr 3BHK.",
      observed:
        "Mentioned HDFC pre-approval, prior units already visited, and proposed a Saturday morning tour.",
      verdict: "Genuine ready-to-close buyer; prioritize first call.",
    },
  },
  {
    name: "Marcus Rivera",
    location: "Austin, TX (Domain / North Loop)",
    property_requirement: "4BR Single-Family Home with home office & yard",
    budget: "$780K – $850K",
    buying_timeline: "1–2 months",
    customer_message:
      "Relocating from Seattle for a new role starting in 8 weeks. My wife and I work remotely so a dedicated quiet office plus a fenced backyard for our dog are non-negotiables. We're cash-plus-conventional and want to avoid major renovations. Main worry is property tax rates in Travis County vs Williamson County and getting stuck in a bidding war.",
    summary:
      "Relocating dual-remote couple with strong purchasing power moving to Austin in 8 weeks; seeking a turnkey 4BR home with office and fenced yard.",
    customer_intent: "Serious relocation buyer seeking market guidance and turnkey listings.",
    key_requirements: [
      "4BR single-family home",
      "Dedicated quiet home office",
      "Fenced backyard (dog-friendly)",
      "Move-in ready (no major renovations)",
      "Near Domain / North Loop",
    ],
    objections: [
      "Concerned about Travis vs. Williamson County property tax differences",
      "Wants to avoid bidding wars",
    ],
    objection_tags: ["property-tax-concern", "bidding-war-risk"],
    cluster_key: "Domain Austin • 4BHK",
    recommended_next_action:
      "Schedule a 20-minute video consultation tomorrow with a county tax comparison sheet and 4 turnkey low-competition options.",
    suggested_response:
      "Hi Marcus, welcome to Austin! Since you and your wife both work remotely and relocate in 8 weeks, I'll put together a quick comparison of property tax rates across Travis and Williamson County along with 4 move-in-ready 4BR homes featuring a dedicated office and fenced yard. Many have lower buyer competition right now. Are you free for a 20-minute video call tomorrow before you fly in?",
    priority_score: 88,
    priority_tier: "Hot",
    urgency_reason:
      "Job relocation in 8 weeks, strong financing ($780K–$850K), and clear non-negotiables.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 28,
        maxScore: 35,
        reason: "New role starts in 8 weeks; relocation clock is active.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 28,
        maxScore: 30,
        reason: "Cash-plus-conventional buyer with fixed non-negotiables.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 20,
        maxScore: 20,
        reason: "Specific $780K–$850K band fits turnkey 4BR inventory.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 12,
        maxScore: 15,
        reason: "County tax & bidding questions solved with transparent comps.",
      },
    ],
    subtext_signal: {
      status: "ALIGNED",
      stated: "Relocating in 1–2 months with $780K–$850K budget.",
      observed:
        "Detailed lifestyle constraints (two remote workers, dog yard) and specific county tax research.",
      verdict: "Well-researched relocation buyer with high close probability.",
    },
  },
  {
    name: "Arjun Kapoor",
    location: "Indiranagar, Bengaluru",
    property_requirement: "3BHK Gated Apartment near Metro",
    budget: "₹2.1 Cr – ₹2.4 Cr",
    buying_timeline: "1–2 months",
    customer_message:
      "Looking for a 3BHK in Indiranagar close to CMH Road or 12th Main. We'd like to finalize before school admissions start, though I'm still waiting on final loan sanction from ICICI. Mainly comparing maintenance charges across newer projects vs older standalone buildings. Can you share floor plans first?",
    summary:
      "Family buyer targeting a 3BHK in Indiranagar ahead of school admissions; active shortlist phase while waiting on ICICI final loan sanction.",
    customer_intent: "Warm-to-hot buyer comparing maintenance costs before locking tours.",
    key_requirements: [
      "3BHK gated apartment in Indiranagar",
      "Near CMH Road or 12th Main",
      "Close to Metro and school commute",
      "Reasonable monthly maintenance charges",
    ],
    objections: [
      "Waiting on final loan sanction from ICICI",
      "Comparing high maintenance fees in newer societies vs standalone buildings",
    ],
    objection_tags: ["high-maintenance-fees", "loan-pre-approval"],
    cluster_key: "Indiranagar • 3BHK",
    recommended_next_action:
      "Call back-to-back with Priya Menon's Indiranagar 3BHK sprint; send 2 floor plans with exact maintenance/sq ft and offer a fast-track ICICI loan check.",
    suggested_response:
      "Hi Arjun, timing this before school admissions makes complete sense. I'm sending over 2 crisp 3BHK floor plans near CMH Road and 12th Main with exact monthly maintenance broken down per sq ft so you can compare fairly against standalone buildings. If helpful, I can also loop in our banking contact to speed up your ICICI sanction letter before we schedule a walkthrough.",
    priority_score: 82,
    priority_tier: "Hot",
    urgency_reason:
      "School admission deadline in 1–2 months and realistic ₹2.1–2.4 Cr Indiranagar budget.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 26,
        maxScore: 35,
        reason: "Needs to finalize before upcoming school admission window.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 25,
        maxScore: 30,
        reason: "Initiated loan sanction and targeting specific micro-areas.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 19,
        maxScore: 20,
        reason: "Clear ₹2.1–2.4 Cr band aligned with local 3BHK rates.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 12,
        maxScore: 15,
        reason: "Loan sanction & maintenance comparison are manageable hurdles.",
      },
    ],
    subtext_signal: {
      status: "CAUTION",
      stated: "Closing in 1–2 months before school admissions.",
      observed:
        "Asked for floor plans first and loan sanction isn't finalized yet—verify bank timeline before booking multiple tours.",
      verdict: "Real buyer, but confirm ICICI sanction status on the call.",
    },
  },
  {
    name: "Elena Kowalski",
    location: "West Loop, Chicago",
    property_requirement: "2BR Modern Condo with gym & pet policy",
    budget: "$500K – $575K",
    buying_timeline: "2–4 months",
    customer_message:
      "We're currently renting in River North and our lease renews in 4 months. Curious if buying makes sense right now with interest rates where they are. Would love a bright 2BR condo in West Loop with a gym and balcony. HOA fees over $650/month are a dealbreaker for us.",
    summary:
      "Current renter considering buying a 2BR West Loop condo before lease renewal in 4 months, sensitive to mortgage rates and HOA fees.",
    customer_intent: "Rent-vs-buy evaluator leaning toward purchasing if monthly payments work.",
    key_requirements: [
      "2BR condo in West Loop",
      "Good natural light and balcony",
      "On-site gym and pet-friendly policy",
      "HOA fees under $650/month",
    ],
    objections: [
      "Hesitant about current mortgage interest rates",
      "Strict cap on HOA fees ($650/mo)",
    ],
    objection_tags: ["interest-rate-concern", "high-maintenance-fees"],
    cluster_key: "West Loop • 2BR",
    recommended_next_action:
      "Send a rent-vs-buy monthly payment breakdown factoring in low-HOA buildings (<$650/mo) and offer a weekend neighborhood preview.",
    suggested_response:
      "Hi Elena, checking the math before your lease renews is the best move. I pulled 3 bright, pet-friendly 2BR condos in the West Loop with gyms, balconies, and HOAs under $650/month—plus a quick rent-vs-buy snapshot using today's rates and lender buydown options. Happy to walk you through the numbers whenever convenient this week.",
    priority_score: 71,
    priority_tier: "Warm",
    urgency_reason:
      "Lease renewal window creates a concrete 4-month decision horizon, though buyer is rate-sensitive.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 21,
        maxScore: 35,
        reason: "Lease renews in 4 months—moderate urgency.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 22,
        maxScore: 30,
        reason: "Clear rent-vs-buy trigger and specific building criteria.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 18,
        maxScore: 20,
        reason: "Defined $500K–$575K band plus hard $650 HOA cap.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 10,
        maxScore: 15,
        reason: "Rate sensitivity requires clear monthly payment framing.",
      },
    ],
    subtext_signal: {
      status: "ALIGNED",
      stated: "Deciding within 2–4 months before lease renewal.",
      observed:
        "Clear math-driven tone with specific building features and hard HOA ceiling.",
      verdict: "Practical evaluator; win with numbers, not pressure.",
    },
  },
  {
    name: "Rohan Deshmukh",
    location: "Baner / Balewadi, Pune",
    property_requirement: "2BHK Investment Apartment near IT corridor",
    budget: "₹85L – ₹1.05 Cr",
    buying_timeline: "3–6 months",
    customer_message:
      "Looking to buy a 2BHK purely for rental yield and appreciation in Baner or Balewadi. Prefer something near Balewadi High Street. Not in a rush—want to compare under-construction vs resale ROI. I'm skeptical about builder delays in this corridor, so RERA track record matters a lot.",
    summary:
      "Yield-focused investor exploring 2BHK options in Baner/Balewadi over the next 3–6 months, weighing under-construction against resale properties.",
    customer_intent: "Analytical investor evaluating ROI and builder credibility before committing.",
    key_requirements: [
      "2BHK investment unit",
      "Baner or Balewadi High Street vicinity",
      "Strong rental yield & appreciation potential",
      "Proven RERA-compliant builder",
    ],
    objections: [
      "Skeptical about builder delivery delays in the corridor",
      "Undecided between under-construction and resale ROI",
    ],
    objection_tags: ["builder-delay-risk", "price-vs-resale"],
    cluster_key: "Baner Pune • 2BHK",
    recommended_next_action:
      "Email a concise ROI comparison deck (resale vs. near-possession RERA-verified projects) and propose a 15-minute briefing later this week.",
    suggested_response:
      "Hi Rohan, smart approach checking delivery track records in Baner and Balewadi. I can share a one-page ROI comparison contrasting ready resale 2BHKs (immediate rental yield) with two RERA-verified near-possession projects near Balewadi High Street, including each builder's handover history. Would you prefer email or WhatsApp before a quick 15-minute call?",
    priority_score: 64,
    priority_tier: "Warm",
    urgency_reason:
      "Clear budget and investment focus, but flexible 3–6 month timeline with no immediate visit requested.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 16,
        maxScore: 35,
        reason: "3–6 month horizon and explicitly 'not in a rush'.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 20,
        maxScore: 30,
        reason: "Clear investment thesis comparing ROI and RERA history.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 18,
        maxScore: 20,
        reason: "Well-defined ₹85L–1.05 Cr band for Baner 2BHK.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 10,
        maxScore: 15,
        reason: "Delay skepticism can be countered with verified handover data.",
      },
    ],
    subtext_signal: {
      status: "CAUTION",
      stated: "Buying in 3–6 months for rental yield.",
      observed:
        "Analytical tone with skepticism about builder delays; may stay in research mode unless anchored with a concrete ROI delta.",
      verdict: "Needs hard RERA & yield comps to move past analysis.",
    },
  },
  {
    name: "Maya Patel",
    location: "West Loop, Chicago",
    property_requirement: "2BR Condo near Fulton Market",
    budget: "$520K – $600K",
    buying_timeline: "2–3 months",
    customer_message:
      "We saw a couple of resale 2BRs in Fulton Market last weekend but felt the finishes were dated for the price. Still watching mortgage rates closely before putting in an offer. Let me know if anything newer comes up under $600K with low HOA.",
    summary:
      "Active buyer touring West Loop / Fulton Market 2BR condos, hesitating over dated resale finishes relative to asking prices and mortgage rates.",
    customer_intent: "Warm active buyer looking for better value-per-dollar before making an offer.",
    key_requirements: [
      "2BR condo in West Loop / Fulton Market",
      "Updated modern finishes",
      "Low monthly HOA fees",
      "Under $600K ceiling",
    ],
    objections: [
      "Feels resale finishes are overpriced compared to newer buildings",
      "Watching mortgage rates closely before offering",
    ],
    objection_tags: ["price-vs-resale", "interest-rate-concern"],
    cluster_key: "West Loop • 2BR",
    recommended_next_action:
      "Call in the same West Loop 2BR sprint as Elena Kowalski; share total-cost comparison of updated resale vs newer units and rate buydown math.",
    suggested_response:
      "Hi Maya, I hear you—several Fulton Market resales still carry peak pricing despite older finishes. I've flagged 2 newer-finish 2BR condos under $600K with lower monthly carrying costs, and I'll include a quick note on seller-paid rate buydowns so the monthly payment works comfortably. Want to preview one this weekend?",
    priority_score: 62,
    priority_tier: "Warm",
    urgency_reason:
      "Already touring locally with clear $520K–$600K budget, though cautious on rates and pricing.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 20,
        maxScore: 35,
        reason: "2–3 month window with recent weekend tours.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 18,
        maxScore: 30,
        reason: "Active browsing, waiting for the right value match.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 16,
        maxScore: 20,
        reason: "Realistic $520K–$600K West Loop 2BR budget.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 8,
        maxScore: 15,
        reason: "Dual rate + finish-value hesitation slows offer readiness.",
      },
    ],
    subtext_signal: {
      status: "CAUTION",
      stated: "Buying in 2–3 months under $600K.",
      observed:
        "Said 'let me know if anything newer comes up' while watching rates—soft trigger unless shown clear value.",
      verdict: "Touring casually; sharpen offer math before investing heavy time.",
    },
  },
  {
    name: "Ananya Sharma",
    location: "Whitefield, Bengaluru",
    property_requirement: "3BHK Villa or Row House",
    budget: "₹1.4 Cr max",
    buying_timeline: "Within 3 months",
    customer_message:
      "Just send me the brochure PDFs and price sheets for your 3BHK gated villas in Whitefield under ₹1.4 Cr. Not interested in a call right now and definitely not looking at apartments or anything past Sarjapur. I know everyone quotes over ₹2 Cr, just want to check your rates.",
    summary:
      "Buyer requesting villa brochures under ₹1.4 Cr in Whitefield while refusing calls or format compromises despite market floor exceeding ₹2 Cr.",
    customer_intent: "Price-checking / brochure collector with a severe budget-to-product mismatch.",
    key_requirements: [
      "3BHK gated villa or row house",
      "Whitefield vicinity (not past Sarjapur)",
      "Strict ₹1.4 Cr budget ceiling",
    ],
    objections: [
      "Budget (₹1.4 Cr) is far below typical Whitefield villa pricing (₹2 Cr+)",
      "Refuses phone calls or alternative formats (apartments)",
      "Skeptical of builder pricing and delivery timelines",
    ],
    objection_tags: ["budget-gap", "builder-delay-risk"],
    cluster_key: "Whitefield • Villa",
    recommended_next_action:
      "Do not spend call time yet. Send one transparent email showing current Whitefield price bands plus 1 realistic alternative format to test flexibility.",
    suggested_response:
      "Hi Ananya, being completely transparent so I don't waste your time: ready gated 3BHK villas inside Whitefield currently start above ₹2 Cr, so I don't have a brochure under ₹1.4 Cr to send for that exact format. If you ever decide to compare ground-floor garden 3BHKs or compact resale row houses on the fringe of Whitefield around ₹1.4 Cr, let me know and I'll share those sheets.",
    priority_score: 42,
    priority_tier: "Cold",
    urgency_reason:
      "Severe budget gap (₹1.4 Cr vs ₹2 Cr+ market floor) and brochure-only request.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 18,
        maxScore: 35,
        reason: "Claims 3 months, but refuses calls or visits.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 11,
        maxScore: 30,
        reason: "Asked strictly for brochure PDFs and rate sheets.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 7,
        maxScore: 20,
        reason: "₹1.4 Cr cap is ~30%+ below Whitefield villa market floor.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 6,
        maxScore: 15,
        reason: "Unwilling to flex on format, location, or budget.",
      },
    ],
    subtext_signal: {
      status: "MISMATCH",
      stated: "Buying a 3BHK gated villa in Whitefield within 3 months for ₹1.4 Cr.",
      observed:
        "Only asked for brochure PDFs/rate sheets, declined a call, and rejected all realistic alternatives.",
      verdict: "Likely price-shopping or broker fishing—not ready to visit.",
    },
  },
  {
    name: "David Chen",
    location: "Not sure yet (maybe Suburbs)",
    property_requirement: "3–4BR House or Townhouse",
    budget: "TBD (maybe around $600K)",
    buying_timeline: "ASAP if the deal is right",
    customer_message:
      "Just starting to explore the market to see what's out there. Probably won't buy until next year or after my bonus. Send me whatever you have on the market.",
    summary:
      "Early-stage browser with no firm location, confirmed budget, or near-term intent despite listing 'ASAP' on the intake form.",
    customer_intent: "Passive exploration and information gathering.",
    key_requirements: [
      "3–4BR house or townhouse",
      "Open to suburban areas",
    ],
    objections: [
      "Uncertain budget dependent on future bonus",
      "No defined location or commute priority",
      "Actual buying horizon is 12+ months",
    ],
    objection_tags: ["budget-gap", "timeline-vague"],
    cluster_key: "Suburbs • 3BHK",
    recommended_next_action:
      "Enroll in a monthly market digest email and set a 60-day check-in reminder; keep off live call sprints.",
    suggested_response:
      "Hi David, happy to help you get a feel for the market with zero pressure. Since you're eyeing next year after your bonus around the $600K mark, I can send a quick monthly snapshot of what $550K–$650K buys across 3 popular suburbs. Which commute hub or school priority should I filter for?",
    priority_score: 28,
    priority_tier: "Cold",
    urgency_reason:
      "Undefined location, unconfirmed bonus-dependent budget, and 12+ month real horizon.",
    score_breakdown: [
      {
        key: "timeline",
        label: "Timeline urgency",
        score: 5,
        maxScore: 35,
        reason: "Message says next year / after bonus despite 'ASAP' form tag.",
      },
      {
        key: "intent",
        label: "Intent signals",
        score: 9,
        maxScore: 30,
        reason: "Generic 'send me whatever you have' inquiry.",
      },
      {
        key: "budget",
        label: "Budget clarity",
        score: 8,
        maxScore: 20,
        reason: "TBD budget contingent on future bonus.",
      },
      {
        key: "objections",
        label: "Objection risk",
        score: 6,
        maxScore: 15,
        reason: "Too early to address objections; needs passive nurture.",
      },
    ],
    subtext_signal: {
      status: "MISMATCH",
      stated: "Timeline entered as 'ASAP if the deal is right'.",
      observed:
        "Message explicitly states 'probably won't buy until next year or after my bonus' with no target area.",
      verdict: "Early browser masking behind 'ASAP'—nurture passively.",
    },
  },
];

export const SEED_PLAYBOOK_ENTRIES: Array<{
  tag: string;
  winning_angle: string;
  leadName?: string;
}> = [
  {
    tag: "high-maintenance-fees",
    winning_angle:
      "Break monthly maintenance down per sq ft (base upkeep vs optional clubhouse) and compare against 5-year repair assessments in older standalone buildings. Transparency on exact numbers converts faster than discounting the fee.",
    leadName: "Priya Menon",
  },
  {
    tag: "builder-delay-risk",
    winning_angle:
      "Send the RERA registration ID plus two verified past handover dates side by side with a ready resale unit so the buyer sees exact yield lost per quarter of delay.",
    leadName: "Rohan Deshmukh",
  },
];

export const SEED_LEAD_UPDATES: Array<{
  leadName: string;
  note: string;
  previous_score: number;
  new_score: number;
  delta: number;
  previous_tier: "Hot" | "Warm" | "Cold";
  new_tier: "Hot" | "Warm" | "Cold";
  reason: string;
}> = [
  {
    leadName: "Priya Menon",
    note: "Confirmed HDFC pre-approval email received; buyer asked to prioritize 2 east-facing units near the Metro this Saturday.",
    previous_score: 86,
    new_score: 94,
    delta: 8,
    previous_tier: "Hot",
    new_tier: "Hot",
    reason: "Written loan pre-approval and confirmed Saturday viewing lifted intent and urgency.",
  },
  {
    leadName: "Arjun Kapoor",
    note: "Picked up—likes Indiranagar 3BHK shortlist, but ICICI sanction letter is still pending underwriter review until Friday.",
    previous_score: 85,
    new_score: 82,
    delta: -3,
    previous_tier: "Hot",
    new_tier: "Hot",
    reason: "Strong area fit confirmed, slight dip for pending ICICI final sanction.",
  },
];
