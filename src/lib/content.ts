import type { Faq, Plan, Resource } from "./types";

/**
 * Everything the site says lives here, once. The React app, llms.txt,
 * JSON-LD, the markdown surfaces, and the AI enrichment all read from
 * this file. Change copy here and every surface changes with it.
 */

export const brand = {
  name: "Cited",
  tagline: "Get cited by the machines.",
  oneLiner:
    "When someone asks ChatGPT, Claude, Perplexity or Google who to call, be the answer.",
  parent: { name: "Florra", url: "https://florra.net" },
  contactEmail: "hello@florra.net",
  principle: "Agents run it around the clock. A human makes the calls.",
};

export const stats = [
  { value: "0", label: "AI answers name your business today, in most local markets we audit" },
  { value: "1", label: "business per category gets named first. AI does not show page two" },
  { value: "30s", label: "to see where you stand with the free audit below" },
];

export const problem = [
  {
    title: "The answer is a list of three names.",
    body: "Millions of buying questions a day now get answered inside ChatGPT, Claude, Perplexity and Google AI Overviews. The answer is a short list of names. If yours is not on it, you are not losing a click. You are not in the room.",
  },
  {
    title: "AI does not rank. It cites.",
    body: "Classic SEO fights for ten blue links. Generative engines pick two or three sources they trust and repeat them, verbatim, to every asker. That is a winner-take-most game with different rules: clarity, structure, entity trust, and machine-readable proof.",
  },
  {
    title: "Nobody in your market is doing this yet.",
    body: "Most competitors have never heard of llms.txt, block the very bots that would recommend them, and have no structured data. That is the whole opportunity. Move first and you become the default answer before anyone notices the race started.",
  },
];

export const process = [
  {
    step: "01",
    title: "Audit",
    body: "We run your site through the same checks the engines run: crawler access, llms.txt, structured data, entity signals, answer-ready content. You get a score, a grade, and a fix list. Free, no call required.",
  },
  {
    step: "02",
    title: "Machine-ready",
    body: "We ship the surfaces the engines read: llms.txt and llms-full.txt, JSON-LD for your organization, services, FAQs and reviews, Content-Signal headers, and a robots.txt that welcomes the search bots. Usually inside two weeks.",
  },
  {
    step: "03",
    title: "Answer-ready",
    body: "Agents rewrite and expand your key pages into the format engines quote: direct answers, plain claims, named entities, consistent facts across the web. A human edits every word before it ships.",
  },
  {
    step: "04",
    title: "Prove it",
    body: "We ask the engines the questions your customers ask, every week, and track who they name. You see share of answer by prompt, by engine, over time. Not vanity rankings. Citations.",
  },
];

export const plans: Plan[] = [
  {
    id: "audit",
    name: "Audit",
    price: "Free",
    cadence: "30 seconds",
    pitch: "See exactly why the machines skip you.",
    includes: [
      "AI bot access check across 12 crawlers",
      "llms.txt, JSON-LD, Content-Signal detection",
      "Answer-readiness score and grade",
      "Prioritised fix list you can hand to any developer",
    ],
    bestFor: "Anyone with a website.",
    cta: "Run it now",
  },
  {
    id: "visible",
    name: "Visible",
    price: "$1,500",
    cadence: "one-time setup",
    pitch: "Become readable to every engine in two weeks.",
    includes: [
      "llms.txt + llms-full.txt authored for your business",
      "Organization, LocalBusiness, Service and FAQ JSON-LD",
      "robots.txt and Content-Signal policy that welcomes search bots",
      "Entity consistency pass: name, address, phone, categories, everywhere",
      "Before and after audit report",
    ],
    bestFor: "Local businesses and small brands that want the foundation done right.",
    checkoutUrl: "https://buy.stripe.com/7sYcMXfCf6of4Fa0mZaMU0b",
    cta: "Start Visible",
  },
  {
    id: "cited",
    name: "Cited",
    price: "$1,497",
    cadence: "per month",
    pitch: "Become the answer, then stay the answer.",
    includes: [
      "Everything in Visible",
      "4 answer-ready pages per month, human-edited",
      "Weekly citation tracking across ChatGPT, Claude, Perplexity, Google AI",
      "Share-of-answer report by prompt and engine",
      "Monthly strategy call with a human",
    ],
    bestFor: "Businesses where one new customer a month pays for the whole thing.",
    highlight: true,
    checkoutUrl: "https://buy.stripe.com/8x228jahV5kbdbG5HjaMU0c",
    cta: "Start Cited",
  },
  {
    id: "dominant",
    name: "Dominant",
    price: "From $3,500",
    cadence: "per month",
    pitch: "Own the category across every engine and market.",
    includes: [
      "Everything in Cited",
      "Multi-location or multi-brand entity strategy",
      "Digital PR and citation-source placement",
      "Custom prompt set (50+) tracked weekly",
      "Dedicated operator, same-day turnaround",
    ],
    bestFor: "Multi-location operators, franchises, and brands in contested categories.",
    cta: "Talk to a human",
  },
];

