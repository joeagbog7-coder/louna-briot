import { NextResponse } from "next/server";

export async function GET() {
  try {
    const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();

    if (!publicKey) {
      return NextResponse.json(
        {
          error: "VAPID_PUBLIC_KEY manquante dans .env",
        },
        { status: 500 }
      );
    }

    // Retire éventuellement des guillemets accidentels
    const cleanKey = publicKey.replace(/^["']|["']$/g, "");

    // Une clé VAPID publique P-256 est un point EC non compressé :
    // 65 octets et commence par 0x04.
    let decoded: Buffer;

    try {
      decoded = Buffer.from(cleanKey, "base64url");
    } catch {
      return NextResponse.json(
        {
          error: "VAPID_PUBLIC_KEY n'est pas une base64url valide.",
        },
        { status: 500 }
      );
    }

    if (
      decoded.length !== 65 ||
      decoded[0] !== 0x04
    ) {
      console.error(
        "Clé VAPID publique invalide :",
        {
          length: decoded.length,
          firstByte: decoded[0],
        }
      );

      return NextResponse.json(
        {
          error:
            "VAPID_PUBLIC_KEY n'est pas une clé ECDSA P-256 valide.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      publicKey: cleanKey,
    });
  } catch (error) {
    console.error(
      "Erreur /api/push/public-key :",
      error
    );

    return NextResponse.json(
      {
        error:
          "Impossible de récupérer la clé VAPID publique.",
      },
      { status: 500 }
    );
  }
}