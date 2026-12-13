import notifee, {
  AndroidImportance,
  AndroidVisibility,
  EventType,
} from '@notifee/react-native';
import type { NotifyStyle } from '../types/himpil';

const ONGOING_NOTIFICATION_ID = 'himpil-active-trip';
const CHANNEL_TRIP_ID = 'himpil-active-trip-channel';
const CHANNEL_ALERT_ID = 'himpil-urgent-alert-channel';

let channelsReady = false;
let stopActionHandler: (() => void) | null = null;
let foregroundServiceRegistered = false;

export function registerStopActionHandler(handler: () => void): void {
  stopActionHandler = handler;
}

export function initNotifeeForegroundService(): void {
  if (foregroundServiceRegistered) return;
  foregroundServiceRegistered = true;

  notifee.registerForegroundService(() => {
    return new Promise(() => {
      notifee.onForegroundEvent(async ({ type, detail }) => {
        if (
          type === EventType.ACTION_PRESS &&
          detail.pressAction?.id === 'himpil-stop-trip'
        ) {
          stopActionHandler?.();
          await notifee.stopForegroundService();
        }
      });
    });
  });

  notifee.onBackgroundEvent(async ({ type, detail }) => {
    if (
      type === EventType.ACTION_PRESS &&
      detail.pressAction?.id === 'himpil-stop-trip'
    ) {
      stopActionHandler?.();
      await notifee.stopForegroundService();
    }
  });
}

async function ensureChannels(): Promise<void> {
  if (channelsReady) return;
  await notifee.requestPermission().catch(() => {});

  await notifee.createChannel({
    id: CHANNEL_TRIP_ID,
    name: 'Active Commute Trip',
    importance: AndroidImportance.LOW,
    visibility: AndroidVisibility.PUBLIC,
  });

  await notifee.createChannel({
    id: CHANNEL_ALERT_ID,
    name: 'Himpil Arrival & Heads-Up Alerts',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
  });

  channelsReady = true;
}

export interface LockscreenUpdatePayload {
  destinationName: string;
  etaLabel: string;
  distanceLabel: string;
  outputLabel: string;
  nudgeLabel: string;
  progressPercent: number;
  notifyStyle: NotifyStyle;
}

/**
 * Displays or updates Himpil's Android Ongoing Lockscreen Notification in place
 * without restarting the Foreground Service.
 */
export async function updateLockscreenTripNotification(
  payload: LockscreenUpdatePayload
): Promise<void> {
  try {
    await ensureChannels();
    const {
      destinationName,
      etaLabel,
      distanceLabel,
      outputLabel,
      nudgeLabel,
      progressPercent,
      notifyStyle,
    } = payload;

    const title = `${destinationName} · ${etaLabel}`;
    const body =
      notifyStyle === 'minimal'
        ? `${distanceLabel} · ${outputLabel}`
        : `${distanceLabel} · ${outputLabel} · Nudge ${nudgeLabel}`;

    await notifee.displayNotification({
      id: ONGOING_NOTIFICATION_ID,
      title,
      body,
      android: {
        channelId: CHANNEL_TRIP_ID,
        asForegroundService: true,
        ongoing: true,
        onlyAlertOnce: true,
        visibility: AndroidVisibility.PUBLIC,
        color: '#58C456',
        progress:
          notifyStyle === 'live'
            ? {
                max: 100,
                current: Math.max(0, Math.min(100, Math.round(progressPercent))),
              }
            : undefined,
        actions: [
          {
            title: 'Stop',
            pressAction: { id: 'himpil-stop-trip' },
          },
        ],
      },
    });
  } catch {
    // Safe no-op in non-Android test environments
  }
}

export async function showHeadsUpAlertNotification(
  title: string,
  body: string
): Promise<void> {
  try {
    await ensureChannels();
    await notifee.displayNotification({
      id: `himpil-heads-up-${Date.now()}`,
      title,
      body,
      android: {
        channelId: CHANNEL_ALERT_ID,
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        color: '#58C456',
        pressAction: { id: 'default' },
      },
    });
  } catch {
    // Safe no-op
  }
}

export async function clearLockscreenTripNotification(): Promise<void> {
  try {
    await notifee.stopForegroundService();
    await notifee.cancelNotification(ONGOING_NOTIFICATION_ID);
  } catch {
    // Safe no-op
  }
}
