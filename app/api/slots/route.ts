import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { makeSlots, cleanupExpired } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const d = req.nextUrl.searchParams.get("date");
  if (!d) return NextResponse.json({ error: "date required" }, { status: 400 });

  const slots = makeSlots(new Date(d + "T00:00:00"));
  const now = new Date();

  // Les créneaux doivent toujours être affichés. Si la base est temporairement
  // indisponible, on affiche les créneaux et le système les revalide à la réservation.
  let booked = new Set<number>();

  try {
    await cleanupExpired();
    const bookings = await prisma.booking.findMany({
      where: {
        dateTime: { in: slots },
        status: { in: ["PENDING_DM", "PENDING_CONFIRMATION", "CONFIRMED"] },
      },
      select: { dateTime: true },
    });
    booked = new Set(bookings.map((x: { dateTime: Date }) => x.dateTime.getTime()));
  } catch {
    // Fallback d'affichage : les créneaux restent visibles.
  }

  return NextResponse.json(
    slots.map((slot) => ({
      time: slot.toTimeString().slice(0, 5),
      available: slot > now && !booked.has(slot.getTime()),
    }))
  );
}
