import { useState, type FormEvent } from "react";

export function LeadForm({ auditScore }: { auditScore?: number }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [error, setError] = useState<string>("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("busy");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: fd.get("name"),
          email: fd.get("email"),
          website: fd.get("website"),
          message: fd.get("message"),
          auditScore,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setState("done");
    } catch (err) {
      setError((err as Error).message);
      setState("error");
    }
  }

  return (
    <section className="contact" id="contact">
      <div>
        <h2>Talk to a human</h2>
        <p className="sub">Tell us the site and the question you most want an AI to answer with your name. A person replies within one business day.</p>
        {typeof auditScore === "number" && (
          <p className="pill">
            Your audit score <strong>{auditScore}/100</strong> will come with the message.
          </p>
        )}
      </div>
      {state === "done" ? (
        <div className="thanks">
          <h3>Got it.</h3>
          <p>A human will read it and reply. Until then, open <a href="/llms.txt">/llms.txt</a> on this site to see what yours will look like.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="lead-form">
          <label>
            Name
            <input name="name" required maxLength={120} autoComplete="name" />
          </label>
          <label>
            Email
            <input name="email" type="email" required maxLength={200} autoComplete="email" />
          </label>
          <label>
            Website
            <input name="website" inputMode="url" placeholder="yourbusiness.com" maxLength={300} />
          </label>
          <label>
            The question you want to own
            <textarea name="message" rows={3} maxLength={2000} placeholder="“Best emergency plumber in Austin” or “Who should I hire for…”" />
          </label>
          <button className="btn" type="submit" disabled={state === "busy"}>
            {state === "busy" ? "Sending…" : "Send it"}
          </button>
          {state === "error" && <p className="error">{error}</p>}
        </form>
      )}
    </section>
  );
}
