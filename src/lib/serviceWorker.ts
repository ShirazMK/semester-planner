/**
 * The service worker (public/sw.js) makes the planner installable, opens it
 * offline and shows reminders. Only in the built app: in development it would
 * cache files that change all the time.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
      })
      .catch(() => {
        // Without it the planner still works, just not offline
      });
  });
}

/** The active service worker, or null in development and old browsers. */
export async function readyRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration(
    import.meta.env.BASE_URL,
  );
  return registration?.active ? registration : null;
}

/** Shows one notification, through the service worker where there is one. */
export async function showNotification(
  title: string,
  options: NotificationOptions,
): Promise<void> {
  const registration = await readyRegistration();
  const icon = `${import.meta.env.BASE_URL}icon-192.png`;
  if (registration) {
    await registration.showNotification(title, { icon, ...options });
  } else {
    // Desktop browsers without a service worker (e.g. the dev server)
    new Notification(title, { icon, ...options });
  }
}
