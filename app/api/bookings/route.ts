import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  isAvailable,
  makeSlots,
} from "@/lib/slots";
import { parisLocalToDate } from "@/lib/datetime";
import { z } from "zod";

/*
 * ============================================================
 * TARIFS
 * ============================================================
 */

const PRICES: Record<string, Record<string, number>> = {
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

  /*
   * ==========================================================
   * NOUVELLES COIFFURES
   * ==========================================================
   */

  "Knotless Braid": {
    "Mi-dos": 60,
    "Bas du dos": 70,
  },

  "Marley Twist": {
    "Mi-dos": 55,
    "Bas du dos": 65,
    Fesses: 75,
  },

  "Vanille Afro Kinky": {
    Court: 50,
    "Mi-dos": 60,
  },

  "Nattes collées": {
    "À partir de": 30,
  },
};

/*
 * ============================================================
 * SUPPLÉMENTS
 * ============================================================
 */

const DEPOSIT = 15;

const SMALL_SIZE_EXTRA = 10;

const MOTIF_EXTRA = 10;

/*
 * ============================================================
 * VALIDATION DES DONNÉES REÇUES
 * ============================================================
 */

const S = z.object({
  date: z.string(),

  time: z.string(),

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
    .min(1),

  /*
   * Taille plus petite :
   * +10 €
   */
  smallSize: z
    .boolean()
    .optional()
    .default(false),

  /*
   * Motif :
   * +10 €
   *
   * Utilisé uniquement pour
   * les nattes collées.
   */
  motif: z
    .boolean()
    .optional()
    .default(false),
});

/*
 * ============================================================
 * POST
 * ============================================================
 */

export async function POST(
  req: NextRequest
) {
  try {
    /*
     * ========================================================
     * LECTURE DU BODY
     * ========================================================
     */

    const body =
      await req.json();

    /*
     * ========================================================
     * VALIDATION
     * ========================================================
     */

    const p =
      S.safeParse(body);

    if (!p.success) {
      console.error(
        "Données réservation invalides :",
        p.error.flatten()
      );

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
      smallSize,
      motif,
    } = p.data;

    /*
     * ========================================================
     * PRESTATION
     * ========================================================
     */

    const servicePrices =
      PRICES[
        service as keyof typeof PRICES
      ];

    if (!servicePrices) {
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

    /*
     * ========================================================
     * OPTION / LONGUEUR
     * ========================================================
     */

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

    /*
     * ========================================================
     * CALCUL DU PRIX FINAL
     * ========================================================
     *
     * IMPORTANT :
     * Le prix est recalculé ici côté serveur.
     *
     * On ne fait donc pas confiance au prix
     * envoyé par le navigateur.
     */

    let finalPrice = price;

    /*
     * Taille plus petite
     * +10 €
     */

    if (smallSize) {
      finalPrice += SMALL_SIZE_EXTRA;
    }

    /*
     * Motif
     * +10 €
     *
     * Le motif est autorisé uniquement
     * pour les nattes collées.
     */

    if (motif) {
      if (service !== "Nattes collées") {
        return NextResponse.json(
          {
            error:
              "Le supplément motif est disponible uniquement pour les nattes collées.",
          },
          {
            status: 400,
          }
        );
      }

      finalPrice += MOTIF_EXTRA;
    }

    /*
     * ========================================================
     * DATE + HEURE LOCALE PARIS
     * ========================================================
     */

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

    /*
     * ========================================================
     * DATE MINIMUM
     * ========================================================
     */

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

    /*
     * ========================================================
     * VÉRIFICATION DU CRÉNEAU AUTORISÉ
     * ========================================================
     */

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

    /*
     * ========================================================
     * CRÉNEAU PASSÉ
     * ========================================================
     */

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

    /*
     * ========================================================
     * VÉRIFICATION DISPONIBILITÉ
     * ========================================================
     */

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

    /*
     * ========================================================
     * DÉLAI DE PAIEMENT : 72H
     * ========================================================
     */

    const paymentDeadline =
      new Date(
        Date.now() +
          72 *
            60 *
            60 *
            1000
      );

    /*
     * ========================================================
     * NOM COMPLET DE LA PRESTATION
     * ========================================================
     */

    let serviceLabel =
      `${service} — ${option}`;

    /*
     * Ajouter les options au résumé
     */

    if (smallSize) {
      serviceLabel +=
        " — Taille plus petite";
    }

    if (
      motif &&
      service === "Nattes collées"
    ) {
      serviceLabel +=
        " — Motif";
    }

    /*
     * ========================================================
     * CRÉATION DE LA RÉSERVATION
     * ========================================================
     */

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

          /*
           * Exemple :
           *
           * Marley Twist — Fesses
           *
           * ou :
           *
           * Nattes collées — À partir de — Motif
           */

          service:
            serviceLabel,

          /*
           * PRIX FINAL CALCULÉ CÔTÉ SERVEUR
           */

          agreedPrice:
            finalPrice,

          /*
           * ACOMPTE
           */

          depositAmount:
            DEPOSIT,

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

    /*
     * ========================================================
     * RÉPONSE
     * ========================================================
     */

    return NextResponse.json({
      id:
        booking.id,

      service:
        serviceLabel,

      price:
        finalPrice,

      depositAmount:
        DEPOSIT,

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