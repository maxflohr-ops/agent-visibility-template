import { useState, type FormEvent } from "react";
import type { AuditResult } from "../../lib/audit-types";

export function Audit({ onScore }: { onScore: (score: number) => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResult | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Audit failed");
      setResult(data as AuditResult);
      onScore((data as AuditResult).score);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const fails = result?.checks.filter((c) => c.status === "fail") ?? [];
  const warns = result?.checks.filter((c) => c.status === "warn") ?? [];
  const passes = result?.checks.filter((c) => c.status === "pass") ?? [];

  return (
    <section className="audit" id="audit">
      <div className="audit-head">
        <h2>Free AI visibility audit</h2>
        <p className="sub">The same checks the engines run. Crawler access, llms.txt, structured data, answer-readiness. Thirty seconds, no email required.</p>
      </div>
      <form onSubmit={submit} className="audit-form">
        <input
          type="text"
          inputMode="url"
          autoComplete="url"
          placeholder="yourbusiness.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-label="Website URL"
          required
        />
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Reading your site…" : "Audit my site"}
        </button>
      </form>
      {error && <p className="error">{error}</p>}

      {result && (
        <div className="report">
          <div className="scorecard">
            <div className={`grade grade-${result.grade}`}>{result.grade}</div>
            <div>
              <p className="score">
                {result.score}
                <span>/100</span>
              </p>
              <p className="headline">{result.headline}</p>
              <p className="meta mono">
                {result.finalUrl} · {result.ms} ms{result.cached ? " · cached" : ""}
              </p>
            </div>
          </div>

          <div className="bots">
            <h3>Who can read you</h3>
            <ul>
              {result.bots.map((b) => (
                <li key={b.bot} className={b.allowed ? "ok" : "blocked"} title={b.vendor}>
                  <span className="dot" />
                  <span className="mono">{b.bot}</span>
                  <span className="vendor">{b.vendor}</span>
                </li>
              ))}
            </ul>
          </div>

          {[
            { title: "Fix first", items: fails, cls: "fail" },
            { title: "Then tighten", items: warns, cls: "warn" },
            { title: "Already right", items: passes, cls: "pass" },
          ]
            .filter((g) => g.items.length)
            .map((g) => (
              <div className="checks" key={g.title}>
                <h3>{g.title}</h3>
                <ul>
                  {g.items.map((c) => (
                    <li key={c.id} className={`check ${g.cls}`}>
                      <div className="check-head">
                        <span className="label">{c.label}</span>
                        <span className="mono pts">
                          {c.earned}/{c.weight}
                        </span>
                      </div>
                      <p>{c.detail}</p>
                      {c.fix && <p className="fix">Fix: {c.fix}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

          <p className="report-cta">
            Want this fixed in two weeks? <a href="#contact">Talk to a human.</a> Your score travels with the form.
          </p>
        </div>
      )}
    </section>
  );
}