export const faqs: Faq[] = [
  {
    q: "What is AI SEO, or GEO?",
    a: "Generative Engine Optimization is the work of getting your business named and cited inside AI-generated answers from ChatGPT, Claude, Perplexity, Gemini and Google AI Overviews. Classic SEO earns a ranking. GEO earns a citation.",
  },
  {
    q: "How is this different from normal SEO?",
    a: "Search engines rank pages. Generative engines choose a few trusted sources and repeat them. That rewards clear direct answers, consistent facts about your business across the web, structured data the models can parse, and open access for the crawlers that feed them. Most classic SEO work helps a little. The machine-readable surfaces are what move the needle.",
  },
  {
    q: "What is llms.txt?",
    a: "A plain-text file at yoursite.com/llms.txt that tells AI systems what your site is, what matters on it, and where to read more. Think of it as robots.txt for meaning instead of permission. This site serves one. Open /llms.txt to see it.",
  },
  {
    q: "How fast will I show up in ChatGPT?",
    a: "Technical fixes are live the day we ship them. Engines refresh their view of the web on their own schedule, usually days to a few weeks. Citation share builds over one to three months as answer-ready content accumulates. We report weekly so you never guess.",
  },
  {
    q: "Do you guarantee results?",
    a: "No one honest can guarantee what a third-party model says. We guarantee the work, show the before and after audit, and report citation share every week. If we are not moving the number by month three, we will say so first.",
  },
  {
    q: "Who actually does the work?",
    a: "An agent team does the research, drafting, tracking and reporting around the clock. A human reviews every page before it ships, runs every strategy call, and makes every judgment call. That is the Florra way: a small human team, a large agent team.",
  },
  {
    q: "Will you block AI from training on my content?",
    a: "Your call, and we can set it either way. Our default policy is ai-input=yes, search=yes, ai-train=no: let engines read and cite you, do not let them train on you. That is exactly the Content-Signal this site sends.",
  },
];

