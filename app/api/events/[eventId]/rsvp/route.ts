import { FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "../../../../../lib/firebase-admin";

const STATUSES = new Set(["Going", "Maybe", "Out"]);
const attempts = new Map<string, number[]>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000;

function isRateLimited(request: NextRequest) {
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  attempts.set(key, recent);
  return recent.length > MAX_ATTEMPTS;
}

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  if (isRateLimited(request)) return fail("Too many RSVP attempts. Please try again later.", 429);

  const body = await request.json().catch(() => null);
  if (!body || body.website) return fail("Invalid RSVP."); // Honeypot field: bots fill this, people never see it.
  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const status = body.status;

  if (name.length < 2 || name.length > 80) return fail("Please enter a name between 2 and 80 characters.");
  if (phone && !/^\+?[0-9 ()-]{7,24}$/.test(phone)) return fail("Please enter a valid phone number.");
  if (note.length > 280) return fail("Your note must be 280 characters or fewer.");
  if (!STATUSES.has(status)) return fail("Please choose a valid RSVP status.");

  const { eventId } = await params;
  if (!/^[a-zA-Z0-9_-]{6,80}$/.test(eventId)) return fail("Invalid event link.");

  const adminDb = getAdminDb();
  const eventRef = adminDb.collection("events").doc(eventId);
  const rsvpRef = eventRef.collection("rsvps").doc();

  try {
    await adminDb.runTransaction(async (transaction) => {
      const event = await transaction.get(eventRef);
      if (!event.exists || event.data()?.rsvpsOpen === false) throw new Error("RSVP_CLOSED");
      transaction.set(rsvpRef, { name, phone: phone || null, note: note || null, status, createdAt: FieldValue.serverTimestamp() });
      transaction.set(eventRef, {
        rsvpCounts: { [status.toLowerCase()]: FieldValue.increment(1) },
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "RSVP_CLOSED") return fail("RSVPs are closed for this event.", 410);
    console.error("RSVP write failed", error);
    return fail("We could not save your RSVP. Please try again.", 500);
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
