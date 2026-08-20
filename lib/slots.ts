import { prisma } from "./prisma";
import { ensureSchema } from "./schema";

export function makeSlots(date: Date) {
  // Les réservations commencent à partir du 7 septembre 2026
  const firstBookingDate = new Date(2026, 8, 7); // 8 = septembre
  firstBookingDate.setHours(0, 0, 0, 0);

  const currentDate = new Date(date);
  currentDate.setHours(0, 0, 0, 0);

  if (currentDate < firstBookingDate) {
    return [];
  }

  const day = date.getDay();

  // Pas de rendez-vous le lundi ni le mardi
  if (day === 1 || day === 2) {
    return [];
  }

  let times: [number, number][];

  // Samedi : uniquement 9h30 et 13h30
  if (day === 6) {
    times = [
      [9, 30],
      [13, 30],
    ];
  }

  // Dimanche : uniquement 9h30
  else if (day === 0) {
    times = [
      [9, 30],
    ];
  }

  // Mercredi, jeudi et vendredi :
  // créneaux habituels
  else {
    times = [
      [9, 30],
      [13, 30],
      [17, 30],
    ];
  }

  return times.map(([h, m]) => {
    const d = new Date(date);
    d.setHours(h, m, 0, 0);
    return d;
  });
}

/**
 * Expire les réservations dont le délai est dépassé.
 *
 * PENDING_DM :
 * - Joelle n'a pas encore renseigné la prestation.
 *
 * PENDING_CONFIRMATION :
 * - La prestation est définie.
 * - La cliente dispose de 30 h pour effectuer l'acompte.
 *
 * Une réservation dont le virement a déjà été signalé
 * possède expiresAt = null et n'est donc pas supprimée
 * pendant les 24 h de vérification de Joelle.
 */
export async function cleanupExpired() {
  await ensureSchema();

  const now = new Date();

  await prisma.booking.updateMany({
    where: {
      status: {
        in: ["PENDING_DM", "PENDING_CONFIRMATION"],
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

export async function isAvailable(dt: Date) {
  await cleanupExpired();

  const booking = await prisma.booking.findFirst({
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