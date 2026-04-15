import { ref, readonly } from "vue";

const supported = ref(false);
const subscribed = ref(false);
const loading = ref(false);

let swRegistration: ServiceWorkerRegistration | null = null;

async function init() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
  supported.value = true;

  try {
    swRegistration = await navigator.serviceWorker.register("/sw.js");
    const sub = await swRegistration.pushManager.getSubscription();
    subscribed.value = !!sub;
  } catch {
    supported.value = false;
  }
}

async function subscribe(): Promise<boolean> {
  if (!swRegistration || loading.value) return false;
  loading.value = true;

  try {
    // Get VAPID public key from server
    const keyRes = await fetch("/api/push/vapid-key");
    if (!keyRes.ok) { loading.value = false; return false; }
    const { key } = await keyRes.json();

    // Subscribe to push
    const sub = await swRegistration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key),
    });

    // Send subscription to server
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(sub.toJSON()),
    });

    if (res.ok) {
      subscribed.value = true;
      return true;
    }
  } catch (err) {
    console.error("Push subscribe error:", err);
    // Check if user denied the permission prompt
    if (typeof Notification !== "undefined" && Notification.permission === "denied") {
      supported.value = false;
    }
  } finally {
    loading.value = false;
  }
  return false;
}

async function unsubscribe(): Promise<boolean> {
  if (!swRegistration || loading.value) return false;
  loading.value = true;

  try {
    const sub = await swRegistration.pushManager.getSubscription();
    if (sub) {
      // Notify server
      await fetch("/api/push/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
      await sub.unsubscribe();
    }
    subscribed.value = false;
    return true;
  } catch (err) {
    console.error("Push unsubscribe error:", err);
  } finally {
    loading.value = false;
  }
  return false;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from(rawData, (char) => char.charCodeAt(0));
}

export function usePush() {
  return {
    supported: readonly(supported),
    subscribed: readonly(subscribed),
    loading: readonly(loading),
    init,
    subscribe,
    unsubscribe,
  };
}
