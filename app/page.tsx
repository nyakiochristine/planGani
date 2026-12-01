"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";

type View = "create" | "invite" | "dashboard";
type Status = "Going" | "Maybe" | "Out";
type RSVP = { name: string; phone: string; status: Status; note: string };
const RSVP_STATUSES: Status[] = ["Going", "Maybe", "Out"];
const EMPTY_RSVP: RSVP = { name: "", phone: "", status: "Going", note: "" };

const vibes = [
  { name: "Kikao / Chill", caption: "Low-key social", className: "chill" },
  { name: "Sundowner", caption: "Golden hour", className: "sun" },
  { name: "Turn Up", caption: "After dark", className: "turn" },
  { name: "Craft Salon", caption: "Make things", className: "craft" },
  { name: "Wellness", caption: "Soft reset", className: "well" }
];

const initialGuests: RSVP[] = [
  { name: "Zawadi Kimani", phone: "+254 712 ••• 489", status: "Going", note: "Bringing chilled Chenin Blanc!" },
  { name: "Bryan Omondi", phone: "+254 722 ••• 914", status: "Going", note: "Got the portable JBL ready 🔥" },
  { name: "Amina Wanjiku", phone: "+254 734 ••• 102", status: "Maybe", note: "Might be 30 mins late from Kilimani" }
];

