import { ref } from 'vue'

export function useNotifications() {
  const permission = ref<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  )

  async function requestPermission(): Promise<NotificationPermission> {
    if (typeof Notification === 'undefined') return 'denied'
    if (permission.value === 'granted') return 'granted'
    permission.value = await Notification.requestPermission()
    return permission.value
  }

  async function notify(title: string, body?: string) {
    if (typeof Notification === 'undefined') return
    if (permission.value !== 'granted') return

    try {
      const registration = await navigator.serviceWorker?.ready
      if (registration?.showNotification) {
        await registration.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          silent: false
        })
        return
      }
    } catch {
      /* fall through to page Notification */
    }

    try {
      new Notification(title, { body, icon: '/pwa-192x192.png' })
    } catch {
      /* unsupported */
    }
  }

  return {
    permission,
    requestPermission,
    notify
  }
}
