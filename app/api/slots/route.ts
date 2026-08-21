import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  makeSlots,
  cleanupExpired,
} from "@/lib/slots";
import { formatParisTime } from "@/lib/datetime";

export async function GET(
  req: NextRequest
) {
  try {
    const d =
      req.nextUrl.searchParams.get(
        "date"
      );

    if (!d) {
      return NextResponse.json(
        {
          error: "date required",
        },
        {
          status: 400,
        }
      );
    }

    // ==========================================================
    // VALIDATION DE LA DATE
    // ==========================================================

    const requestedDate =
      new Date(`${d}T12:00:00Z`);

    if (
      Number.isNaN(
        requestedDate.getTime()
      )
    ) {
      return NextResponse.json(
        {
          error: "invalid date",
        },
        {
          status: 400,
        }
      );
    }

    // ==========================================================
    // GÉNÉRATION DES CRÉNEAUX
    // ==========================================================

    const slots =
      makeSlots(requestedDate);

    if (slots.length === 0) {
      return NextResponse.json([]);
    }

    const now = new Date();

    // ==========================================================
    // RÉSERVATIONS EXISTANTES
    // ==========================================================

    let booked =
      new Set<number>();

    await cleanupExpired();

    const bookings =
      await prisma.booking.findMany({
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

    // ==========================================================
    // CORRECTION TYPESCRIPT
    // ==========================================================

    booked = new Set(
      bookings.map(
        (
          booking: {
            dateTime: Date;
          }
        ) =>
          booking.dateTime.getTime()
      )
    );

    // ==========================================================
    // RÉPONSE
    // ==========================================================

    return NextResponse.json(
      slots.map((slot) => ({
        time:
          formatParisTime(slot),

        available:
          slot > now &&
          !booked.has(
            slot.getTime()
          ),
      }))
    );
  } catch (error) {
    console.error(
      "Erreur API slots :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de récupérer les créneaux.",
      },
      {
        status: 500,
      }
    );
  }
}