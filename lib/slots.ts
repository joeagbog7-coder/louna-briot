import { prisma } from "./prisma";
import { ensureSchema } from "./schema";
import { parisLocalToDate } from "./datetime";

/**
 * Génère les créneaux disponibles.
 *
 * Lundi       : aucun
 * Mardi       : aucun
 *
 * Mercredi    : 09:30 / 13:30 / 17:30
 * Jeudi       : 09:30 / 13:30 / 17:30
 * Vendredi    : 09:30 / 13:30 / 17:30
 *
 * Samedi      : 09:30 / 13:30
 *
 * Dimanche    : 09:30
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
  // LUNDI / MARDI
  // ============================================================

  if (
    day === 1 ||
    day === 2
  ) {
    return [];
  }

  // ============================================================
  // CRÉNEAUX
  // ============================================================

  let times: [number, number][];

  // Samedi
  if (day === 6) {
    times = [
      [9, 30],
      [13, 30],
    ];
  }

  // Dimanche
  else if (day === 0) {
    times = [
      [9, 30],
    ];
  }

  // Mercredi / Jeudi / Vendredi
  else {
    times = [
      [9, 30],
      [13, 30],
      [17, 30],
    ];
  }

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