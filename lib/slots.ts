import { prisma } from "./prisma";
import { ensureSchema } from "./schema";
import { parisLocalToDate } from "./datetime";

/**
 * Génère les créneaux disponibles pour Louna Briot.
 *
 * Lundi       : 10:00 / 13:00 / 16:00 / 19:00
 * Mardi       : 10:00 / 13:00 / 16:00 / 19:00
 * Mercredi    : 10:00 / 13:00 / 16:00 / 19:00
 * Jeudi       : 10:00 / 13:00 / 16:00 / 19:00
 * Vendredi    : 10:00 / 13:00 / 16:00 / 19:00
 * Samedi      : 10:00 / 13:00 / 16:00 / 19:00
 *
 * Dimanche    : fermé
 */
export function makeSlots(date: Date) {
  // ============================================================
  // DATE MINIMUM
  // ============================================================

  const firstBookingDate =
    parisLocalToDate(
      "2026-09-07",
      "00:00"
    );

  // ============================================================
  // DATE LOCALE EUROPE/PARIS
  // ============================================================

  const dateString =
    new Intl.DateTimeFormat(
      "en-CA",
      {
        timeZone: "Europe/Paris",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }
    ).format(date);

  const localDate =
    new Date(
      `${dateString}T00:00:00`
    );

  if (
    localDate < firstBookingDate
  ) {
    return [];
  }

  // ============================================================
  // JOUR DE LA SEMAINE
  // ============================================================

  const weekdayString =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone: "Europe/Paris",
        weekday: "short",
      }
    ).format(date);

  const weekdayMap: Record<
    string,
    number
  > = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const day =
    weekdayMap[weekdayString];

  // ============================================================
  // DIMANCHE FERMÉ
  // ============================================================

  if (day === 0) {
    return [];
  }

  // ============================================================
  // CRÉNEAUX LOUNA
  // ============================================================

  const times: [number, number][] = [
    [10, 0],
    [13, 0],
    [16, 0],
    [19, 0],
  ];

  // ============================================================
  // CRÉATION DES DATES
  // ============================================================

  return times.map(
    ([hours, minutes]) => {
      return parisLocalToDate(
        dateString,
        `${String(hours).padStart(
          2,
          "0"
        )}:${String(minutes).padStart(
          2,
          "0"
        )}`
      );
    }
  );
}

/**
 * Expire les réservations dont
 * le délai est dépassé.
 */
export async function cleanupExpired() {
  await ensureSchema();

  const now = new Date();

  await prisma.booking.updateMany({
    where: {
      status: {
        in: [
          "PENDING_DM",
          "PENDING_CONFIRMATION",
        ],
      },

      expiresAt: {
        not: null,
        lt: now,
      },

      paymentReportedAt: null,
    },

    data: {
      status: "EXPIRED",
      paymentStatus: "EXPIRED",
    },
  });
}

/**
 * Vérifie si un créneau est libre.
 */
export async function isAvailable(
  dt: Date
) {
  await cleanupExpired();

  const booking =
    await prisma.booking.findFirst({
      where: {
        dateTime: dt,

        status: {
          in: [
            "PENDING_DM",
            "PENDING_CONFIRMATION",
            "CONFIRMED",
          ],
        },
      },
    });

  return !booking;
}