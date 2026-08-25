"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Booking = {
  id: string;
  customerName: string;
  dateTime: string;
  status: string;
  service?: string | null;
  agreedPrice?: number | null;
  depositAmount: number;
  paymentStatus: string;
};

export default function RetrouverReservation() {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search() {
    setError("");

    if (!phone.trim()) {
      setError("Indique ton numéro de téléphone.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "/api/bookings/find",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            phone: phone.trim(),
          }),
        }
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        setError(
          data?.error ||
            "Aucune réservation trouvée avec ce numéro."
        );
        return;
      }

      const foundBookings: Booking[] =
        data?.bookings || [];

      if (foundBookings.length === 0) {
        setError(
          "Aucune réservation à venir n’a été trouvée avec ce numéro."
        );
        return;
      }

      /*
       * Une réservation trouvée :
       * on va directement sur la grande page
       * de la réservation.
       */
      if (foundBookings.length >= 1) {
        router.push(
          `/booking/${foundBookings[0].id}`
        );
        return;
      }

    } catch (error) {
      console.error(
        "Erreur recherche réservation :",
        error
      );

      setError(
        "Une erreur de connexion est survenue. Réessaie."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* ================= NAVIGATION ================= */}

      <header className="nav">

        <Link
          className="brand"
          href="/"
        >
          Braid <i>by joelle</i>
        </Link>

        <a
          href="/booking"
          style={{
            position: "relative",
            zIndex: 10,
            cursor: "pointer",
          }}
        >
          Réserver
        </a>

      </header>


      {/* ================= RECHERCHE ================= */}

      <section className="booking">

        <div
          className="container"
          style={{
            maxWidth: 700,
          }}
        >

          <div className="section-title">

            <p className="eyebrow">
              MA RÉSERVATION
            </p>

            <h2>
              Retrouve ton rendez-vous.
            </h2>

            <p className="muted">
              Entre le numéro de téléphone
              utilisé lors de ta réservation.
            </p>

          </div>


          <div className="card">

            <p className="label">
              NUMÉRO DE TÉLÉPHONE
            </p>

            <input
              className="input"
              type="tel"
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  search();
                }
              }}
              placeholder="06..."
              autoComplete="tel"
            />

            {error && (
              <p className="danger">
                {error}
              </p>
            )}

            <button
              type="button"
              className="btn primary"
              style={{
                width: "100%",
                marginTop: 16,
              }}
              disabled={
                loading ||
                !phone.trim()
              }
              onClick={search}
            >
              {loading
                ? "Recherche..."
                : "Retrouver ma réservation →"}
            </button>

          </div>


          {/* ================= INFORMATION ================= */}

          <div
            className="card"
            style={{
              marginTop: 18,
            }}
          >

            <p
              className="muted"
              style={{
                margin: 0,
                lineHeight: 1.6,
              }}
            >
              💡 <b>Bon à savoir :</b> après avoir
              retrouvé ta réservation, tu accéderas
              directement à ta page personnelle.
              La veille de ton rendez-vous, tu y
              retrouveras l’adresse et toutes les
              consignes pour ton arrivée.
            </p>

          </div>

        </div>

      </section>
    </>
  );
}