export const resources: Resource[] = [
  {
    slug: "services",
    title: "AI SEO services: get cited in ChatGPT, Claude, Perplexity and Google AI",
    summary:
      "Cited makes businesses machine-readable and answer-ready so generative engines name them. Four steps: audit, machine-ready surfaces, answer-ready content, weekly citation tracking.",
    keyPoints: [
      "Free 30-second AI visibility audit with score, grade and fix list",
      "Ships llms.txt, JSON-LD, Content-Signal and bot-friendly robots.txt",
      "Human-edited answer-ready pages written for how engines quote",
      "Weekly share-of-answer tracking across ChatGPT, Claude, Perplexity, Google AI",
    ],
    tags: ["ai seo", "geo", "generative engine optimization", "llms.txt", "json-ld", "chatgpt"],
    schemaType: "Service",
    updated: "2026-09-10",
    body: `# AI SEO services by Cited

Cited is a Generative Engine Optimization (GEO) agency. We get businesses named inside AI-generated answers.

## The four steps

${process.map((p) => `### ${p.step} ${p.title}\n\n${p.body}`).join("\n\n")}

## What ships

- llms.txt and llms-full.txt, authored for the business
- JSON-LD: Organization, LocalBusiness, Service, FAQPage, Review
- robots.txt that allows search crawlers (OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Bingbot)
- Content-Signal headers stating the AI usage policy
- Answer-ready pages: direct answers, named entities, consistent facts
- Weekly citation tracking by prompt and engine

## Who runs it

An agent team runs research, drafting and tracking around the clock. A human reviews every page and makes every call. Cited is a Florra company (florra.net).`,
  },
  {
    slug: "pricing",
    title: "Cited pricing: free audit, $1,500 setup, from $1,497 per month",
    summary:
      "Four tiers. Audit is free. Visible is a one-time $1,500 machine-ready setup. Cited is $1,497 per month with content and weekly citation tracking. Dominant starts at $3,500 per month for multi-location and contested categories.",
    keyPoints: plans.map((p) => `${p.name}: ${p.price} ${p.cadence}. ${p.pitch}`),
    tags: ["pricing", "ai seo agency", "geo agency"],
    schemaType: "OfferCatalog",
    updated: "2026-09-10",
    body: `# Cited pricing

${plans
  .map(
    (p) =>
      `## ${p.name} — ${p.price} (${p.cadence})\n\n${p.pitch}\n\n${p.includes.map((i) => `- ${i}`).join("\n")}\n\nBest for: ${p.bestFor}${p.checkoutUrl ? `\n\nBuy now: ${p.checkoutUrl}` : ""}`,
  )
  .join("\n\n")}

Visible and Cited can be bought directly through the Stripe links above; a human emails within one business day. No contracts longer than a month on Cited. Dominant is quoted after the audit.`,
  },
  {
    slug: "faq",
    title: "AI SEO and GEO frequently asked questions",
    summary:
      "Plain answers to what AI SEO is, how it differs from classic SEO, what llms.txt is, how fast results show up, what is guaranteed, and who does the work.",
    keyPoints: faqs.map((f) => f.q),
    tags: ["faq", "ai seo", "llms.txt", "geo"],
    schemaType: "FAQPage",
    updated: "2026-09-10",
    body: `# Frequently asked questions

${faqs.map((f) => `## ${f.q}\n\n${f.a}`).join("\n\n")}`,
  },
  {
    slug: "about",
    title: "About Cited, a Florra company",
    summary:
      "Cited is the AI-visibility petal of the Florra network. Small human team, large agent team. The site itself serves every surface it sells, so anyone can verify the work by opening /llms.txt or /jsonld.",
    keyPoints: [
      "Part of the Florra network (florra.net): records, bounty sounds, redstring, cleared, management",
      "Runs on Florra OS, the agent-operated layer behind every Florra product",
      "Non-negotiables: honest AI labeling, no fake citations, human review before anything ships",
      "This site is the demo: /llms.txt, /llms-full.txt, /jsonld, /robots.txt, /index.json",
    ],
    tags: ["about", "florra", "agency"],
    schemaType: "AboutPage",
    updated: "2026-09-10",
    body: `# About Cited

Cited is a Florra company. Florra runs a small human team and a large agent team across records, bounties, a case board for creators, cleared music, and management. Cited is the petal that makes businesses visible to machines.

## The rule we build by

Don't be different to be different. Be different to be better. Every surface we sell, this site serves. Open /llms.txt, /jsonld or /robots.txt and you are reading the product.

## Non-negotiables

- Honest AI labeling on everything agents touch
- No fake citations, no invented reviews, no overclaiming
- Human review before anything is published
- Agents run around the clock; a human makes the calls`,
  },
];

export function getResource(slug: string): Resource | undefined {
  return resources.find((r) => r.slug === slug);
}
