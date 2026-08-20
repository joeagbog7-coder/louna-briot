import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  isAvailable,
  makeSlots,
} from "@/lib/slots";
import { z } from "zod";

const PRICES = {
  "Boho French Curl": {
    Court: 55,
    "Mi-dos": 65,
    "Bas du dos": 75,
    Fesses: 85,
  },

  "Jada Braid": {
    Crochet: 50,
    Tissage: 55,
  },

  "Fulani Braid": {
    Épaules: 50,
    "Mi-dos": 60,
    "Bas du dos": 70,
    Fesses: 80,
  },

  "Island Twist": {
    Épaules: 50,
    "Mi-dos": 60,
    "Bas du dos": 70,
    Fesses: 80,
  },

  "Faux Locs Crochet": {
    Standard: 55,
  },

  "Invisible Locs": {
    "Mi-dos": 60,
    "Bas du dos": 65,
  },

  "Knotless Bouclés": {
    Épaules: 50,
    "Mi-dos": 60,
    "Bas du dos": 70,
    Fesses: 85,
  },

  "Boho Braid": {
    Court: 50,
    "Mi-dos": 60,
    "Bas du dos": 70,
    Fesses: 85,
  },
} as const;

const S = z.object({
  date: z.string(),
  time: z.string(),
  name: z.string().min(2),
  phone: z.string().optional(),
  instagram: z.string().optional(),
  service: z.string().min(1),
  option: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const p = S.safeParse(body);

    if (!p.success) {
      return NextResponse.json(
        {
          error: "Informations invalides.",
        },
        {
          status: 400,
        }
      );
    }

    const {
      date,
      time,
      name,
      phone,
      instagram,
      service,
      option,
    } = p.data;

    // ============================================================
    // VÉRIFICATION DE LA PRESTATION
    // ============================================================

    const servicePrices =
      PRICES[service as keyof typeof PRICES];

    if (!servicePrices) {
      return NextResponse.json(
        {
          error: "Cette prestation n'existe pas.",
        },
        {
          status: 400,
        }
      );
    }

    // ============================================================
    // VÉRIFICATION DE L'OPTION / LONGUEUR
    // ============================================================

    const price =
      servicePrices[
        option as keyof typeof servicePrices
      ];

    if (price === undefined) {
      return NextResponse.json(
        {
          error:
            "Cette option n'est pas disponible pour cette prestation.",
        },
        {
          status: 400,
        }
      );
    }

    // ============================================================
    // VÉRIFICATION DATE / HEURE
    // ============================================================

    const dt = new Date(
      `${date}T${time}:00`
    );

    if (isNaN(dt.getTime())) {
      return NextResponse.json(
        {
          error: "Date ou heure invalide.",
        },
        {
          status: 400,
        }
      );
    }

    // ============================================================
    // DATE MINIMUM : 7 SEPTEMBRE 2026
    // ============================================================

    const firstBookingDate = new Date(
      "2026-09-07T00:00:00"
    );

    if (dt < firstBookingDate) {
      return NextResponse.json(
        {
          error:
            "Les réservations commencent à partir du 7 septembre 2026.",
        },
        {
          status: 400,
        }
      );
    }

    // ============================================================
    // VÉRIFICATION DU CRÉNEAU AUTORISÉ
    // ============================================================
    //
    // Cette vérification empêche quelqu'un de contourner
    // l'interface et d'envoyer manuellement un horaire interdit.
    //
    // Samedi    : 09:30 / 13:30
    // Dimanche  : 09:30
    // Lun./Mar. : aucun
    // Mer./Jeu./Ven. : 09:30 / 13:30 / 17:30
    // ============================================================

    const allowedSlots = makeSlots(
      new Date(`${date}T00:00:00`)
    );

    const isAllowedTime = allowedSlots.some(
      (slot) =>
        slot.getTime() === dt.getTime()
    );

    if (!isAllowedTime) {
      return NextResponse.json(
        {
          error:
            "Ce créneau n'est pas disponible à la réservation.",
        },
        {
          status: 400,
        }
      );
    }

    // ============================================================
    // CRÉNEAU DÉJÀ PASSÉ
    // ============================================================

    if (dt <= new Date()) {
      return NextResponse.json(
        {
          error:
            "Ce créneau n'est plus disponible.",
        },
        {
          status: 409,
        }
      );
    }

    // ============================================================
    // VÉRIFICATION QUE LE CRÉNEAU EST LIBRE
    // ============================================================

    const available =
      await isAvailable(dt);

    if (!available) {
      return NextResponse.json(
        {
          error:
            "Ce créneau n'est plus disponible.",
        },
        {
          status: 409,
        }
      );
    }

    // ============================================================
    // CRÉATION DE LA RÉSERVATION
    // ============================================================

    const booking =
      await prisma.booking.create({
        data: {
          customerName: name,
          customerPhone: phone,
          instagram,

          dateTime: dt,

          // La cliente a choisi sa prestation.
          // Il reste à vérifier l'acompte.
          status:
            "PENDING_CONFIRMATION",

          service:
            `${service} — ${option}`,

          agreedPrice: price,

          // Acompte fixe
          depositAmount: 15,

          // En attente du paiement
          paymentStatus: "PENDING",

          // Le créneau est bloqué pendant 24 h
          expiresAt: new Date(
            Date.now() +
              24 * 60 * 60 * 1000
          ),

          // La cliente dispose de 24 h pour payer
          paymentDeadline: new Date(
            Date.now() +
              24 * 60 * 60 * 1000
          ),

          paymentVerificationDeadline:
            null,

          paymentReportedAt: null,

          paidAt: null,

          confirmedAt: null,

          customerConfirmedAt:
            null,
        },
      });

    return NextResponse.json({
      id: booking.id,

      service:
        `${service} — ${option}`,

      price,

      depositAmount: 15,
    });
  } catch (error) {
    console.error(
      "Erreur réservation :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible d'enregistrer la réservation. Réessaie dans quelques secondes.",
      },
      {
        status: 500,
      }
    );
  }
}