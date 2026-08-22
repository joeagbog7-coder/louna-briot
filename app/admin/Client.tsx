"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Booking = {
  id: string;
  customerName: string;
  customerPhone?: string | null;
  instagram?: string | null;
  dateTime: string;
  status: string;
  service?: string | null;
  agreedPrice?: number | null;
  durationMinutes?: number | null;
  notes?: string | null;

  depositAmount?: number | null;
  paymentStatus?: string | null;
  paymentDeadline?: string | null;
  paymentReportedAt?: string | null;
  paymentVerificationDeadline?: string | null;
  paidAt?: string | null;
  confirmedAt?: string | null;
};

type AvailabilitySlot = {
  time: string;
  available: boolean;
};

type AvailabilityDay = {
  date: string;
  label: string;
  slots: AvailabilitySlot[];
};

export default function Client({
  initial,
}: {
  initial: Booking[];
}) {
  const [bookings, setBookings] = useState(initial);
  const [loading, setLoading] = useState<string | null>(null);

  const [notificationsEnabled, setNotificationsEnabled] =
    useState(false);

  const [availability, setAvailability] = useState<
    AvailabilityDay[]
  >([]);

  const lastKnownPaymentIds = useRef<string[]>(
    initial
      .filter(
        (b) =>
          b.paymentReportedAt &&
          b.paymentStatus !== "PAID" &&
          b.status !== "CANCELLED" &&
          b.status !== "EXPIRED"
      )
      .map((b) => b.id)
  );

  const [details, setDetails] = useState<
    Record<
      string,
      {
        service: string;
        price: string;
        notes: string;
      }
    >
  >({});

  /*
   * ============================================================
   * ACTUALISATION AUTOMATIQUE DES RÉSERVATIONS
   * ============================================================
   */

  useEffect(() => {
    const refreshBookings = async () => {
      try {
        const response = await fetch("/api/admin/bookings", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (!Array.isArray(data)) return;

        const pendingPayments = data.filter(
          (b: Booking) =>
            b.paymentReportedAt &&
            b.paymentStatus !== "PAID" &&
            b.status !== "CANCELLED" &&
            b.status !== "EXPIRED"
        );

        const currentIds = pendingPayments.map(
          (b: Booking) => b.id
        );

        const newPayment = pendingPayments.find(
          (b: Booking) =>
            !lastKnownPaymentIds.current.includes(b.id)
        );

        if (newPayment) {
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(
              "🔔 Nouvel acompte à vérifier",
              {
                body: `${newPayment.customerName} — ${
                  newPayment.service || "Prestation"
                } — ${newPayment.depositAmount ?? 15} €`,
                tag: `payment-${newPayment.id}`,
              }
            );
          }

          document.title =
            "🔔 Nouvel acompte — Braid by Joelle";

          window.setTimeout(() => {
            document.title =
              "Braid by Joelle — Admin";
          }, 6000);
        }

        lastKnownPaymentIds.current = currentIds;

        setBookings(data);
      } catch {
        // Erreur ignorée pendant l'actualisation automatique.
      }
    };

    refreshBookings();

    const interval = setInterval(
      refreshBookings,
      5000
    );

    return () => clearInterval(interval);
  }, []);

  /*
   * ============================================================
   * DISPONIBILITÉS
   *
   * On utilise exactement /api/slots utilisé par le site cliente.
   * Ainsi les règles de créneaux restent centralisées.
   * ============================================================
   */

  const loadAvailability =
    useCallback(async () => {
      try {
        const firstBookingDate =
          new Date(2026, 8, 7);

        firstBookingDate.setHours(
          0,
          0,
          0,
          0
        );

        const daysToCheck: string[] = [];

        /*
         * Même fenêtre que la page de réservation :
         * 14 jours à partir du 7 septembre 2026.
         */

        for (let i = 0; i < 14; i++) {
          const d = new Date(
            firstBookingDate
          );

          d.setDate(
            firstBookingDate.getDate() + i
          );

          const year =
            d.getFullYear();

          const month = String(
            d.getMonth() + 1
          ).padStart(2, "0");

          const day = String(
            d.getDate()
          ).padStart(2, "0");

          daysToCheck.push(
            `${year}-${month}-${day}`
          );
        }

        const results =
          await Promise.all(
            daysToCheck.map(
              async (date) => {
                try {
                  const response =
                    await fetch(
                      `/api/slots?date=${encodeURIComponent(
                        date
                      )}&t=${Date.now()}`,
                      {
                        cache:
                          "no-store",
                      }
                    );

                  if (!response.ok) {
                    return null;
                  }

                  const slots: AvailabilitySlot[] =
                    await response.json();

                  /*
                   * Une date n'apparaît que si elle
                   * possède AU MOINS un créneau libre.
                   */

                  const hasAvailableSlot =
                    slots.some(
                      (slot) =>
                        slot.available
                    );

                  if (
                    !hasAvailableSlot
                  ) {
                    return null;
                  }

                  const dateObject =
                    new Date(
                      `${date}T00:00:00`
                    );

                  const label =
                    dateObject.toLocaleDateString(
                      "fr-FR",
                      {
                        timeZone:
                          "Europe/Paris",
                        weekday:
                          "long",
                        day: "numeric",
                        month:
                          "long",
                        year:
                          "numeric",
                      }
                    );

                  return {
                    date,
                    label:
                      label.charAt(
                        0
                      ).toUpperCase() +
                      label.slice(1),
                    slots,
                  };
                } catch {
                  return null;
                }
              }
            )
          );

        setAvailability(
          results.filter(
            (
              item
            ): item is AvailabilityDay =>
              item !== null
          )
        );
      } catch (error) {
        console.error(
          "Erreur chargement disponibilités :",
          error
        );
      }
    }, []);

  /*
   * Actualisation des disponibilités.
   *
   * Toutes les 5 secondes comme les réservations,
   * afin que Joelle voie rapidement un créneau
   * passer de disponible à réservé.
   */

  useEffect(() => {
    loadAvailability();

    const interval =
      setInterval(
        loadAvailability,
        5000
      );

    return () =>
      clearInterval(interval);
  }, [loadAvailability]);

  /*
   * Actualisation lorsque Joelle revient
   * sur l'onglet.
   */

  useEffect(() => {
    const handleVisibilityChange =
      () => {
        if (
          document.visibilityState ===
          "visible"
        ) {
          loadAvailability();
        }
      };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [loadAvailability]);

  /*
   * ============================================================
   * NOTIFICATIONS NAVIGATEUR
   * ============================================================
   */

  useEffect(() => {
    const checkNotifications =
      async () => {
        if (
          typeof window ===
            "undefined" ||
          !("Notification" in window) ||
          !("serviceWorker" in
            navigator)
        ) {
          return;
        }

        if (
          Notification.permission !==
          "granted"
        ) {
          setNotificationsEnabled(
            false
          );
          return;
        }

        try {
          const registration =
            await navigator.serviceWorker.getRegistration(
              "/sw.js"
            );

          if (!registration) {
            setNotificationsEnabled(
              false
            );
            return;
          }

          const subscription =
            await registration.pushManager.getSubscription();

          setNotificationsEnabled(
            !!subscription
          );
        } catch (error) {
          console.error(
            "Erreur vérification notifications :",
            error
          );

          setNotificationsEnabled(
            false
          );
        }
      };

    checkNotifications();
  }, []);

  function urlBase64ToUint8Array(
    base64String: string
  ) {
    const padding =
      "=".repeat(
        (4 -
          (base64String.length %
            4)) %
          4
      );

    const base64 =
      (
        base64String +
        padding
      )
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData =
      window.atob(base64);

    return Uint8Array.from(
      [...rawData].map((char) =>
        char.charCodeAt(0)
      )
    );
  }

  async function enableNotifications() {
    if (
      typeof window ===
      "undefined"
    ) {
      return;
    }

    if (!("Notification" in window)) {
      alert(
        "Ton navigateur ne prend pas en charge les notifications."
      );

      return;
    }

    if (
      !("serviceWorker" in
        navigator) ||
      !("PushManager" in window)
    ) {
      alert(
        "Ton navigateur ne prend pas en charge les notifications Push."
      );

      return;
    }

    try {
      const permission =
        await Notification.requestPermission();

      if (
        permission !==
        "granted"
      ) {
        setNotificationsEnabled(
          false
        );

        alert(
          "Les notifications ont été refusées. Autorise-les dans les réglages du navigateur."
        );

        return;
      }

      const registration =
        await navigator.serviceWorker.register(
          "/sw.js"
        );

      await navigator.serviceWorker.ready;

      const publicKeyResponse =
        await fetch(
          "/api/push/public",
          {
            cache:
              "no-store",
          }
        );

      if (
        !publicKeyResponse.ok
      ) {
        throw new Error(
          "Impossible de récupérer la clé Push."
        );
      }

      const publicKeyData =
        await publicKeyResponse.json();

      const publicKey =
        publicKeyData.publicKey;

      if (!publicKey) {
        throw new Error(
          "Clé publique VAPID introuvable."
        );
      }

      let subscription =
        await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription =
          await registration.pushManager.subscribe(
            {
              userVisibleOnly:
                true,

              applicationServerKey:
                urlBase64ToUint8Array(
                  publicKey
                ),
            }
          );
      }

      const subscriptionJson =
        subscription.toJSON();

      if (
        !subscriptionJson.endpoint ||
        !subscriptionJson.keys?.p256dh ||
        !subscriptionJson.keys?.auth
      ) {
        throw new Error(
          "La souscription Push est incomplète."
        );
      }

      const saveResponse =
        await fetch(
          "/api/push/subscribe",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              endpoint:
                subscriptionJson.endpoint,

              p256dh:
                subscriptionJson
                  .keys.p256dh,

              auth:
                subscriptionJson
                  .keys.auth,
            }),
          }
        );

      if (!saveResponse.ok) {
        const errorData =
          await saveResponse
            .json()
            .catch(
              () => null
            );

        throw new Error(
          errorData?.error ||
            "Impossible d'enregistrer les notifications."
        );
      }

      setNotificationsEnabled(
        true
      );

      await registration.showNotification(
        "🔔 Notifications activées",
        {
          body: "Tu seras prévenue même lorsque le site n'est pas ouvert.",
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag: "notifications-enabled",
        }
      );
    } catch (error) {
      console.error(
        "Erreur activation notifications :",
        error
      );

      setNotificationsEnabled(
        false
      );

      alert(
        "Impossible d'activer les notifications Push. Vérifie les réglages du navigateur."
      );
    }
  }

  /*
   * ============================================================
   * DÉTAILS
   * ============================================================
   */

  function getDetails(
    b: Booking
  ) {
    return (
      details[b.id] || {
        service:
          b.service || "",

        price:
          b.agreedPrice !==
            null &&
          b.agreedPrice !==
            undefined
            ? String(
                b.agreedPrice
              )
            : "",

        notes:
          b.notes || "",
      }
    );
  }

  function updateDetails(
    id: string,
    field:
      | "service"
      | "price"
      | "notes",
    value: string
  ) {
    const booking =
      bookings.find(
        (b) => b.id === id
      );

    if (!booking) return;

    setDetails(
      (prev) => ({
        ...prev,

        [id]: {
          ...getDetails(
            booking
          ),

          [field]:
            value,
        },
      })
    );
  }

  /*
   * ============================================================
   * ENREGISTRER PRESTATION + PRIX
   * ============================================================
   */

  async function saveDetails(
    b: Booking
  ) {
    const d =
      getDetails(b);

    if (!d.service.trim()) {
      alert(
        "Renseigne la prestation."
      );

      return;
    }

    if (
      !d.price ||
      Number(d.price) < 0
    ) {
      alert(
        "Renseigne un prix valide."
      );

      return;
    }

    setLoading(b.id);

    try {
      const response =
        await fetch(
          `/api/bookings/${b.id}`,
          {
            method:
              "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              action:
                "set_details",

              service:
                d.service,

              agreedPrice:
                Number(
                  d.price
                ),

              notes:
                d.notes,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        alert(
          data.error ||
            "Impossible d'enregistrer."
        );

        return;
      }

      setBookings(
        (current) =>
          current.map(
            (item) =>
              item.id ===
              b.id
                ? data
                : item
          )
      );

      alert(
        "Prestation et prix enregistrés."
      );
    } catch {
      alert(
        "Erreur de connexion."
      );
    } finally {
      setLoading(null);
    }
  }

  /*
   * ============================================================
   * CONFIRMER LE PAIEMENT
   * ============================================================
   */

  async function confirmPayment(
    b: Booking
  ) {
    if (
      !confirm(
        "Tu as bien vérifié ton compte bancaire et reçu l'acompte de 15 € ?"
      )
    ) {
      return;
    }

    setLoading(b.id);

    try {
      const response =
        await fetch(
          `/api/bookings/${b.id}`,
          {
            method:
              "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              action:
                "confirm_payment",
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        alert(
          data.error ||
            "Impossible de confirmer le paiement."
        );

        return;
      }

      setBookings(
        (current) =>
          current.map(
            (item) =>
              item.id ===
              b.id
                ? data
                : item
          )
      );

      /*
       * Actualiser immédiatement
       * les disponibilités.
       */

      await loadAvailability();
    } catch {
      alert(
        "Erreur de connexion."
      );
    } finally {
      setLoading(null);
    }
  }

  /*
   * ============================================================
   * ANNULER
   * ============================================================
   */

  async function cancelBooking(
    b: Booking
  ) {
    if (
      !confirm(
        "Annuler cette réservation ?"
      )
    ) {
      return;
    }

    setLoading(b.id);

    try {
      const response =
        await fetch(
          `/api/bookings/${b.id}`,
          {
            method:
              "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              action:
                "admin_cancel",
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        alert(
          data.error ||
            "Impossible d'annuler."
        );

        return;
      }

      setBookings(
        (current) =>
          current.map(
            (item) =>
              item.id ===
              b.id
                ? data
                : item
          )
      );

      /*
       * Le créneau redevient
       * disponible.
       */

      await loadAvailability();
    } catch {
      alert(
        "Erreur de connexion."
      );
    } finally {
      setLoading(null);
    }
  }

  /*
   * ============================================================
   * SUPPRIMER DÉFINITIVEMENT
   * ============================================================
   */

  async function deleteBooking(
    b: Booking
  ) {
    const confirmed =
      confirm(
        `Supprimer définitivement la réservation de ${b.customerName} ?\n\nCette action est irréversible.`
      );

    if (!confirmed) {
      return;
    }

    setLoading(b.id);

    try {
      const response =
        await fetch(
          `/api/bookings/${b.id}`,
          {
            method:
              "DELETE",
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        alert(
          data.error ||
            "Impossible de supprimer la réservation."
        );

        return;
      }

      setBookings(
        (current) =>
          current.filter(
            (item) =>
              item.id !==
              b.id
          )
      );

      setDetails(
        (current) => {
          const copy = {
            ...current,
          };

          delete copy[b.id];

          return copy;
        }
      );

      /*
       * Le créneau supprimé
       * redevient disponible.
       */

      await loadAvailability();
    } catch {
      alert(
        "Erreur de connexion."
      );
    } finally {
      setLoading(null);
    }
  }

  /*
   * ============================================================
   * FORMATAGE DATE
   * ============================================================
   */

  function formatDate(
    date: string
  ) {
    return new Date(
      date
    ).toLocaleString(
      "fr-FR",
      {
        timeZone:
          "Europe/Paris",

        weekday:
          "long",

        day:
          "numeric",

        month:
          "long",

        year:
          "numeric",

        hour:
          "2-digit",

        minute:
          "2-digit",
      }
    );
  }

  /*
   * ============================================================
   * STATUTS
   * ============================================================
   */

  function statusLabel(
    status: string
  ) {
    switch (status) {
      case "PENDING_DM":
        return "💬 Discussion à faire";

      case "PENDING_CONFIRMATION":
        return "⏳ En attente de confirmation";

      case "CONFIRMED":
        return "✅ Confirmé";

      case "CANCELLED":
        return "❌ Annulé";

      case "EXPIRED":
        return "⌛ Expiré";

      default:
        return status;
    }
  }

  /*
   * ============================================================
   * STATUT PAIEMENT
   * ============================================================
   */

  function paymentLabel(
    b: Booking
  ) {
    if (
      b.paymentStatus ===
      "PAID"
    ) {
      return "💰 Acompte reçu";
    }

    if (
      b.paymentReportedAt
    ) {
      return "⏳ Virement signalé";
    }

    if (
      b.paymentStatus ===
        "PENDING" &&
      b.paymentDeadline &&
      new Date(
        b.paymentDeadline
      ) < new Date()
    ) {
      return "⌛ Délai de paiement dépassé";
    }

    if (
      b.paymentStatus ===
      "PENDING"
    ) {
      return "💳 Acompte en attente";
    }

    if (
      b.paymentStatus ===
      "EXPIRED"
    ) {
      return "⌛ Paiement expiré";
    }

    return "Aucun acompte demandé";
  }

  /*
   * ============================================================
   * NOTIFICATIONS
   * ============================================================
   */

  const paymentToVerify =
    bookings.filter(
      (b) =>
        b.paymentReportedAt &&
        b.paymentStatus !==
          "PAID" &&
        b.status !==
          "CANCELLED" &&
        b.status !==
          "EXPIRED"
    );

  const newBookings =
    bookings.filter(
      (b) =>
        b.status ===
        "PENDING_DM"
    );

  const paymentsWaiting =
    bookings.filter(
      (b) =>
        b.paymentStatus ===
          "PENDING" &&
        !b.paymentReportedAt &&
        b.status !==
          "CANCELLED" &&
        b.status !==
          "EXPIRED"
    );

  const attentionCount =
    paymentToVerify.length +
    newBookings.length;

  /*
   * ============================================================
   * TRI
   * ============================================================
   */

  const sortedBookings =
    [...bookings].sort(
      (a, b) => {
        const priority = (
          booking: Booking
        ) => {
          if (
            booking.paymentReportedAt &&
            booking.paymentStatus !==
              "PAID" &&
            booking.status !==
              "CANCELLED" &&
            booking.status !==
              "EXPIRED"
          ) {
            return 1;
          }

          if (
            booking.status ===
            "PENDING_DM"
          ) {
            return 2;
          }

          if (
            booking.paymentStatus ===
            "PENDING"
          ) {
            return 3;
          }

          if (
            booking.status ===
            "CONFIRMED"
          ) {
            return 5;
          }

          return 4;
        };

        return (
          priority(a) -
          priority(b)
        );
      }
    );

  return (
    <main className="booking">
      <div className="container">

        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="row">
          <h2>
            Mes rendez-vous
          </h2>

          <div
            style={{
              display:
                "flex",

              gap: 10,

              alignItems:
                "center",

              flexWrap:
                "wrap",
            }}
          >
            <button
              type="button"
              className="btn secondary"
              onClick={
                enableNotifications
              }
            >
              {notificationsEnabled
                ? "🔔 Notifications activées"
                : "🔔 Activer les notifications"}
            </button>

            <a
              className="btn secondary"
              href="/api/admin/logout"
            >
              Déconnexion
            </a>
          </div>
        </div>

        {/* ================================================= */}
        {/* NOTIFICATIONS */}
        {/* ================================================= */}

        {attentionCount > 0 && (
          <div
            className="card"
            style={{
              marginBottom:
                24,

              border:
                "1px solid rgba(200, 120, 120, 0.25)",
            }}
          >
            <h3>
              🔔 Actions à effectuer
            </h3>

            <p className="muted">
              {attentionCount ===
              1
                ? "1 réservation nécessite ton attention."
                : `${attentionCount} réservations nécessitent ton attention.`}
            </p>

            {paymentToVerify.length >
              0 && (
              <div
                style={{
                  marginTop:
                    16,

                  padding:
                    14,

                  borderRadius:
                    12,

                  background:
                    "rgba(220, 150, 120, 0.08)",
                }}
              >
                <b>
                  💳 Virement
                  {paymentToVerify.length >
                  1
                    ? "s"
                    : ""}{" "}
                  à vérifier
                </b>

                {paymentToVerify.map(
                  (b) => (
                    <p
                      key={b.id}
                      style={{
                        marginBottom:
                          6,
                      }}
                    >
                      <b>
                        {
                          b.customerName
                        }
                      </b>
                      {" — "}
                      {
                        b.depositAmount ??
                        15
                      } €
                      {" — "}
                      {formatDate(
                        b.dateTime
                      )}
                    </p>
                  )
                )}
              </div>
            )}

            {newBookings.length >
              0 && (
              <div
                style={{
                  marginTop:
                    16,

                  padding:
                    14,

                  borderRadius:
                    12,

                  background:
                    "rgba(220, 170, 120, 0.08)",
                }}
              >
                <b>
                  🆕 Nouvelle
                  {newBookings.length >
                  1
                    ? "s réservation"
                    : " réservation"}
                </b>

                {newBookings.map(
                  (b) => (
                    <p
                      key={b.id}
                      style={{
                        marginBottom:
                          6,
                      }}
                    >
                      <b>
                        {
                          b.customerName
                        }
                      </b>
                      {" — "}
                      {formatDate(
                        b.dateTime
                      )}
                    </p>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {attentionCount ===
          0 && (
          <div
            className="card"
            style={{
              marginBottom:
                24,
            }}
          >
            <b>
              ✓ Rien à faire pour le moment
            </b>

            {paymentsWaiting.length >
            0 ? (
              <p className="muted">
                {paymentsWaiting.length ===
                1
                  ? "1 cliente doit encore effectuer son acompte."
                  : `${paymentsWaiting.length} clientes doivent encore effectuer leur acompte.`}
              </p>
            ) : (
              <p className="muted">
                Toutes les réservations sont à jour.
              </p>
            )}
          </div>
        )}

        {/* ================================================= */}
        {/* DISPONIBILITÉS */}
        {/* ================================================= */}

        <div
          className="card"
          style={{
            marginBottom:
              24,
          }}
        >
          <div
            className="row"
            style={{
              marginBottom:
                18,
            }}
          >
            <div>
              <p
                className="eyebrow"
                style={{
                  marginBottom:
                    6,
                }}
              >
                DISPONIBILITÉS
              </p>

              <h3
                style={{
                  margin:
                    0,
                }}
              >
                Créneaux disponibles
              </h3>

              <p
                className="muted"
                style={{
                  marginTop:
                    6,
                }}
              >
                Les dates affichées ont
                encore au moins un
                créneau disponible.
              </p>
            </div>

            <button
              type="button"
              className="btn secondary"
              onClick={
                loadAvailability
              }
            >
              ↻ Actualiser
            </button>
          </div>

          {availability.length ===
          0 ? (
            <div
              style={{
                padding:
                  18,

                borderRadius:
                  12,

                background:
                  "rgba(220, 120, 120, 0.06)",

                textAlign:
                  "center",
              }}
            >
              <p
                style={{
                  margin:
                    0,
                }}
              >
                Aucun créneau disponible
                sur les prochaines dates.
              </p>
            </div>
          ) : (
            <div
              style={{
                display:
                  "flex",

                flexDirection:
                  "column",

                gap: 14,
              }}
            >
              {availability.map(
                (day) => (
                  <div
                    key={
                      day.date
                    }
                    style={{
                      padding:
                        16,

                      borderRadius:
                        12,

                      border:
                        "1px solid rgba(0, 0, 0, 0.08)",

                      background:
                        "rgba(255, 255, 255, 0.45)",
                    }}
                  >
                    <p
                      style={{
                        margin:
                          "0 0 12px",

                        fontWeight:
                          700,

                        textTransform:
                          "capitalize",
                      }}
                    >
                      📅{" "}
                      {
                        day.label
                      }
                    </p>

                    <div
                      style={{
                        display:
                          "flex",

                        flexWrap:
                          "wrap",

                        gap: 10,
                      }}
                    >
                      {day.slots.map(
                        (
                          slot
                        ) => (
                          <div
                            key={
                              slot.time
                            }
                            style={{
                              display:
                                "flex",

                              alignItems:
                                "center",

                              gap: 7,

                              padding:
                                "9px 13px",

                              borderRadius:
                                999,

                              background:
                                slot.available
                                  ? "rgba(70, 150, 90, 0.12)"
                                  : "rgba(180, 60, 60, 0.10)",

                              border:
                                slot.available
                                  ? "1px solid rgba(70, 150, 90, 0.25)"
                                  : "1px solid rgba(180, 60, 60, 0.22)",

                              color:
                                slot.available
                                  ? "#26713a"
                                  : "#9a3030",

                              fontWeight:
                                700,

                              fontSize:
                                14,
                            }}
                          >
                            <span>
                              {slot.available
                                ? "🟢"
                                : "🔴"}
                            </span>

                            <span>
                              {
                                slot.time
                              }
                            </span>

                            <small
                              style={{
                                fontWeight:
                                  500,

                                opacity:
                                  0.8,
                              }}
                            >
                              {slot.available
                                ? "Disponible"
                                : "Réservé"}
                            </small>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* ================================================= */}
        {/* LISTE DES RÉSERVATIONS */}
        {/* ================================================= */}

        <div className="list">
          {sortedBookings.map(
            (b) => {
              const d =
                getDetails(
                  b
                );

              const isLoading =
                loading ===
                b.id;

              return (
                <div
                  className="card"
                  key={b.id}
                >

                  {/* IDENTITÉ */}

                  <div className="row">
                    <div>
                      <h3>
                        {
                          b.customerName
                        }
                      </h3>

                      <p className="muted">
                        {formatDate(
                          b.dateTime
                        )}
                      </p>
                    </div>

                    <span className="status">
                      {statusLabel(
                        b.status
                      )}
                    </span>
                  </div>

                  {b.instagram && (
                    <p>
                      <b>
                        Instagram :
                      </b>{" "}
                      {
                        b.instagram
                      }
                    </p>
                  )}

                  {b.customerPhone && (
                    <p>
                      <b>
                        Téléphone :
                      </b>{" "}
                      {
                        b.customerPhone
                      }
                    </p>
                  )}

                  {/* ================================================= */}
                  {/* NOUVELLE RÉSERVATION */}
                  {/* ================================================= */}

                  {b.status ===
                    "PENDING_DM" && (
                    <div className="card">
                      <h3>
                        Définir la prestation
                      </h3>

                      <label>
                        Prestation

                        <input
                          className="input"
                          placeholder="Ex : Knotless braids"
                          value={
                            d.service
                          }
                          onChange={(
                            e
                          ) =>
                            updateDetails(
                              b.id,
                              "service",
                              e
                                .target
                                .value
                            )
                          }
                        />
                      </label>

                      <label>
                        Prix (€)

                        <input
                          className="input"
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="80"
                          value={
                            d.price
                          }
                          onChange={(
                            e
                          ) =>
                            updateDetails(
                              b.id,
                              "price",
                              e
                                .target
                                .value
                            )
                          }
                        />
                      </label>

                      <label>
                        Notes

                        <textarea
                          className="input"
                          rows={
                            3
                          }
                          placeholder="Informations utiles..."
                          value={
                            d.notes
                          }
                          onChange={(
                            e
                          ) =>
                            updateDetails(
                              b.id,
                              "notes",
                              e
                                .target
                                .value
                            )
                          }
                        />
                      </label>

                      <button
                        className="btn primary"
                        disabled={
                          isLoading
                        }
                        onClick={() =>
                          saveDetails(
                            b
                          )
                        }
                      >
                        {isLoading
                          ? "Enregistrement..."
                          : "Enregistrer la prestation →"}
                      </button>
                    </div>
                  )}

                  {/* ================================================= */}
                  {/* PRESTATION */}
                  {/* ================================================= */}

                  {b.service && (
                    <p>
                      <b>
                        Prestation :
                      </b>{" "}
                      {
                        b.service
                      }

                      {b.agreedPrice !==
                        null &&
                        b.agreedPrice !==
                          undefined &&
                        ` — ${b.agreedPrice} €`}
                    </p>
                  )}

                  {b.notes && (
                    <p className="muted">
                      <b>
                        Notes :
                      </b>{" "}
                      {
                        b.notes
                      }
                    </p>
                  )}

                  {/* ================================================= */}
                  {/* PAIEMENT */}
                  {/* ================================================= */}

                  {b.service && (
                    <div className="card">

                      <p>
                        <b>
                          Acompte :
                        </b>{" "}
                        {
                          b.depositAmount ??
                          15
                        } €
                      </p>

                      <p>
                        <b>
                          Paiement :
                        </b>{" "}
                        {paymentLabel(
                          b
                        )}
                      </p>

                      {/* VIREMENT SIGNALÉ */}

                      {b.paymentReportedAt &&
                        b.paymentStatus !==
                          "PAID" &&
                        b.status !==
                          "CANCELLED" &&
                        b.status !==
                          "EXPIRED" && (
                          <div>
                            <p>
                              ⚠️{" "}
                              <b>
                                Le client affirme avoir effectué le virement.
                              </b>
                            </p>

                            <p className="muted">
                              Vérifie ton compte bancaire
                              avant de confirmer.
                            </p>

                            {b.paymentVerificationDeadline && (
                              <p className="muted">
                                Vérification possible
                                jusqu'au :{" "}
                                <b>
                                  {formatDate(
                                    b.paymentVerificationDeadline
                                  )}
                                </b>
                              </p>
                            )}

                            <button
                              className="btn primary"
                              disabled={
                                isLoading
                              }
                              onClick={() =>
                                confirmPayment(
                                  b
                                )
                              }
                            >
                              {isLoading
                                ? "Validation..."
                                : "✓ Acompte reçu — confirmer"}
                            </button>
                          </div>
                        )}

                      {/* PAIEMENT EN ATTENTE */}

                      {b.paymentStatus ===
                        "PENDING" &&
                        !b.paymentReportedAt &&
                        b.status !==
                          "CANCELLED" &&
                        b.status !==
                          "EXPIRED" && (
                          <div>
                            <p className="muted">
                              La cliente doit encore
                              effectuer son virement
                              de 15 €.
                            </p>

                            {b.paymentDeadline && (
                              <p className="muted">
                                Paiement attendu avant le :{" "}
                                <b>
                                  {formatDate(
                                    b.paymentDeadline
                                  )}
                                </b>
                              </p>
                            )}
                          </div>
                        )}

                      {/* PAIEMENT CONFIRMÉ */}

                      {b.paymentStatus ===
                        "PAID" && (
                        <div className="card">
                          ✓ Acompte de{" "}
                          {
                            b.depositAmount ??
                            15
                          } €
                          reçu.
                          <br />
                          <b>
                            Rendez-vous confirmé.
                          </b>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ================================================= */}
                  {/* ANNULATION */}
                  {/* ================================================= */}

                  {b.status !==
                    "CONFIRMED" &&
                    b.status !==
                      "CANCELLED" &&
                    b.status !==
                      "EXPIRED" && (
                      <button
                        className="btn secondary"
                        disabled={
                          isLoading
                        }
                        onClick={() =>
                          cancelBooking(
                            b
                          )
                        }
                      >
                        {isLoading
                          ? "Annulation..."
                          : "Annuler la réservation"}
                      </button>
                    )}

                  {b.status ===
                    "CANCELLED" && (
                    <p className="muted">
                      Réservation annulée.
                    </p>
                  )}

                  {b.status ===
                    "EXPIRED" && (
                    <p className="muted">
                      Réservation expirée.
                    </p>
                  )}

                  {/* ================================================= */}
                  {/* SUPPRESSION DÉFINITIVE */}
                  {/* ================================================= */}

                  <button
                    className="btn"
                    disabled={
                      isLoading
                    }
                    onClick={() =>
                      deleteBooking(
                        b
                      )
                    }
                    style={{
                      marginTop:
                        10,

                      color:
                        "#b00020",

                      border:
                        "1px solid rgba(176, 0, 32, 0.25)",
                    }}
                  >
                    {isLoading
                      ? "Suppression..."
                      : "🗑️ Supprimer définitivement"}
                  </button>
                </div>
              );
            }
          )}
        </div>
      </div>
    </main>
  );
}