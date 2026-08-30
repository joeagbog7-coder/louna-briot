"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Booking = {
  id: string;
  customerName: string;
  customerPhone?: string | null;
  instagram?: string | null;
  dateTime: string;

  status: string;

  service?: string | null;
  agreedPrice?: number | null;
  notes?: string | null;

  customerConfirmedAt?: string | null;

  depositAmount: number;
  paymentStatus: string;
  paymentDeadline?: string | null;
  paymentVerificationDeadline?: string | null;
  paymentReportedAt?: string | null;
  paidAt?: string | null;
  confirmedAt?: string | null;
};

export default function BookingDetails() {
  const { id } = useParams<{ id: string }>();

  const [booking, setBooking] =
    useState<Booking | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [processing, setProcessing] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [updated, setUpdated] =
    useState(false);

  /*
   * ============================================================
   * FORMATAGE DES DATES
   * ============================================================
   *
   * Toutes les heures affichées au client utilisent
   * explicitement le fuseau Europe/Paris.
   */

  function formatParisDate(dateString: string) {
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

  function formatParisDateTime(dateString: string) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "Date invalide";
    }

    return date.toLocaleString("fr-FR", {
      timeZone: "Europe/Paris",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  function isAddressVisible(dateString: string) {
    const appointment = new Date(dateString);
    const now = new Date();

    if (Number.isNaN(appointment.getTime())) {
      return false;
    }

    const hoursUntil =
      (appointment.getTime() - now.getTime()) /
      (1000 * 60 * 60);

    return hoursUntil <= 24;
  }

  /*
   * ============================================================
   * CHARGER LA RÉSERVATION
   * ============================================================
   */

  const loadBooking = useCallback(
    async (showUpdate = false) => {
      try {
        const response = await fetch(
          `/api/bookings/${id}`,
          {
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Réservation introuvable."
          );
        }

        const data: Booking =
          await response.json();

        setBooking((previous) => {
          if (
            showUpdate &&
            previous &&
            JSON.stringify(previous) !==
              JSON.stringify(data)
          ) {
            setUpdated(true);

            setTimeout(() => {
              setUpdated(false);
            }, 1800);
          }

          return data;
        });

        setError("");
      } catch (err) {
        console.error(err);

        if (!booking) {
          setError(
            "Impossible de charger la réservation."
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  /*
   * ============================================================
   * ACTUALISATION AUTOMATIQUE
   * ============================================================
   */

  useEffect(() => {
    loadBooking();

    const interval = setInterval(() => {
      loadBooking(true);
    }, 5000);

    const handleVisibilityChange = () => {
      if (
        document.visibilityState ===
        "visible"
      ) {
        loadBooking(true);
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [loadBooking]);

  /*
   * ============================================================
   * ACTION
   * ============================================================
   */

  async function action(type: string) {
    setProcessing(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/bookings/${id}`,
        {
          method: "PATCH",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            action: type,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Une erreur est survenue."
        );
      }

      setBooking(data);

      if (
        type === "report_payment"
      ) {
        setMessage(
          "Ton virement a été signalé. Louna va maintenant vérifier le paiement."
        );
      }

      if (
        type === "customer_cancel"
      ) {
        setMessage(
          "Ta réservation a été annulée."
        );
      }
    } catch (err: any) {
      setError(
        err?.message ||
          "Impossible de modifier la réservation."
      );
    } finally {
      setProcessing(false);
    }
  }

  /*
   * ============================================================
   * CHARGEMENT
   * ============================================================
   */

  if (loading) {
    return (
      <main
        className="container"
        style={{ padding: 60 }}
      >
        Chargement...
      </main>
    );
  }

  if (!booking) {
    return (
      <main
        className="container"
        style={{ padding: 60 }}
      >
        <div className="card">
          <h2>
            Réservation introuvable
          </h2>

          <p className="muted">
            Cette réservation n'existe plus
            ou n'est plus disponible.
          </p>
        </div>
      </main>
    );
  }

  /*
   * ============================================================
   * DATE
   * ============================================================
   */

  const formattedDate =
    formatParisDate(
      booking.dateTime
    );

  const addressVisible =
    isAddressVisible(booking.dateTime);

  const appointmentDate =
    new Date(booking.dateTime);

  const hoursUntilAppointment =
    appointmentDate.getTime() > Date.now()
      ? (appointmentDate.getTime() - Date.now()) /
        (1000 * 60 * 60)
      : 0;

  const canCancel =
    hoursUntilAppointment >= 48 &&
    booking.status !== "CANCELLED";

  const deadline =
    booking.paymentDeadline
      ? new Date(
          booking.paymentDeadline
        )
      : null;

  const verificationDeadline =
    booking.paymentVerificationDeadline
      ? new Date(
          booking.paymentVerificationDeadline
        )
      : null;

  /*
   * ============================================================
   * NOTIFICATION MISE À JOUR
   * ============================================================
   */

  const updateNotification =
    updated ? (
      <div
        style={{
          position: "fixed",
          top: 20,
          left: "50%",
          transform:
            "translateX(-50%)",
          background: "#171411",
          color: "#fff",
          padding: "10px 18px",
          borderRadius: 999,
          fontSize: 13,
          fontWeight: 700,
          zIndex: 9999,
          boxShadow:
            "0 8px 30px rgba(0,0,0,.15)",
        }}
      >
        ✓ Informations mises à jour
      </div>
    ) : null;

  /*
   * ============================================================
   * ANNULÉ
   * ============================================================
   */

  if (
    booking.status === "CANCELLED"
  ) {
    return (
      <>
        {updateNotification}

        <main className="booking">
          <div
            className="container"
            style={{ maxWidth: 700 }}
          >
            <div className="card">
              <p className="eyebrow">
                RÉSERVATION
              </p>

              <h2
                style={{
                  fontFamily:
                    "Georgia,serif",
                  fontWeight: 500,
                }}
              >
                Réservation annulée.
              </h2>

              <p className="muted">
                Cette réservation n'est
                plus active.
              </p>

              <div className="card">
                <p>
                  ⚠️ L'acompte de{" "}
                  <b>15 €</b> est
                  non remboursable
                  en cas d'annulation.
                </p>
              </div>
            </div>
          </div>
        </main>
      </>
    );
  }

  /*
   * ============================================================
   * RENDEZ-VOUS CONFIRMÉ
   * ============================================================
   */

  if (
    booking.status === "CONFIRMED"
  ) {
    return (
      <>
        {updateNotification}

        <main className="booking">
          <div
            className="container"
            style={{ maxWidth: 700 }}
          >
            <div className="card">
              <p className="eyebrow">
                RENDEZ-VOUS CONFIRMÉ
              </p>

              <h2
                style={{
                  fontFamily:
                    "Georgia,serif",
                  fontWeight: 500,
                }}
              >
                C'est confirmé 🎉
              </h2>

              <p className="muted">
                Ton rendez-vous est
                confirmé.
              </p>

              <div className="card">
                <p>
                  <b>Date et heure :</b>
                </p>

                <p>
                  {formattedDate}
                </p>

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
              </div>

              <div className="card">
                <p>
                  ✓ Acompte de{" "}
                  {booking.depositAmount} €
                  reçu et validé.
                </p>

                <p className="muted">
                  Merci et à bientôt chez
                  Louna.
                </p>
              </div>

              <div className="card">
                {addressVisible ? (
                  <>
                    <p>
                      ✨ <b>
                        Merci pour votre réservation chez Louna !
                      </b>
                    </p>

                    <p>
                      📍 <b>Adresse :</b> 129 rue de Châtillon,
                      35000 Rennes
                    </p>

                    <p>
                      🕡 <b>Rendez-vous :</b>{" "}
                      {formattedDate}
                    </p>

                    <p>
                      ⏰ Merci d’arriver{" "}
                      <b>5 minutes en avance</b>.
                      À votre arrivée, sonnez à{" "}
                      <b>Merienne</b> sur l’interphone.
                    </p>

                    <p>
                      ➡️ Je suis au{" "}
                      <b>1er étage, porte de gauche</b>.
                      Une fois devant la porte, sonnez à nouveau,
                      et je viendrai vous ouvrir.
                    </p>

                    <p>
                      💇🏾 <b>
                        Cheveux propres, secs, démêlés et mèches déjà étirées.
                      </b>
                    </p>

                    <p>
                      💰 <b>Tarif :</b>{" "}
                      {booking.agreedPrice !== null &&
                      booking.agreedPrice !== undefined
                        ? `${booking.agreedPrice} €`
                        : "à confirmer"}{" "}
                      (espèces uniquement, merci de prévoir l’appoint).
                    </p>

                    <p>
                      🤫 Merci de rester discret(e) en entrant et en sortant
                      et <b>pas de retard svp</b>.
                    </p>

                    <p>
                      Merci et à bientôt 🤎
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      <b>
                        📍 Adresse et consignes du rendez-vous
                      </b>
                    </p>

                    <p className="muted">
                      🔒 L’adresse et les consignes d’arrivée seront
                      disponibles ici{" "}
                      <b>la veille de votre rendez-vous</b>.
                    </p>

                    <p className="muted">
                      Vous n’avez pas besoin de conserver un nouveau lien :
                      revenez simplement sur cette page la veille de votre
                      rendez-vous pour retrouver toutes les informations.
                    </p>
                  </>
                )}
              </div>

              <div className="card">
                {canCancel ? (
                  <>
                    <p>
                      <b>❌ Besoin d’annuler ?</b>
                    </p>

                    <p className="muted">
                      Vous pouvez annuler votre
                      rendez-vous jusqu’à 48 h
                      avant. L’acompte de 15 € reste
                      non remboursable.
                    </p>

                    <button
                      className="btn"
                      disabled={processing}
                      onClick={() =>
                        action("customer_cancel")
                      }
                    >
                      {processing
                        ? "Annulation..."
                        : "Annuler ma réservation"}
                    </button>
                  </>
                ) : (
                  <p className="muted">
                    🔒 L’annulation en ligne n’est
                    plus disponible à moins de 48 h
                    du rendez-vous. Contactez Louna
                    pour toute demande.
                  </p>
                )}
              </div>
            </div>
          </div>
        </main>
      </>
    );
  }

  /*
   * ============================================================
   * VIREMENT SIGNALÉ
   * ============================================================
   */

  if (
    booking.paymentReportedAt &&
    booking.paymentStatus === "PENDING"
  ) {
    return (
      <>
        {updateNotification}

        <main className="booking">
          <div
            className="container"
            style={{ maxWidth: 700 }}
          >
            <div className="card">
              <p className="eyebrow">
                ACOMPTE SIGNALÉ
              </p>

              <h2
                style={{
                  fontFamily:
                    "Georgia,serif",
                  fontWeight: 500,
                }}
              >
                Paiement en cours
                de vérification.
              </h2>

              <p className="muted">
                Nous avons bien reçu ta
                déclaration de virement
                de{" "}
                <b>
                  {booking.depositAmount} €
                </b>
                .
              </p>

              <div className="card">
                <p>
                  <b>
                    Ton rendez-vous :
                  </b>
                </p>

                <p>
                  {formattedDate}
                </p>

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
              </div>

              <div className="card">
                <p>
                  ⏳ <b>Prochaine étape</b>
                </p>

                <p className="muted">
                  Louna va vérifier
                  la réception du
                  virement sur son compte
                  bancaire.
                </p>

                <p>
                  Dès qu'elle valide le
                  paiement, ton rendez-vous
                  sera automatiquement
                  confirmé.
                </p>
              </div>

              {verificationDeadline && (
                <p className="muted">
                  Vérification avant le :{" "}
                  <b>
                    {formatParisDateTime(
                      verificationDeadline.toISOString()
                    )}
                  </b>
                </p>
              )}

              {message && (
                <div className="card">
                  ✓ {message}
                </div>
              )}

              {error && (
                <p
                  style={{
                    color: "red",
                  }}
                >
                  {error}
                </p>
              )}
            </div>
          </div>
        </main>
      </>
    );
  }

  /*
   * ============================================================
   * ACOMPTE À PAYER
   * ============================================================
   */

  if (
    booking.paymentStatus ===
      "PENDING" &&
    !booking.paymentReportedAt
  ) {
    return (
      <>
        {updateNotification}

        <main className="booking">
          <div
            className="container"
            style={{ maxWidth: 700 }}
          >
            <div className="card">
              <p className="eyebrow">
                ACOMPTE
              </p>

              <h2
                style={{
                  fontFamily:
                    "Georgia,serif",
                  fontWeight: 500,
                }}
              >
                Ton rendez-vous est
                presque confirmé.
              </h2>

              <p className="muted">
                Vérifie ton récapitulatif
                puis effectue ton acompte
                de 15 €.
              </p>

              {/* ==================================================
                  RÉCAPITULATIF
              ================================================== */}

              <div className="card">
                <p>
                  <b>Rendez-vous :</b>
                </p>

                <p>
                  {formattedDate}
                </p>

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
                      <b>Prix total :</b>{" "}
                      {booking.agreedPrice} €
                    </p>
                  )}

                <p>
                  <b>Acompte :</b>{" "}
                  {booking.depositAmount} €
                </p>

                {booking.agreedPrice !==
                  null &&
                  booking.agreedPrice !==
                    undefined && (
                    <p>
                      <b>
                        Reste à payer sur
                        place :
                      </b>{" "}
                      {Math.max(
                        0,
                        booking.agreedPrice -
                          booking.depositAmount
                      )} €
                    </p>
                  )}
              </div>

              {/* ==================================================
                  VIREMENT
              ================================================== */}

              <div className="card">
                <h3>
                  💳 Acompte de{" "}
                  {booking.depositAmount} €
                </h3>

                <p className="muted">
                  Effectue un virement
                  bancaire de{" "}
                  <b>
                    {booking.depositAmount} €
                  </b>{" "}
                  pour bloquer définitivement
                  ton rendez-vous.
                </p>

                <hr />

                <p>
                  <b>
                    Coordonnées bancaires
                  </b>
                </p>

                <p>
                  Bénéficiaire:{" "}
                  <b>
                    LOUNA
                  </b>
                </p>

                <p>
                  IBAN :
                  <br />

                  <b>
                    FR76XXXXXXXXXXXXXXXx
                  </b>
                </p>

                <p>
                  Motif :
                  <br />

                  <b>
                    Nail art -{" "}
                    {booking.customerName}
                  </b>
                </p>

                <p
                  className="muted"
                  style={{
                    marginTop: 14,
                  }}
                >
                  ⚠️ L'acompte de{" "}
                  <b>15 €</b> est
                  non remboursable en cas
                  d'annulation.
                </p>
              </div>

              {/* ==================================================
                  DÉLAI DE PAIEMENT
              ================================================== */}

              {deadline && (
                <div className="card">
                  <p>
                    ⏱️ Tu as jusqu'au :
                  </p>

                  <p>
                    <b>
                      {formatParisDateTime(
                        deadline.toISOString()
                      )}
                    </b>
                  </p>

                  <p className="muted">
                    Après ce délai, la
                    réservation peut être
                    automatiquement annulée.
                  </p>
                </div>
              )}

              {/* ==================================================
                  SIGNALER LE VIREMENT
              ================================================== */}

              <button
                className="btn primary"
                disabled={processing}
                onClick={() =>
                  action(
                    "report_payment"
                  )
                }
              >
                {processing
                  ? "Enregistrement..."
                  : "✓ J'ai effectué le virement"}
              </button>

              {/* ==================================================
                  ANNULER
              ================================================== */}

              <button
                className="btn"
                disabled={processing}
                onClick={() =>
                  action(
                    "customer_cancel"
                  )
                }
                style={{
                  marginTop: 10,
                }}
              >
                Je ne souhaite plus
                poursuivre
              </button>

              {error && (
                <p
                  style={{
                    color: "red",
                  }}
                >
                  {error}
                </p>
              )}
            </div>
          </div>
        </main>
      </>
    );
  }

  /*
   * ============================================================
   * FALLBACK
   * ============================================================
   */

  return (
    <>
      {updateNotification}

      <main className="booking">
        <div
          className="container"
          style={{ maxWidth: 700 }}
        >
          <div className="card">
            <p className="eyebrow">
              RÉSERVATION
            </p>

            <h2
              style={{
                fontFamily:
                  "Georgia,serif",
                fontWeight: 500,
              }}
            >
              Réservation enregistrée.
            </h2>

            <div className="card">
              <p>
                <b>Date :</b>{" "}
                {formattedDate}
              </p>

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
            </div>

            <div className="card">
              <p>
                <b>📍 Adresse du rendez-vous</b>
              </p>

              <p className="muted">
                🔒 L’adresse sera disponible ici
                la veille de votre rendez-vous.
              </p>
            </div>

            <p className="muted">
              Actualisation de ta
              réservation en cours...
            </p>

            {error && (
              <p
                style={{
                  color: "red",
                }}
              >
                {error}
              </p>
            )}
          </div>
        </div>
      </main>
    </>
  );
}