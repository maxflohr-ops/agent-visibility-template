import { useEffect, useState } from "react";

interface Surface {
  path: string;
  label: string;
  what: string;
}

export function Surfaces() {
  const [surfaces, setSurfaces] = useState<Surface[]>([]);
  const [signal, setSignal] = useState<string>("");
  const [open, setOpen] = useState<string | null>(null);
  const [preview, setPreview] = useState<string>("");

  useEffect(() => {
    fetch("/api/site")
      .then((r) => r.json())
      .then((d) => {
        setSurfaces(d.surfaces ?? []);
        setSignal(d.contentSignal ?? "");
      })
      .catch(() => {});
  }, []);

  async function show(path: string) {
    if (open === path) {
      setOpen(null);
      return;
    }
    setOpen(path);
    setPreview("Loading…");
    try {
      const r = await fetch(path);
      const t = await r.text();
      setPreview(t.slice(0, 2500) + (t.length > 2500 ? "\n…" : ""));
    } catch {
      setPreview("Could not load.");
    }
  }

  return (
    <section className="surfaces" id="proof">
      <h2>This site is the demo.</h2>
      <p className="sub">
        Every surface we sell, we serve. Click one. That is exactly what an AI system sees when it reads this site.
        {signal && (
          <>
            {" "}
            Policy header on every response: <code>Content-Signal: {signal}</code>
          </>
        )}
      </p>
      <ul className="surface-list">
        {surfaces.map((s) => (
          <li key={s.path} className={open === s.path ? "open" : ""}>
            <button type="button" onClick={() => show(s.path)}>
              <span className="mono">{s.path}</span>
              <span className="what">{s.what}</span>
              <span className="arrow">{open === s.path ? "−" : "+"}</span>
            </button>
            {open === s.path && <pre>{preview}</pre>}
          </li>
        ))}
      </ul>
    </section>
  );
}
