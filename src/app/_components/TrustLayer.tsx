"use client";

import { useRef, useState, useTransition } from "react";
import { analyzeSample, analyzeUpload, type ActionResult } from "@/app/actions";
import type { ProcessedMarker } from "@/lib/extraction/pipeline";
import type { Band, BandLabel } from "@/lib/markers/reference";

interface SampleMeta {
  id: string;
  title: string;
  blurb: string;
}

// Health-band scale anchored on the design system's mint for Optimal, then a calm
// warm gradient down to Focus. Kept distinct (this is data viz) but on-brand.
const BAND_COLOR: Record<BandLabel, string> = {
  Optimal: "#12c6a0", // mint accent
  Good: "#7cc79a",
  Fair: "#e5b769",
  Improve: "#e0894e",
  Focus: "#d9534f",
};

// Routing ties the "good" state to the brand accent: accepted = mint, then amber, then red.
const ROUTING = {
  accepted: { label: "Accepted", color: "#12c6a0", note: "Charted" },
  review: { label: "Needs review", color: "#e0a030", note: "Held, not charted" },
  rejected: { label: "Rejected", color: "#d9534f", note: "Never charted" },
} as const;

export function TrustLayer({ live, samples }: { live: boolean; samples: SampleMeta[] }) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function runSample(id: string) {
    setActiveId(id);
    startTransition(async () => setResult(await analyzeSample(id)));
  }

  function runUpload(file: File) {
    setActiveId(null);
    const fd = new FormData();
    fd.set("file", file);
    startTransition(async () => setResult(await analyzeUpload(fd)));
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <span
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-body"
          title={live ? "A real API key is set" : "No API key set"}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: live ? "#12c6a0" : "#e0a030" }}
          />
          {live ? "Live mode - model runs for real" : "Mock mode - model stubbed, trust layer real"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {samples.map((s) => (
          <button
            key={s.id}
            onClick={() => runSample(s.id)}
            disabled={pending}
            className={`rounded-2xl border p-5 text-left transition disabled:opacity-60 ${
              activeId === s.id ? "border-accent ring-1 ring-accent" : "border-border"
            } bg-card hover:border-accent`}
          >
            <div className="font-semibold">{s.title}</div>
            <div className="mt-1.5 text-sm leading-relaxed text-body">{s.blurb}</div>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) runUpload(f);
            e.target.value = "";
          }}
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={pending || !live}
          title={live ? undefined : "Uploading a real file needs an ANTHROPIC_API_KEY (live mode)"}
          className="rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted"
        >
          Upload a lab PDF or photo{!live && " (live mode only)"}
        </button>
        {!live && (
          <span className="text-sm text-body">
            Uploading your own file needs a real API key. Pick a sample above to see the trust
            layer run now, with no setup.
          </span>
        )}
      </div>

      {pending && <p className="mt-6 text-sm text-body">Running extraction and trust layer…</p>}

      {result && !pending && (
        <div className="mt-8">
          {result.ok ? <Results result={result.result} /> : <ErrorBox message={result.error} />}
        </div>
      )}
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-[#d9534f] bg-card p-4 text-sm text-body" role="alert">
      {message}
    </div>
  );
}

