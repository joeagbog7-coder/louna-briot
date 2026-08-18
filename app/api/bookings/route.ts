import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAvailable } from "@/lib/slots";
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

    // Vérification de la prestation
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

    // Vérification de l'option / longueur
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

    // Vérification de la date
    const dt = new Date(`${date}T${time}:00`);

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

    // Créneau déjà passé
    if (dt <= new Date()) {
      return NextResponse.json(
        {
          error: "Ce créneau n'est plus disponible.",
        },
        {
          status: 409,
        }
      );
    }

    // Vérification que le créneau est libre
    const available = await isAvailable(dt);

    if (!available) {
      return NextResponse.json(
        {
          error: "Ce créneau n'est plus disponible.",
        },
        {
          status: 409,
        }
      );
    }

    // Création de la réservation
    const booking = await prisma.booking.create({
      data: {
        customerName: name,
        customerPhone: phone,
        instagram,

        dateTime: dt,

        // La cliente a choisi sa prestation.
        // Il reste à vérifier l'acompte.
        status: "PENDING_CONFIRMATION",

        service: `${service} — ${option}`,

        agreedPrice: price,

        // Acompte fixe
        depositAmount: 15,

        // En attente du paiement
        paymentStatus: "PENDING",

        // Le créneau est bloqué pendant 24 h
        expiresAt: new Date(
          Date.now() + 24 * 60 * 60 * 1000
        ),

        // La cliente dispose de 24 h pour payer
        paymentDeadline: new Date(
          Date.now() + 24 * 60 * 60 * 1000
        ),

        paymentVerificationDeadline: null,
        paymentReportedAt: null,
        paidAt: null,
        confirmedAt: null,
        customerConfirmedAt: null,
      },
    });

    return NextResponse.json({
      id: booking.id,
      service: `${service} — ${option}`,
      price,
      depositAmount: 15,
    });
  } catch (error) {
    console.error("Erreur réservation :", error);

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