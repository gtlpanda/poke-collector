// Service worker for push notifications
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let title = "Saffron City";
  let options = { body: "You have a new alert", icon: "/favicon.svg", data: { url: "/alerts" } };

  try {
    const data = event.data.json();
    title = data.title ?? title;
    options = {
      body: data.body ?? options.body,
      icon: "/favicon.svg",
      badge: "/favicon.svg",
      data: { url: data.url ?? "/alerts" },
      vibrate: [200, 100, 200],
    };
  } catch {
    // Malformed payload, use fallback notification
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/alerts";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      // Focus existing tab if open
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      // Otherwise open new tab
      return clients.openWindow(url);
    })
  );
});