export default function Home() {
  const [mode, setMode] = useState<View>("create");
  const [vibe, setVibe] = useState(1);
  const [title, setTitle] = useState("Rooftop Sundowner & Good Vibes");
  const [venue, setVenue] = useState("Kileleshwa Heights Penthouse");
  const [capacity, setCapacity] = useState(15);
  const [guest, setGuest] = useState<RSVP>(EMPTY_RSVP);
  const [guests, setGuests] = useState(initialGuests);
  const [copied, setCopied] = useState(false);
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [rsvpError, setRsvpError] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [liveCounts, setLiveCounts] = useState<Record<Status, number> | null>(null);
  const localCounts = useMemo(() => guests.reduce<Record<Status, number>>((total, { status }) => { total[status] += 1; return total; }, { Going: 8, Maybe: 2, Out: 2 }), [guests]);
  const counts = liveCounts ?? localCounts;
  const going = counts.Going;
  const shareText = `✨ You're invited to ${title}! 🌅 Sat 14 Nov @ 4PM at ${venue}. Tap to RSVP in 2 seconds: plangani.app/e/rooftop-sundowner`;

  useEffect(() => {
    const stored = window.localStorage.getItem("plangani-theme") as "light" | "dark" | null;
    const preferred = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    setTheme(stored ?? preferred);
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; window.localStorage.setItem("plangani-theme", theme); }, [theme]);
  useEffect(() => {
    if (mode !== "dashboard" || process.env.NEXT_PUBLIC_DEMO_MODE === "true") return;
    return onSnapshot(doc(db, "events", "rooftop-sundowner"), (snapshot) => {
      const data = snapshot.data()?.rsvpCounts;
      if (data) setLiveCounts({ Going: data.going ?? 0, Maybe: data.maybe ?? 0, Out: data.out ?? 0 });
    });
  }, [mode]);

  function createPlan(e: FormEvent) { e.preventDefault(); setMode("invite"); }
  async function submitRsvp(e: FormEvent) {
    e.preventDefault();
    if (!guest.name.trim()) return;
    setRsvpError("");
    // Local preview stays usable before Firebase is configured. Set NEXT_PUBLIC_DEMO_MODE=false to use the secure API.
    if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") {
      const response = await fetch("/api/events/rooftop-sundowner/rsvp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...guest, website: "" }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})); setRsvpError(data.error ?? "We could not save your RSVP."); return; }
    }
    setGuests((current) => [...current, guest]); setGuest(EMPTY_RSVP); setRsvpMessage("Your RSVP has been saved. You are now viewing the host dashboard preview."); setMode("dashboard");
  }
  async function copyInvite() { await navigator.clipboard?.writeText(shareText); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }

  return <main id="main-content">
    <a className="skip-link" href="#content">Skip to main content</a>
    <nav className="nav" aria-label="PlanGani navigation"><button className="brand" onClick={() => setMode("create")} aria-label="PlanGani home"><span className="wordmark">Plan<span>Gani</span></span><small>Nairobi social planning, made effortless</small></button><div className="nav-links"><button onClick={() => setMode("create")}>Create</button><button onClick={() => setMode("invite")}>Preview invite</button><button onClick={() => setMode("dashboard")}>Host dashboard</button><button className="theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} aria-pressed={theme === "light"}>{theme === "dark" ? "☀ Light" : "◐ Dark"}</button></div></nav>
    <section className="shell" id="content" tabIndex={-1}>
      {mode === "create" && <form onSubmit={createPlan} className="create-flow">
        <p className="eyebrow">Nairobi social planning, made effortless</p><h1>Create a plan people<br /><i>want to open.</i></h1><p className="intro">Beautiful invites. Instant RSVPs. No guest accounts, no WhatsApp-poll chaos.</p>
        <div className="field-card"><label>PLAN NAME</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Saturday game night" /></div>
        <div className="grid two"><div className="field-card"><label>DATE</label><input type="date" defaultValue="2026-11-14" /></div><div className="field-card"><label>START TIME</label><input type="time" defaultValue="16:00" /></div></div>
        <div className="field-card"><label>LOCATION / VENUE</label><input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue or neighbourhood" /><input placeholder="Google Maps link (optional)" /></div>
        <div className="section-title"><div><h2>Choose your vibe</h2><p>Sets the mood for your invite</p></div><span>SWIPE</span></div>
        <div className="vibes">{vibes.map((item, index) => <button type="button" onClick={() => setVibe(index)} className={`vibe ${item.className} ${index === vibe ? "selected" : ""}`} key={item.name}><strong>{item.name}</strong><small>{item.caption}</small>{index === vibe && <b>✓</b>}</button>)}</div>
        <div className="settings"><div><h2>Host controls</h2><p>Set a cap and decide who can see the guest list.</p></div><label className="number-label">CAPACITY <input type="number" min="1" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} /></label><label className="toggle"><input type="checkbox" defaultChecked /><span></span> Public guest list</label></div>
        <button className="primary" type="submit">Create my plan</button>
      </form>}
      {mode === "invite" && <section className="invite-page"><div className={`poster ${vibes[vibe].className}`}><p>PLAN GANI PRESENTS</p><h1>{title}</h1><div className="poster-meta"><span>SATURDAY<br /><b>14 NOV · 4PM</b></span><span>{venue}<br /><b>NAIROBI, KE</b></span></div></div><div className="invite-copy"><p className="eyebrow">You&apos;re on the list</p><h2>Who&apos;s pulling up?</h2><p>Confirm in a few seconds. No account needed.</p><button className="primary" onClick={() => document.getElementById("rsvp")?.scrollIntoView({ behavior: "smooth" })}>RSVP to this plan</button><a href="https://maps.google.com" target="_blank" rel="noreferrer">Open location in Google Maps</a></div><form id="rsvp" onSubmit={submitRsvp} className="rsvp-card"><h2>Quick RSVP</h2><p className="form-error" role="alert">{rsvpError}</p><label className="sr-only" htmlFor="rsvp-name">Your name</label><input id="rsvp-name" required value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} placeholder="Your name" /><label className="sr-only" htmlFor="rsvp-phone">Phone number, optional</label><input id="rsvp-phone" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} placeholder="Phone number (optional)" /><div className="status-row" role="group" aria-label="RSVP status">{RSVP_STATUSES.map((status) => <button type="button" key={status} aria-pressed={guest.status === status} className={guest.status === status ? "active" : ""} onClick={() => setGuest({ ...guest, status })}>{status}</button>)}</div><label className="sr-only" htmlFor="rsvp-note">A note for the host, optional</label><textarea id="rsvp-note" value={guest.note} onChange={(e) => setGuest({ ...guest, note: e.target.value })} placeholder="A note for the host (optional)" /><button className="primary">Confirm RSVP</button></form></section>}
      {mode === "dashboard" && <section className="dashboard"><p className="sr-only" aria-live="polite">{rsvpMessage}</p><div className="dashboard-head"><div><p className="eyebrow">HOST DASHBOARD</p><h1>{title}</h1><p>Saturday 14 November · 4:00 PM · {venue}</p></div><button className="primary small" onClick={copyInvite} aria-live="polite">{copied ? "Copied!" : "Copy WhatsApp invite"}</button></div><div className="capacity"><div><span>LIVE RSVP BREAKDOWN</span><strong>{going} / {capacity} going</strong></div><div className="meter" role="progressbar" aria-label="Capacity filled" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={going}><i style={{ width: `${Math.min(100, (going / capacity) * 100)}%` }} /></div><div className="metrics"><Metric n={counts.Going} label="Going" /><Metric n={counts.Maybe} label="Maybe" /><Metric n={counts.Out} label="Out" /></div></div><div className="guest-list"><div className="section-title"><div><h2>Guestlist roster</h2><p>Live updates from your invite link</p></div><span>{guests.length + 12} RESPONSES</span></div>{guests.map((person, index) => <article className="guest" key={`${person.name}-${index}`}><div className="avatar" aria-hidden="true">{person.name.charAt(0)}</div><div><strong>{person.name}</strong><p>{person.phone || "Phone hidden"} · <em className={person.status.toLowerCase()}>{person.status}</em></p>{person.note && <small>“{person.note}”</small>}</div><button aria-label={`Message ${person.name}`}>◌</button></article>)}</div></section>}
    </section>
  </main>;
}

function Metric({ n, label }: { n: number; label: string }) { return <div><b>{n}</b><span>{label}</span></div>; }
