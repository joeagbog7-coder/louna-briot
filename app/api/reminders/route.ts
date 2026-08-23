import { ensureSchema } from "@/lib/schema";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/*
 * ============================================================
 * CONFIGURATION
 * ============================================================
 */

const REMINDER_WINDOW_MINUTES = 30;

/*
 * Adresse communiquée uniquement dans le rappel de la veille.
 */

const APPOINTMENT_ADDRESS =
  "129 rue Châtillon, 35000 Rennes";

/*
 * Consigne d'arrivée.
 */

const ARRIVAL_INSTRUCTIONS =
  "À votre arrivée, sonnez à l’interphone « Medelinne ».";

/*
 * ============================================================
 * OUTILS
 * ============================================================
 */

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/*
 * Vérifie si une date est approximativement dans
 * la fenêtre recherchée.
 */

function isWithinWindow(
  dateTime: Date,
  target: Date
) {
  const difference =
    Math.abs(
      dateTime.getTime() -
        target.getTime()
    ) / 60000;

  return (
    difference <=
    REMINDER_WINDOW_MINUTES
  );
}

/*
 * ============================================================
 * POST
 * ============================================================
 *
 * Cette route est appelée automatiquement par le système
 * de rappel.
 *
 * Elle cherche :
 *
 * - les rendez-vous autour de 48 h
 * - les rendez-vous autour de 24 h
 *
 * uniquement si :
 *
 * - la réservation est CONFIRMED
 * - le téléphone existe
 * - le rappel correspondant n'a pas déjà été envoyé
 *
 * ============================================================
 */

export async function POST(
  req: NextRequest
) {
  try {
    await ensureSchema();

    /*
     * Protection de la route.
     */

    if (
      process.env.REMINDER_SECRET &&
      req.headers.get(
        "x-reminder-secret"
      ) !==
        process.env.REMINDER_SECRET
    ) {
      return NextResponse.json(
        {
          error:
            "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    const now =
      new Date();

    /*
     * ========================================================
     * RECHERCHE DES RENDEZ-VOUS
     * ========================================================
     */

    const bookings =
      await prisma.booking.findMany(
        {
          where: {
            status:
              "CONFIRMED",

            customerPhone: {
              not: null,
            },

            dateTime: {
              gt: now,
            },
          },

          orderBy: {
            dateTime:
              "asc",
          },
        }
      );

    let reminder48h = 0;
    let reminder24h = 0;

    /*
     * ========================================================
     * TRAITEMENT
     * ========================================================
     */

    for (
      const booking of bookings
    ) {
      const appointment =
        new Date(
          booking.dateTime
        );

      /*
       * Temps restant avant le rendez-vous.
       */

      const hoursUntil =
        (
          appointment.getTime() -
          now.getTime()
        ) /
        (1000 *
          60 *
          60);

      /*
       * ======================================================
       * RAPPEL 48 H
       * ======================================================
       */

      if (
        hoursUntil >=
          47.5 &&
        hoursUntil <=
          48.5 &&
        !booking.reminder48hSentAt
      ) {
        /*
         * Message préparé ici.
         *
         * L'envoi réel sera branché avec Twilio.
         */

        const message =
          `Bonjour ${booking.customerName} 😊\n\n` +
          `Petit rappel : votre rendez-vous chez Braid by Joelle est prévu dans 48 h.\n\n` +
          `📅 ${formatDate(appointment)}\n` +
          `🕐 ${formatTime(appointment)}\n` +
          `💇🏾‍♀️ ${booking.service ?? "Votre prestation"}\n\n` +
          `L’adresse et les informations nécessaires pour votre arrivée vous seront envoyées demain.\n\n` +
          `À bientôt 🤍`;

        console.log(
          "SMS 48H À ENVOYER :",
          {
            to:
              booking.customerPhone,
            message,
          }
        );

        /*
         * IMPORTANT :
         * Pour l'instant on marque le rappel comme traité
         * uniquement lorsque le mode test est activé.
         *
         * Quand Twilio sera branché, cette partie sera remplacée
         * par l'appel réel à l'API SMS.
         */

        if (
          process.env.SMS_PROVIDER ===
          "twilio"
        ) {
          // Envoi Twilio à ajouter
          // avant de passer en production.
        }

        /*
         * On ne marque pas encore le rappel comme envoyé
         * tant que Twilio n'est pas configuré.
         */

        if (
          process.env.SMS_PROVIDER ===
          "twilio"
        ) {
          await prisma.booking.update(
            {
              where: {
                id:
                  booking.id,
              },

              data: {
                reminder48hSentAt:
                  new Date(),
              },
            }
          );

          reminder48h++;
        }
      }

      /*
       * ======================================================
       * RAPPEL 24 H
       * ======================================================
       */

      if (
        hoursUntil >=
          23.5 &&
        hoursUntil <=
          24.5 &&
        !booking.reminder24hSentAt
      ) {
        /*
         * Message de la veille.
         *
         * Celui-ci contient l'adresse
         * et les consignes d'arrivée.
         */

        const message =
          `Bonjour ${booking.customerName} 😊\n\n` +
          `Votre rendez-vous chez Braid by Joelle est prévu demain à ${formatTime(appointment)}.\n\n` +
          `📍 ${APPOINTMENT_ADDRESS}\n\n` +
          `🏠 ${ARRIVAL_INSTRUCTIONS}\n\n` +
          `Merci de respecter l’heure de votre rendez-vous. En cas de retard, le rendez-vous peut être automatiquement annulé.\n\n` +
          `À demain 🤍`;

        console.log(
          "SMS 24H À ENVOYER :",
          {
            to:
              booking.customerPhone,
            message,
          }
        );

        /*
         * Envoi réel Twilio à brancher ensuite.
         */

        if (
          process.env.SMS_PROVIDER ===
          "twilio"
        ) {
          // Envoi Twilio à ajouter
          // avant de passer en production.
        }

        if (
          process.env.SMS_PROVIDER ===
          "twilio"
        ) {
          await prisma.booking.update(
            {
              where: {
                id:
                  booking.id,
              },

              data: {
                reminder24hSentAt:
                  new Date(),
              },
            }
          );

          reminder24h++;
        }
      }
    }

    /*
     * ========================================================
     * RÉPONSE
     * ========================================================
     */

    return NextResponse.json({
      success: true,

      reminder48h,

      reminder24h,

      total:
        reminder48h +
        reminder24h,
    });
  } catch (error) {
    console.error(
      "Erreur rappels SMS :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de traiter les rappels.",
      },
      {
        status: 500,
      }
    );
  }
}