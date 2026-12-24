import type { LeadRow } from "./types";

export const SEED_LEADS: Omit<LeadRow, "id" | "created_at">[] = [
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
    recommended_next_action:
      "Call within 1 hour to lock a Saturday morning tour of 3 sunlit, east-facing 3BHKs and send a side-by-side maintenance fee breakdown beforehand.",
    suggested_response:
      "Hi Priya, thanks for reaching out—having HDFC pre-approval puts you in a great position ahead of your lease deadline. I've shortlisted 3 quiet, east-facing ready-to-move 3BHKs near the Indiranagar Metro with 2 covered parking slots and great natural light. I'll also share the exact monthly maintenance fee for each so there are no surprises. Would 10:30 AM this Saturday work for a quick walkthrough?",
    priority_score: 94,
    priority_tier: "Hot",
    urgency_reason:
      "Lease ends next month, loan is pre-approved, and buyer requested a site visit this Saturday.",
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
    recommended_next_action:
      "Schedule a 20-minute video consultation tomorrow with a county tax comparison sheet and 4 turnkey off-market/low-competition options.",
    suggested_response:
      "Hi Marcus, welcome to Austin! Since you and your wife both work remotely and are relocating in 8 weeks, I'll put together a quick comparison of property tax rates across Travis and Williamson County along with 4 move-in-ready 4BR homes that include a dedicated office and fenced yard. Many of these have lower buyer competition right now. Are you free for a quick 20-minute video call tomorrow to narrow down your top picks before you fly in?",
    priority_score: 88,
    priority_tier: "Hot",
    urgency_reason:
      "Job relocation in 8 weeks, strong financing ($780K–$850K), and clear non-negotiables.",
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
    recommended_next_action:
      "Email a concise ROI comparison deck (resale vs. near-possession RERA-verified projects) and propose a 15-minute briefing later this week.",
    suggested_response:
      "Hi Rohan, smart approach looking closely at delivery track records in Baner and Balewadi. I can share a one-page ROI comparison contrasting ready resale 2BHKs (immediate rental yield) with two RERA-verified near-possession projects near Balewadi High Street, including each builder's past handover history. Would you prefer I send that over WhatsApp or email before we hop on a quick 15-minute call?",
    priority_score: 64,
    priority_tier: "Warm",
    urgency_reason:
      "Clear budget and investment focus, but flexible 3–6 month timeline with no immediate visit requested.",
  },
  {
    name: "Elena Kowalski",
    location: "Downtown / West Loop, Chicago",
    property_requirement: "2BR Modern Condo with gym & pet policy",
    budget: "$500K – $575K",
    buying_timeline: "2–4 months",
    customer_message:
      "We're currently renting in River North and our lease renews in 4 months. Curious if buying makes sense right now with interest rates where they are. Would love a bright 2BR condo in West Loop with a gym and balcony. HOA fees over $650/month are a dealbreaker for us.",
    summary:
      "Current renter considering buying a 2BR West Loop condo before lease renewal in 4 months, sensitive to mortgage rates and HOA fees.",
    customer_intent: "Rent-vs-buy evaluator leaning toward purchasing if monthly payments work.",
    key_requirements: [
      "2BR condo in West Loop / Downtown",
      "Good natural light and balcony",
      "On-site gym and pet-friendly policy",
      "HOA fees under $650/month",
    ],
    objections: [
      "Hesitant about current mortgage interest rates",
      "Strict cap on HOA fees ($650/mo)",
    ],
    recommended_next_action:
      "Send a rent-vs-buy monthly payment breakdown factoring in low-HOA buildings (<$650/mo) and offer a weekend neighborhood preview.",
    suggested_response:
      "Hi Elena, checking the math before your lease renews is the best move. I pulled 3 bright, pet-friendly 2BR condos in the West Loop with gyms, balconies, and HOAs under $650/month—plus a quick rent-vs-buy snapshot using today's rates and lender buydown options. Happy to walk you through the numbers and buildings whenever it's convenient this week.",
    priority_score: 71,
    priority_tier: "Warm",
    urgency_reason:
      "Lease renewal window creates a concrete 4-month decision horizon, though buyer is still rate-sensitive.",
  },
  {
    name: "David Chen",
    location: "Not sure yet (maybe Suburbs)",
    property_requirement: "3–4BR House or Townhouse",
    budget: "TBD (maybe around $600K)",
    buying_timeline: "Just browsing / 12+ months",
    customer_message:
      "Just starting to explore the market to see what's out there. Probably won't buy until next year or after my bonus. Send me whatever you have on the market.",
    summary:
      "Early-stage browser with no firm location, budget, or timeline who requested general market listings.",
    customer_intent: "Passive exploration and information gathering.",
    key_requirements: [
      "3–4BR house or townhouse",
      "Open to suburban areas",
    ],
    objections: [
      "Uncertain budget dependent on future bonus",
      "No defined timeline (12+ months out)",
      "No preferred neighborhood selected",
    ],
    recommended_next_action:
      "Enroll in a monthly market digest email and set a light check-in reminder for 60 days out; avoid heavy salesperson call time.",
    suggested_response:
      "Hi David, happy to help you get a feel for the market with zero pressure. Since you're exploring suburbs around the $600K range for next year, I can send a quick monthly snapshot showing what $550K–$650K buys across 3 popular areas and how prices are trending. Which commute hub or school priority should I keep in mind?",
    priority_score: 28,
    priority_tier: "Cold",
    urgency_reason:
      "Undefined location, unconfirmed budget, and 12+ month browsing horizon.",
  },
  {
    name: "Ananya Sharma",
    location: "Whitefield, Bengaluru",
    property_requirement: "3BHK Villa or Row House",
    budget: "₹1.4 Cr max",
    buying_timeline: "6–9 months",
    customer_message:
      "We want a 3BHK gated villa or row house in Whitefield with a small garden under ₹1.4 Cr. Not sure if that's realistic anymore—everyone quotes over ₹2 Cr. We don't want to move too far out past Sarjapur either.",
    summary:
      "Aspiring villa buyer with a noticeable budget-to-market gap in Whitefield who is reluctant to compromise on location.",
    customer_intent: "Exploratory buyer testing price feasibility for a villa in Whitefield.",
    key_requirements: [
      "3BHK gated villa or row house",
      "Small private garden",
      "Whitefield vicinity (not past Sarjapur)",
      "Strict ₹1.4 Cr budget ceiling",
    ],
    objections: [
      "Budget (₹1.4 Cr) is significantly below typical Whitefield villa pricing (₹2 Cr+)",
      "Unwilling to compromise on commute/distance",
    ],
    recommended_next_action:
      "Respond honestly with realistic alternatives (ground-floor garden 3BHK apartments or nearby resale row houses) to test flexibility before investing tour time.",
    suggested_response:
      "Hi Ananya, thanks for being upfront about your ₹1.4 Cr ceiling. You're right—new gated villas in core Whitefield typically start above ₹2 Cr right now. However, within ₹1.4 Cr without pushing past Sarjapur, we do occasionally see ground-floor 3BHK apartments with private gardens or compact resale row houses on the fringe of Whitefield. Would you be open to seeing a couple of those alternatives to compare?",
    priority_score: 42,
    priority_tier: "Cold",
    urgency_reason:
      "Significant budget-to-location mismatch combined with a 6–9 month timeline.",
  },
];
