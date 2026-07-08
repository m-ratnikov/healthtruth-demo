import { getConfig } from "@/lib/config/env";
import { SAMPLES } from "@/lib/samples";
import { CONF_ACCEPT, CONF_REJECT } from "@/lib/extraction/route";
import { TrustLayer } from "@/app/_components/TrustLayer";

export default function Home() {
  const live = getConfig().llmLive;
  const samples = SAMPLES.map((s) => ({ id: s.id, title: s.title, blurb: s.blurb }));

  return (
    <main className="mx-auto max-w-6xl px-5 py-14">
      <header className="mb-12">
        <p className="eyebrow">Lab pipeline reliability</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
          Lab Extraction Trust Layer
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-body">
          The extraction model will be wrong sometimes. This is the architecture that catches it
          before it becomes a number on a health chart.
        </p>
      </header>

      <section className="mb-12 grid gap-4 sm:grid-cols-4">
        {[
          { n: "1", t: "Extract", d: "Model returns each value with a confidence and the exact source snippet it read." },
          { n: "2", t: "Validate", d: "Unit-normalize, physiological sanity check, and confirm the value traces back to its snippet." },
          { n: "3", t: "Route", d: `Confidence ≥ ${CONF_ACCEPT} and clean auto-accepts; below ${CONF_REJECT} or any failure is rejected; the rest hold for review.` },
          { n: "4", t: "Chart", d: "Only accepted values reach the five-band display. Nothing else does." },
        ].map((step) => (
          <div key={step.n} className="rounded-2xl bg-surface p-5">
            <div className="eyebrow">Step {step.n}</div>
            <div className="mt-2 text-lg font-semibold">{step.t}</div>
            <div className="mt-1 text-sm leading-relaxed text-body">{step.d}</div>
          </div>
        ))}
      </section>

      <TrustLayer live={live} samples={samples} />

      <footer className="mt-16 border-t border-border pt-8 text-sm text-body">
        <p className="font-semibold text-foreground">What this demo is, honestly:</p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li>
            The five bands (Optimal / Good / Fair / Improve / Focus) are{" "}
            <strong className="text-foreground">illustrative</strong>, not HealthTruth&apos;s
            proprietary ranges. This proves the reliability architecture, not a clinical standard.
          </li>
          <li>
            All sample reports are <strong className="text-foreground">synthetic</strong>. No real
            people, no real health data. Do not upload real health data; uploads are not retained.
          </li>
          <li>
            {live
              ? "Live mode: the extraction model runs for real against the document."
              : "Mock mode: the extraction model is stubbed per sample, but validation, sanity checks, traceability and confidence routing all run for real."}
          </li>
        </ul>
        <p className="mt-6 text-muted">
          Built by{" "}
          <a
            href="https://michaelratnikov.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-accent hover:text-accent-dark"
          >
            Michael Ratnikov
          </a>
        </p>
      </footer>
    </main>
  );
}