function Results({ result }: { result: NonNullable<Extract<ActionResult, { ok: true }>["result"]> }) {
  const groups = {
    accepted: result.markers.filter((m) => m.routing === "accepted"),
    review: result.markers.filter((m) => m.routing === "review"),
    rejected: result.markers.filter((m) => m.routing === "rejected"),
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Chip color={ROUTING.accepted.color} label={`${result.summary.accepted} charted`} />
        <Chip color={ROUTING.review.color} label={`${result.summary.review} held for review`} />
        <Chip color={ROUTING.rejected.color} label={`${result.summary.rejected} rejected`} />
        <span className="mono text-xs text-muted">
          {result.provider} · prompt v{result.promptVersion} ·{" "}
          {result.mode === "live" ? "live model" : "mock model"}
        </span>
      </div>

      {!result.documentReadable && (
        <div className="mb-5 rounded-2xl border border-[#e0a030] bg-surface p-4 text-sm text-body">
          The extractor flagged this page as hard to read. Nothing here auto-charts - every value is
          held or rejected.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <Column title={ROUTING.accepted.label} sub={ROUTING.accepted.note} color={ROUTING.accepted.color} markers={groups.accepted} />
        <Column title={ROUTING.review.label} sub={ROUTING.review.note} color={ROUTING.review.color} markers={groups.review} />
        <Column title={ROUTING.rejected.label} sub={ROUTING.rejected.note} color={ROUTING.rejected.color} markers={groups.rejected} />
      </div>
    </div>
  );
}

function Column({
  title,
  sub,
  color,
  markers,
}: {
  title: string;
  sub: string;
  color: string;
  markers: ProcessedMarker[];
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline gap-2">
        <span className="h-3 w-3 rounded-full" style={{ background: color }} />
        <h3 className="font-semibold">{title}</h3>
        <span className="text-xs text-muted">{sub}</span>
      </div>
      <div className="space-y-3">
        {markers.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-3 text-sm text-muted">
            None
          </div>
        )}
        {markers.map((m, i) => (
          <MarkerCard key={`${m.name}-${i}`} m={m} />
        ))}
      </div>
    </div>
  );
}

function MarkerCard({ m }: { m: ProcessedMarker }) {
  const name = m.displayName ?? m.name;
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <div className="font-semibold">{name}</div>
        <div className="text-sm font-semibold tabular-nums">
          {m.valueText} {m.unit}
        </div>
      </div>

      {m.canonicalValue !== null && m.canonicalUnit && m.unit.toLowerCase() !== m.canonicalUnit.toLowerCase() && (
        <div className="mono mt-0.5 text-xs text-muted">
          = {round(m.canonicalValue)} {m.canonicalUnit} (normalized)
        </div>
      )}

      {m.routing === "accepted" && m.bands && m.canonicalValue !== null && (
        <BandStrip bands={m.bands} band={m.band} value={m.canonicalValue} />
      )}

      <div className="mt-2">
        <ConfidenceBar confidence={m.confidence} color={ROUTING[m.routing].color} />
      </div>

      <p className="mt-2 text-sm" style={{ color: ROUTING[m.routing].color }}>
        {m.routingReason}
      </p>

      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-muted">Source snippet</summary>
        <pre className="mono mt-1 overflow-x-auto whitespace-pre-wrap rounded-lg bg-surface p-2 text-xs text-body">
          {m.sourceSnippet}
        </pre>
      </details>
    </div>
  );
}

function BandStrip({ bands, band, value }: { bands: Band[]; band: Band | null; value: number }) {
  const sorted = [...bands].sort((a, b) => a.min - b.min);
  const lo = sorted[0].min;
  const hi = sorted[sorted.length - 1].max;
  const span = hi - lo || 1;
  const pos = Math.min(100, Math.max(0, ((value - lo) / span) * 100));

  return (
    <div className="mt-3">
      <div className="relative flex h-2.5 overflow-hidden rounded-full">
        {sorted.map((b) => (
          <div
            key={b.label}
            style={{ width: `${((b.max - b.min) / span) * 100}%`, background: BAND_COLOR[b.label] }}
            title={`${b.label}: ${b.min}-${b.max}`}
          />
        ))}
        <div
          className="absolute top-[-3px] h-[18px] w-[2px] bg-foreground"
          style={{ left: `${pos}%` }}
        />
      </div>
      {band && (
        <div className="mt-1 text-xs font-semibold" style={{ color: BAND_COLOR[band.label] }}>
          {band.label}
        </div>
      )}
    </div>
  );
}

function ConfidenceBar({ confidence, color }: { confidence: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
        <div style={{ width: `${confidence * 100}%`, background: color }} className="h-full" />
      </div>
      <span className="text-xs tabular-nums text-muted">{confidence.toFixed(2)}</span>
    </div>
  );
}

function Chip({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function round(n: number): string {
  return Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(1);
}
