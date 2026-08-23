import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type BookingResult = {
  id: string;
  customerName: string;
  dateTime: Date;
  status: string;
  service: string | null;
  agreedPrice: number | null;
  depositAmount: number;
  paymentStatus: string;
};

function normalizePhone(phone: string) {
  return phone
    .replace(/[^0-9+]/g, "")
    .replace(/^00/, "+");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const phone = normalizePhone(
      String(body.phone || "").trim()
    );

    if (!phone) {
      return NextResponse.json(
        {
          error:
            "Veuillez renseigner votre numéro de téléphone.",
        },
        { status: 400 }
      );
    }

    const digits = phone.replace(/\D/g, "");
    const lastDigits = digits.slice(-9);

    const bookings =
      await prisma.booking.findMany({
        where: {
          OR: [
            {
              customerPhone: phone,
            },
            {
              customerPhone: {
                contains: lastDigits,
              },
            },
          ],

          status: {
            not: "EXPIRED",
          },

          dateTime: {
            gte: new Date(),
          },
        },

        orderBy: {
          dateTime: "asc",
        },

        take: 5,
      });

    if (bookings.length === 0) {
      return NextResponse.json(
        {
          error:
            "Aucune réservation à venir n’a été trouvée avec ce numéro.",
        },
        { status: 404 }
      );
    }

    const result: BookingResult[] =
      bookings.map(
        (booking: BookingResult) => ({
          id: booking.id,
          customerName:
            booking.customerName,
          dateTime: booking.dateTime,
          status: booking.status,
          service: booking.service,
          agreedPrice:
            booking.agreedPrice,
          depositAmount:
            booking.depositAmount,
          paymentStatus:
            booking.paymentStatus,
        })
      );

    return NextResponse.json({
      bookings: result,
    });
  } catch (error) {
    console.error(
      "POST /api/bookings/find :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de rechercher la réservation.",
      },
      { status: 500 }
    );
  }
}