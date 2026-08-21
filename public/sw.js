self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      title: "Braid by Joelle",
      body: "Nouvelle notification",
    };
  }

  const title = data.title || "🔔 Braid by Joelle";

  const options = {
    body:
      data.body ||
      "Une nouvelle réservation nécessite ton attention.",

    icon: "/icon-192.png",

    badge: "/icon-192.png",

    tag: data.tag || "braid-by-joelle",

    renotify: true,

    requireInteraction: true,

    data: {
      url: data.url || "/admin",
    },
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});


self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url =
    event.notification.data?.url || "/admin";

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then((clientList) => {

      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();

          if ("navigate" in client) {
            client.navigate(url);
          }

          return;
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});