import { useState } from "react";
import { brand, faqs, plans, problem, process, stats } from "../lib/content";
import { Audit } from "./components/Audit";
import { LeadForm } from "./components/LeadForm";
import { Surfaces } from "./components/Surfaces";

export default function App() {
  const [lastScore, setLastScore] = useState<number | undefined>(undefined);

  return (
    <>
      <header className="nav">
        <a className="wordmark" href="/">
          <span className="quote">“</span>
          {brand.name}
        </a>
        <nav>
          <a href="#how">How</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
          <a href="/llms.txt" className="mono">/llms.txt</a>
          <a href="#audit" className="btn small">Free audit</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">AI SEO · Generative Engine Optimization · A Florra company</p>
          <h1>
            Get cited
            <br />
            by the machines.
          </h1>
          <p className="lede">{brand.oneLiner}</p>
          <div className="cta-row">
            <a href="#audit" className="btn">
              Run the free 30-second audit
            </a>
            <a href="#how" className="link">
              See how it works
            </a>
          </div>
          <ul className="stats">
            {stats.map((s) => (
              <li key={s.label}>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="strip" aria-label="Where AI answers come from">
          <span>Asked in</span>
          {["ChatGPT", "Claude", "Perplexity", "Gemini", "Google AI Overviews", "Copilot"].map((e) => (
            <em key={e}>{e}</em>
          ))}
        </section>

        <section className="problem" id="why">
          <h2>Search moved. Most businesses stayed.</h2>
          <div className="cols">
            {problem.map((p) => (
              <article key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
        </section>

        <Audit onScore={setLastScore} />

        <section className="how" id="how">
          <h2>How it works</h2>
          <p className="sub">Don't be different to be different. Be different to be better. Four steps, each one verifiable.</p>
          <ol className="steps">
            {process.map((p) => (
              <li key={p.step}>
                <span className="num">{p.step}</span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <Surfaces />

        <section className="pricing" id="pricing">
          <h2>Pricing</h2>
          <p className="sub">One new customer a month should pay for the whole thing. If it does not, we are the wrong fit and will say so.</p>
          <div className="plans">
            {plans.map((p) => (
              <article key={p.id} className={p.highlight ? "plan highlight" : "plan"} id={p.id}>
                <header>
                  <h3>{p.name}</h3>
                  <p className="price">
                    {p.price} <span>{p.cadence}</span>
                  </p>
                  <p className="pitch">{p.pitch}</p>
                </header>
                <ul>
                  {p.includes.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <p className="best">Best for: {p.bestFor}</p>
                {p.checkoutUrl ? (
                  <a href={p.checkoutUrl} className={p.highlight ? "btn" : "btn ghost"} target="_blank" rel="noopener">
                    {p.cta} · {p.price}
                  </a>
                ) : (
                  <a href={p.id === "audit" ? "#audit" : "#contact"} className={p.highlight ? "btn" : "btn ghost"}>
                    {p.cta}
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="faq" id="faq">
          <h2>Questions people ask the machines about us</h2>
          <div className="faqs">
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <LeadForm auditScore={lastScore} />
      </main>

      <footer>
        <div>
          <p className="wordmark">
            <span className="quote">“</span>
            {brand.name}
          </p>
          <p>{brand.principle}</p>
          <p>
            A <a href={brand.parent.url}>{brand.parent.name}</a> company. <a href={`mailto:${brand.contactEmail}`}>{brand.contactEmail}</a>
          </p>
        </div>
        <div className="mono">
          <a href="/llms.txt">/llms.txt</a>
          <a href="/llms-full.txt">/llms-full.txt</a>
          <a href="/jsonld">/jsonld</a>
          <a href="/index.json">/index.json</a>
          <a href="/robots.txt">/robots.txt</a>
          <a href="/sitemap.xml">/sitemap.xml</a>
        </div>
      </footer>
    </>
  );
}
