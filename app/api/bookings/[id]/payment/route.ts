import { ensureSchema } from "@/lib/schema";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/admin";

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await ensureSchema();

    const booking = await prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Réservation introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json(booking);
  } catch (error) {
    console.error("Erreur GET booking :", error);

    return NextResponse.json(
      {
        error: "Impossible de récupérer la réservation.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    await ensureSchema();

    const booking = await prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Réservation introuvable." },
        { status: 404 }
      );
    }

    /*
     * ============================================================
     * ACTION 1
     * Joelle renseigne la prestation et le prix
     * ============================================================
     */

    if (body.action === "set_details") {
      if (!(await isAdmin())) {
        return NextResponse.json(
          { error: "Non autorisé." },
          { status: 401 }
        );
      }

      const service = String(body.service || "").trim();

      if (!service) {
        return NextResponse.json(
          { error: "La prestation est obligatoire." },
          { status: 400 }
        );
      }

      const agreedPrice =
        body.agreedPrice === null ||
        body.agreedPrice === undefined ||
        body.agreedPrice === ""
          ? null
          : Number(body.agreedPrice);

      if (
        agreedPrice !== null &&
        (!Number.isFinite(agreedPrice) || agreedPrice < 0)
      ) {
        return NextResponse.json(
          { error: "Prix invalide." },
          { status: 400 }
        );
      }

      const updated = await prisma.booking.update({
        where: { id },
        data: {
          service,
          agreedPrice,

          durationMinutes:
            body.durationMinutes !== undefined
              ? Number(body.durationMinutes)
              : undefined,

          notes:
            body.notes !== undefined
              ? String(body.notes)
              : undefined,

          status: "PENDING_CONFIRMATION",

          paymentStatus: "NOT_STARTED",

          paymentDeadline: null,

          paymentVerificationDeadline: null,

          paymentReportedAt: null,

          paidAt: null,

          confirmedAt: null,
        },
      });

      return NextResponse.json(updated);
    }

    /*
     * ============================================================
     * ACTION 2
     * La cliente confirme la prestation et le prix
     *
     * DÉLAI DE PAIEMENT : 30 HEURES
     * ============================================================
     */

    if (body.action === "customer_confirm") {
      if (booking.status !== "PENDING_CONFIRMATION") {
        return NextResponse.json(
          {
            error:
              "Cette réservation ne peut plus être confirmée.",
          },
          { status: 409 }
        );
      }

      if (
        !booking.service ||
        booking.agreedPrice === null
      ) {
        return NextResponse.json(
          {
            error:
              "La prestation n'a pas encore été définie.",
          },
          { status: 409 }
        );
      }

      /*
       * 30 heures pour effectuer l'acompte.
       *
       * Cela laisse une marge aux clientes dont la banque
       * demande du temps pour enregistrer le bénéficiaire/RIB.
       */

      const deadline = new Date(
        Date.now() + 30 * 60 * 60 * 1000
      );

      const updated = await prisma.booking.update({
        where: { id },

        data: {
          customerConfirmedAt: new Date(),

          paymentStatus: "PENDING",

          paymentDeadline: deadline,

          status: "PENDING_CONFIRMATION",
        },
      });

      return NextResponse.json(updated);
    }

    /*
     * ============================================================
     * ACTION 3
     * La cliente refuse finalement le rendez-vous
     * ============================================================
     */

    if (body.action === "customer_cancel") {
      if (booking.status === "CONFIRMED") {
        return NextResponse.json(
          {
            error:
              "Ce rendez-vous est déjà confirmé. Contacte Joelle pour toute modification.",
          },
          { status: 409 }
        );
      }

      const updated = await prisma.booking.update({
        where: { id },

        data: {
          status: "CANCELLED",

          paymentStatus:
            booking.paymentStatus === "PAID"
              ? "PAID"
              : "NOT_STARTED",
        },
      });

      return NextResponse.json(updated);
    }

    /*
     * ============================================================
     * ACTION 4
     * La cliente indique qu'elle a effectué le virement
     *
     * Le système vérifie que le délai de 30 heures
     * n'est pas dépassé.
     * ============================================================
     */

    if (body.action === "report_payment") {
      if (booking.paymentStatus !== "PENDING") {
        return NextResponse.json(
          {
            error:
              "Le paiement n'est pas actuellement attendu pour cette réservation.",
          },
          { status: 409 }
        );
      }

      /*
       * Vérification du délai de paiement.
       */

      if (
        booking.paymentDeadline &&
        booking.paymentDeadline < new Date()
      ) {
        await prisma.booking.update({
          where: { id },

          data: {
            paymentStatus: "EXPIRED",

            status: "EXPIRED",
          },
        });

        return NextResponse.json(
          {
            error:
              "Le délai de paiement de 30 heures est dépassé.",
          },
          { status: 409 }
        );
      }

      /*
       * Après avoir signalé le virement,
       * Joelle dispose également de 30 heures
       * pour vérifier son compte bancaire.
       */

      const verificationDeadline = new Date(
        Date.now() + 30 * 60 * 60 * 1000
      );

      const updated = await prisma.booking.update({
        where: { id },

        data: {
          paymentReportedAt: new Date(),

          paymentVerificationDeadline:
            verificationDeadline,
        },
      });

      return NextResponse.json(updated);
    }

    /*
     * ============================================================
     * ACTION 5
     * Joelle confirme réellement le virement
     * ============================================================
     */

    if (body.action === "confirm_payment") {
      if (!(await isAdmin())) {
        return NextResponse.json(
          { error: "Non autorisé." },
          { status: 401 }
        );
      }

      if (booking.paymentStatus !== "PENDING") {
        return NextResponse.json(
          {
            error:
              "Ce paiement n'est pas en attente.",
          },
          { status: 409 }
        );
      }

      const updated = await prisma.booking.update({
        where: { id },

        data: {
          paymentStatus: "PAID",

          paidAt: new Date(),

          confirmedAt: new Date(),

          status: "CONFIRMED",
        },
      });

      return NextResponse.json(updated);
    }

    /*
     * ============================================================
     * ACTION 6
     * Joelle annule une réservation
     * ============================================================
     */

    if (body.action === "admin_cancel") {
      if (!(await isAdmin())) {
        return NextResponse.json(
          { error: "Non autorisé." },
          { status: 401 }
        );
      }

      const updated = await prisma.booking.update({
        where: { id },

        data: {
          status: "CANCELLED",
        },
      });

      return NextResponse.json(updated);
    }

    /*
     * ============================================================
     * ACTION INCONNUE
     * ============================================================
     */

    return NextResponse.json(
      {
        error: "Action inconnue.",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error(
      "Erreur PATCH booking :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de modifier la réservation. Réessaie dans quelques secondes.",
      },
      { status: 500 }
    );
  }
}