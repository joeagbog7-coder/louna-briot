"use client";

import { useState } from "react";
import Link from "next/link";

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

function formatDate(dateString: string) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Date invalide";
  }

  return date.toLocaleString("fr-FR", {
    timeZone: "Europe/Paris",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function RetrouverReservation() {
  const [phone, setPhone] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search() {
    setError("");
    setBookings([]);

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

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          data?.error ||
            "Aucune réservation trouvée avec ce numéro."
        );
        return;
      }

      setBookings(data?.bookings || []);

      if (!data?.bookings?.length) {
        setError(
          "Aucune réservation à venir n’a été trouvée avec ce numéro."
        );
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
      <header className="nav">
        <a
          className="brand"
          href="/"
        >
          Braid <i>by joelle</i>
        </a>

        <Link href="/booking">
          Réserver
        </Link>
      </header>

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

          {bookings.length > 0 && (
            <div
              style={{
                marginTop: 18,
              }}
            >
              <p className="label">
                TES RENDEZ-VOUS À VENIR
              </p>

              {bookings.map((booking) => (
                <div
                  className="card"
                  key={booking.id}
                  style={{
                    marginTop: 12,
                  }}
                >
                  <h3
                    style={{
                      marginBottom: 8,
                    }}
                  >
                    {formatDate(
                      booking.dateTime
                    )}
                  </h3>

                  {booking.service && (
                    <p>
                      <b>Prestation :</b>{" "}
                      {booking.service}
                    </p>
                  )}

                  {booking.agreedPrice !==
                    null &&
                    booking.agreedPrice !==
                      undefined && (
                      <p>
                        <b>Prix :</b>{" "}
                        {booking.agreedPrice} €
                      </p>
                    )}

                  <p>
                    <b>Acompte :</b>{" "}
                    {booking.depositAmount} €
                  </p>

                  <div
                    style={{
                      marginTop: 16,
                      padding: "14px 16px",
                      borderRadius: 12,
                      border:
                        "1px solid rgba(255, 255, 255, 0.12)",
                    }}
                  >
                    <p
                      style={{
                        margin: 0,
                        lineHeight: 1.6,
                      }}
                    >
                      📍 <b>Adresse du rendez-vous</b>
                    </p>

                    <p
                      className="muted"
                      style={{
                        marginBottom: 0,
                      }}
                    >
                      🔒 L’adresse sera disponible
                      sur ta réservation la veille
                      du rendez-vous.
                    </p>
                  </div>

                  <Link
                    href={`/booking/${booking.id}`}
                    className="btn primary"
                    style={{
                      display: "inline-block",
                      marginTop: 16,
                      textDecoration: "none",
                    }}
                  >
                    Voir ma réservation →
                  </Link>
                </div>
              ))}
            </div>
          )}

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
              💡 <b>Bon à savoir :</b> garde cette
              page en favori. La veille de ton
              rendez-vous, tu pourras revenir ici
              et retrouver facilement toutes les
              informations de ton rendez-vous.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}