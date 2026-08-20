import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { makeSlots, cleanupExpired } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const d = req.nextUrl.searchParams.get("date");

  if (!d) {
    return NextResponse.json(
      { error: "date required" },
      { status: 400 }
    );
  }

  // Vérifie que la date demandée est valide
  const requestedDate = new Date(`${d}T00:00:00`);

  if (Number.isNaN(requestedDate.getTime())) {
    return NextResponse.json(
      { error: "invalid date" },
      { status: 400 }
    );
  }

  // Les créneaux sont générés uniquement par makeSlots()
  // afin que les règles soient identiques partout sur le site.
  const slots = makeSlots(requestedDate);

  const now = new Date();

  // Aucun créneau pour cette date
  if (slots.length === 0) {
    return NextResponse.json([]);
  }

  let booked = new Set<number>();

  try {
    await cleanupExpired();

    const bookings = await prisma.booking.findMany({
      where: {
        dateTime: {
          in: slots,
        },

        status: {
          in: [
            "PENDING_DM",
            "PENDING_CONFIRMATION",
            "CONFIRMED",
          ],
        },
      },

      select: {
        dateTime: true,
      },
    });

    booked = new Set(
      bookings.map(
        (booking: { dateTime: Date }) =>
          booking.dateTime.getTime()
      )
    );
  } catch (error) {
    console.error(
      "Erreur lors de la vérification des réservations :",
      error
    );

    // Si la base est temporairement indisponible,
    // les créneaux restent affichés.
    // La réservation sera revérifiée au moment de la création.
  }

  return NextResponse.json(
    slots.map((slot) => ({
      time: slot.toTimeString().slice(0, 5),

      available:
        slot > now &&
        !booked.has(slot.getTime()),
    }))
  );
}