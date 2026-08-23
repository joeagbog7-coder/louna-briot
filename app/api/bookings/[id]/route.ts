import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/admin";

type Params = {
  params: Promise<{ id: string }>;
};

const DEADLINE_HOURS = 72;

const deadlineFromNow = () =>
  new Date(
    Date.now() +
      DEADLINE_HOURS * 60 * 60 * 1000
  );

export async function GET(
  _req: NextRequest,
  { params }: Params
) {
  try {
    const { id } = await params;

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
    console.error(
      "GET /api/bookings/[id] :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de récupérer la réservation.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: Params
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const booking = await prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      return NextResponse.json(
        {
          error:
            "Réservation introuvable.",
        },
        { status: 404 }
      );
    }

    // ============================================================
    // CLIENT : CONFIRMATION DE LA RÉSERVATION
    // ============================================================

    if (body.action === "customer_confirm") {
      if (
        booking.status !==
        "PENDING_CONFIRMATION"
      ) {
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

      // ==========================================================
      // DÉLAI DE 72 H
      // ==========================================================

      const deadline =
        deadlineFromNow();

      const updated =
        await prisma.booking.update({
          where: { id },

          data: {
            customerConfirmedAt:
              new Date(),

            paymentStatus:
              "PENDING",

            paymentDeadline:
              deadline,

            expiresAt:
              deadline,

            status:
              "PENDING_CONFIRMATION",
          },
        });

      return NextResponse.json(
        updated
      );
    }

    // ============================================================
    // CLIENT : ANNULATION
    // ============================================================

    if (
      body.action ===
      "customer_cancel"
    ) {
      if (
        booking.status ===
        "CANCELLED"
      ) {
        return NextResponse.json(
          {
            error:
              "Cette réservation est déjà annulée.",
          },
          { status: 409 }
        );
      }

      if (
        booking.status ===
          "EXPIRED"
      ) {
        return NextResponse.json(
          {
            error:
              "Cette réservation a expiré et ne peut plus être annulée.",
          },
          { status: 409 }
        );
      }

      const hoursUntilAppointment =
        (booking.dateTime.getTime() -
          Date.now()) /
        (1000 * 60 * 60);

      if (
        hoursUntilAppointment < 48
      ) {
        return NextResponse.json(
          {
            error:
              "L’annulation en ligne est possible jusqu’à 48 h avant le rendez-vous. Contacte Joelle pour toute demande.",
          },
          { status: 409 }
        );
      }

      const updated =
        await prisma.booking.update({
          where: { id },

          data: {
            status:
              "CANCELLED",

            paymentStatus:
              booking.paymentStatus ===
              "PAID"
                ? "PAID"
                : booking.paymentStatus,

            expiresAt:
              null,

            paymentDeadline:
              null,

            paymentVerificationDeadline:
              null,
          },
        });

      return NextResponse.json(
        updated
      );
    }

    // ============================================================
    // CLIENT : SIGNALER LE VIREMENT
    // ============================================================

    if (
      body.action ===
      "report_payment"
    ) {
      if (
        booking.paymentStatus !==
        "PENDING"
      ) {
        return NextResponse.json(
          {
            error:
              "Le paiement n'est pas actuellement attendu.",
          },
          { status: 409 }
        );
      }

      // ==========================================================
      // LE DÉLAI DE PAIEMENT EST DE 72 H
      // ==========================================================

      if (
        booking.paymentDeadline &&
        booking.paymentDeadline <
          new Date()
      ) {
        const updated =
          await prisma.booking.update({
            where: { id },

            data: {
              paymentStatus:
                "EXPIRED",

              status:
                "EXPIRED",
            },
          });

        return NextResponse.json(
          {
            error:
              "Le délai de paiement de 72 heures est dépassé.",

            booking:
              updated,
          },
          { status: 409 }
        );
      }

      // ==========================================================
      // JOELLE A 72 H POUR VÉRIFIER LE VIREMENT
      // ==========================================================

      const verificationDeadline =
        deadlineFromNow();

      const updated =
        await prisma.booking.update({
          where: { id },

          data: {
            paymentReportedAt:
              new Date(),

            paymentVerificationDeadline:
              verificationDeadline,

            expiresAt:
              verificationDeadline,
          },
        });

      return NextResponse.json(
        updated
      );
    }

    // ============================================================
    // ADMIN : CONFIRMER LE PAIEMENT
    // ============================================================

    if (
      body.action ===
      "confirm_payment"
    ) {
      if (!(await isAdmin())) {
        return NextResponse.json(
          {
            error:
              "Non autorisé.",
          },
          { status: 401 }
        );
      }

      if (
        booking.paymentStatus !==
        "PENDING"
      ) {
        return NextResponse.json(
          {
            error:
              "Ce paiement n'est pas en attente.",
          },
          { status: 409 }
        );
      }

      const updated =
        await prisma.booking.update({
          where: { id },

          data: {
            paymentStatus:
              "PAID",

            paidAt:
              new Date(),

            confirmedAt:
              new Date(),

            status:
              "CONFIRMED",

            expiresAt:
              null,

            paymentDeadline:
              null,

            paymentVerificationDeadline:
              null,
          },
        });

      return NextResponse.json(
        updated
      );
    }

    // ============================================================
    // ADMIN : ANNULER
    // ============================================================

    if (
      body.action ===
      "admin_cancel"
    ) {
      if (!(await isAdmin())) {
        return NextResponse.json(
          {
            error:
              "Non autorisé.",
          },
          { status: 401 }
        );
      }

      const updated =
        await prisma.booking.update({
          where: { id },

          data: {
            status:
              "CANCELLED",
          },
        });

      return NextResponse.json(
        updated
      );
    }

    // ============================================================
    // ADMIN : DÉFINIR LA PRESTATION
    // ============================================================

    if (
      body.action ===
      "set_details"
    ) {
      if (!(await isAdmin())) {
        return NextResponse.json(
          {
            error:
              "Non autorisé.",
          },
          { status: 401 }
        );
      }

      const service =
        String(
          body.service || ""
        ).trim();

      if (!service) {
        return NextResponse.json(
          {
            error:
              "La prestation est obligatoire.",
          },
          { status: 400 }
        );
      }

      const agreedPrice =
        body.agreedPrice === null ||
        body.agreedPrice ===
          undefined ||
        body.agreedPrice === ""
          ? null
          : Number(
              body.agreedPrice
            );

      if (
        agreedPrice !== null &&
        (
          !Number.isFinite(
            agreedPrice
          ) ||
          agreedPrice < 0
        )
      ) {
        return NextResponse.json(
          {
            error:
              "Prix invalide.",
          },
          { status: 400 }
        );
      }

      const updated =
        await prisma.booking.update({
          where: { id },

          data: {
            service,

            agreedPrice,

            durationMinutes:
              body.durationMinutes !==
              undefined
                ? Number(
                    body.durationMinutes
                  )
                : undefined,

            notes:
              body.notes !==
              undefined
                ? String(
                    body.notes
                  )
                : undefined,

            status:
              "PENDING_CONFIRMATION",

            paymentStatus:
              "NOT_STARTED",

            paymentDeadline:
              null,

            paymentVerificationDeadline:
              null,

            paymentReportedAt:
              null,

            paidAt:
              null,

            confirmedAt:
              null,
          },
        });

      return NextResponse.json(
        updated
      );
    }

    // ============================================================
    // ACTION INCONNUE
    // ============================================================

    return NextResponse.json(
      {
        error:
          "Action inconnue.",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error(
      "PATCH /api/bookings/[id] :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de modifier la réservation.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: Params
) {
  try {
    const { id } = await params;

    if (!(await isAdmin())) {
      return NextResponse.json(
        {
          error:
            "Non autorisé.",
        },
        { status: 401 }
      );
    }

    const booking =
      await prisma.booking.findUnique({
        where: { id },
      });

    if (!booking) {
      return NextResponse.json(
        {
          error:
            "Réservation introuvable.",
        },
        { status: 404 }
      );
    }

    await prisma.booking.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,

      message:
        "Réservation supprimée définitivement.",
    });
  } catch (error) {
    console.error(
      "DELETE /api/bookings/[id] :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de supprimer la réservation.",
      },
      { status: 500 }
    );
  }
}