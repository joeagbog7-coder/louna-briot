import { NextRequest, NextResponse } from "next/server";
import { ensureSchema } from "@/lib/schema";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/admin";

export async function GET(_: NextRequest) {
  try {
    await ensureSchema();

    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "Non autorisé." },
        { status: 401 }
      );
    }

    const bookings = await prisma.booking.findMany({
      orderBy: {
        dateTime: "asc",
      },
    });

    return NextResponse.json(bookings);
  } catch (error) {
    console.error(
      "Erreur GET /api/admin/bookings :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de récupérer les réservations.",
      },
      { status: 500 }
    );
  }
}
