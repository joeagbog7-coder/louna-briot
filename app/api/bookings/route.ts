import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  isAvailable,
  makeSlots,
} from "@/lib/slots";
import { parisLocalToDate } from "@/lib/datetime";
import { z } from "zod";

/* ==========================================================
   TARIFS LOUNA BRIOT
   ========================================================== */

const PRICES = {
  "Gel X / Pose américaine": 40,
  "Gainage": 45,
  "Semi-permanent": 35,
  "Dépose seule": 20,
  "Dépose + prestation": 15,
} as const;


/* ==========================================================
   VALIDATION
   ========================================================== */

const S = z.object({

  date: z
    .string()
    .min(1),

  time: z
    .string()
    .min(1),

  name: z
    .string()
    .min(2),

  phone: z
    .string()
    .optional(),

  instagram: z
    .string()
    .optional(),

  service: z
    .string()
    .min(1),

  option: z
    .string()
    .optional()
    .default("Aucune"),
});


/* ==========================================================
   POST
   ========================================================== */

export async function POST(
  req: NextRequest
) {

  try {

    const body =
      await req.json();

    const p =
      S.safeParse(body);


    /* ======================================================
       VALIDATION
       ====================================================== */

    if (!p.success) {

      return NextResponse.json(
        {
          error:
            "Informations invalides.",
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


    /* ======================================================
       PRESTATION
       ====================================================== */

    const price =
      PRICES[
        service as keyof typeof PRICES
      ];


    if (price === undefined) {

      return NextResponse.json(
        {
          error:
            "Cette prestation n'existe pas.",
        },
        {
          status: 400,
        }
      );

    }


    /* ======================================================
       DATE + HEURE LOCALE PARIS
       ====================================================== */

    let dt: Date;

    try {

      dt =
        parisLocalToDate(
          date,
          time
        );

    } catch {

      return NextResponse.json(
        {
          error:
            "Date ou heure invalide.",
        },
        {
          status: 400,
        }
      );

    }


    /* ======================================================
       DATE MINIMUM
       ====================================================== */

    const firstBookingDate =
      parisLocalToDate(
        "2026-09-07",
        "00:00"
      );


    if (
      dt < firstBookingDate
    ) {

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


    /* ======================================================
       CRÉNEAUX AUTORISÉS
       ====================================================== */

    const allowedSlots =
      makeSlots(dt);


    const isAllowedTime =
      allowedSlots.some(
        (slot) =>
          slot.getTime() ===
          dt.getTime()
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


    /* ======================================================
       CRÉNEAU PASSÉ
       ====================================================== */

    if (
      dt <= new Date()
    ) {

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


    /* ======================================================
       CRÉNEAU LIBRE
       ====================================================== */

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


    /* ======================================================
       DÉLAI DE PAIEMENT
       ====================================================== */

    const paymentDeadline =
      new Date(
        Date.now() +
          72 *
            60 *
            60 *
            1000
      );


    /* ======================================================
       NOM DE LA PRESTATION
       ====================================================== */

    const serviceName =
      option &&
      option !== "Aucune"
        ? `${service} — ${option}`
        : service;


    /* ======================================================
       CRÉATION DE LA RÉSERVATION
       ====================================================== */

    const booking =
      await prisma.booking.create({

        data: {

          customerName:
            name,

          customerPhone:
            phone,

          instagram,

          dateTime:
            dt,

          status:
            "PENDING_CONFIRMATION",

          service:
            serviceName,

          agreedPrice:
            price,

          depositAmount:
            15,

          paymentStatus:
            "PENDING",

          expiresAt:
            paymentDeadline,

          paymentDeadline:
            paymentDeadline,

          paymentVerificationDeadline:
            null,

          paymentReportedAt:
            null,

          paidAt:
            null,

          confirmedAt:
            null,

          customerConfirmedAt:
            null,

        },

      });


    /* ======================================================
       RÉPONSE
       ====================================================== */

    return NextResponse.json({

      id:
        booking.id,

      service:
        serviceName,

      price,

      depositAmount:
        15,

      paymentDeadline:
        booking.paymentDeadline,

      paymentDeadlineHours:
        72,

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