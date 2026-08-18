import { prisma } from "./prisma";
import { ensureSchema } from "./schema";

export function makeSlots(date: Date) {
  // Pas de rendez-vous le lundi ni le mardi
  const day = date.getDay();

  if (day === 1 || day === 2) {
    return [];
  }

  const times: [number, number][] = [
    [9, 30],
    [13, 30],
    [17, 30],
  ];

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