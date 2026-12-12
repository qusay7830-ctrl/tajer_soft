import { playSystemTone } from './settingsTools';

export const APP_ORIGINAL_ICON_URL = '/icon-192.png';
export const APP_NOTIFICATION_BADGE_URL = '/icon-192.png';
const VOUCHER_BROADCAST_CHANNEL = 'tajer_soft_voucher_events';

export type VoucherNotificationKind =
  | 'receipt'
  | 'payment'
  | 'journal'
  | 'transfer'
  | 'debit_note'
  | 'credit_note';

export interface VoucherBackgroundNotificationPayload {
  id: string;
  title: string;
  body: string;
  voucherKind: VoucherNotificationKind;
  voucherNumber?: string;
  partyName?: string;
  amountText?: string;
  createdBy?: string;
  branchName?: string;
  actionRoute?: 'vouchers' | 'cash_closure' | 'accounts';
  tone?: 'chime' | 'beep' | 'soft' | 'silent';
  silent?: boolean;
  isRemote?: boolean;
}

export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

const recentDispatchedTags = new Set<string>();

export function getNotificationPermissionState(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function ensureServiceWorkerReady(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (!existing) {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    }
    const readyReg = await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1800)),
    ]);
    return readyReg || existing || null;
  } catch {
    return null;
  }
}

export async function requestVoucherNotificationPermission(): Promise<{
  ok: boolean;
  permission: BrowserNotificationPermission;
  message: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      ok: false,
      permission: 'unsupported',
      message: 'هذا المتصفح لا يدعم إشعارات الخلفية للنظام.',
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      permission = Notification.permission;
    }
  }

  if (permission === 'granted') {
    await ensureServiceWorkerReady();
    return {
      ok: true,
      permission: 'granted',
      message: 'تم تفعيل إشعارات الخلفية للأسناد بأيقونة تاجر سوفت الأصلية بنجاح.',
    };
  }

  if (permission === 'denied') {
    return {
      ok: false,
      permission: 'denied',
      message: 'الإشعارات محظورة في إعدادات المتصفح — يرجى السماح بالإشعارات من أيقونة القفل بجانب رابط الموقع.',
    };
  }

  return {
    ok: false,
    permission,
    message: 'لم يتم منح إذن الإشعارات بعد — اضغط «السماح» عند ظهور نافذة المتصفح.',
  };
}

export async function showSystemNotificationWithAppIcon(
  payload: VoucherBackgroundNotificationPayload
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const tag = `tajer-voucher-${payload.id}`;
  if (recentDispatchedTags.has(tag)) {
    return false;
  }
  recentDispatchedTags.add(tag);
  if (recentDispatchedTags.size > 150) {
    const first = recentDispatchedTags.values().next().value;
    if (first) recentDispatchedTags.delete(first);
  }

  if (!payload.silent && payload.tone && payload.tone !== 'silent') {
    playSystemTone(payload.tone);
  }

  const options: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
    timestamp?: number;
  } = {
    body: payload.body,
    icon: APP_ORIGINAL_ICON_URL,
    badge: APP_NOTIFICATION_BADGE_URL,
    tag,
    dir: 'rtl',
    lang: 'ar',
    renotify: true,
    silent: Boolean(payload.silent),
    vibrate: payload.silent ? undefined : [180, 90, 180],
    timestamp: Date.now(),
    data: {
      route: payload.actionRoute || 'vouchers',
      voucherId: payload.id,
      voucherNumber: payload.voucherNumber || '',
      url: `/?view=${payload.actionRoute || 'vouchers'}`,
    },
  };

  // Prefer Service Worker registration so notifications render reliably in background/Android/PWA
  const swReg = await ensureServiceWorkerReady();
  if (swReg && typeof swReg.showNotification === 'function') {
    try {
      await swReg.showNotification(payload.title, options);
      return true;
    } catch {
      // Fall through to SW controller postMessage or Window Notification
    }
  }

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    try {
      navigator.serviceWorker.controller.postMessage({
        type: 'SHOW_VOUCHER_NOTIFICATION',
        payload: {
          title: payload.title,
          options,
        },
      });
      return true;
    } catch {
      // Fall through to standard Notification constructor
    }
  }

  try {
    const n = new Notification(payload.title, options);
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore focus error
      }
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function broadcastVoucherEventAcrossTabs(
  payload: VoucherBackgroundNotificationPayload
): void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(VOUCHER_BROADCAST_CHANNEL);
    channel.postMessage({
      type: 'VOUCHER_ADDED',
      payload,
    });
    channel.close();
  } catch {
    // ignore BroadcastChannel failures in restricted environments
  }
}

export function subscribeToCrossTabVoucherEvents(
  onVoucherEvent: (payload: VoucherBackgroundNotificationPayload) => void
): () => void {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return () => {};
  }
  try {
    const channel = new BroadcastChannel(VOUCHER_BROADCAST_CHANNEL);
    channel.onmessage = (event) => {
      if (event?.data?.type === 'VOUCHER_ADDED' && event.data.payload) {
        onVoucherEvent(event.data.payload as VoucherBackgroundNotificationPayload);
      }
    };
    return () => {
      try {
        channel.close();
      } catch {
        // ignore close error
      }
    };
  } catch {
    return () => {};
  }
}
