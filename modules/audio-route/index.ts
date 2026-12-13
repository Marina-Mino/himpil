import { NativeModule, requireOptionalNativeModule } from 'expo';

export type AudioRouteType = 'wired' | 'usb' | 'bluetooth' | 'speaker';

export interface AudioRouteState {
  connected: boolean;
  routeType: AudioRouteType;
  deviceName: string | null;
}

type AudioRouteEvents = {
  onAudioRouteChange: (state: AudioRouteState) => void;
};

declare class AudioRouteNativeModule extends NativeModule<AudioRouteEvents> {
  getAudioRouteState(): AudioRouteState;
  isEarphonesConnected(): boolean;
}

const nativeModule =
  requireOptionalNativeModule<AudioRouteNativeModule>('AudioRoute');

const FALLBACK_STATE: AudioRouteState = {
  connected: false,
  routeType: 'speaker',
  deviceName: null,
};

export function getAudioRouteState(): AudioRouteState {
  if (!nativeModule) return FALLBACK_STATE;
  try {
    return nativeModule.getAudioRouteState() ?? FALLBACK_STATE;
  } catch {
    return FALLBACK_STATE;
  }
}

export function isEarphonesConnected(): boolean {
  if (!nativeModule) return false;
  try {
    return Boolean(nativeModule.isEarphonesConnected());
  } catch {
    return false;
  }
}

export function addAudioRouteListener(
  listener: (state: AudioRouteState) => void
): { remove: () => void } {
  if (!nativeModule) {
    return { remove: () => {} };
  }
  try {
    return nativeModule.addListener('onAudioRouteChange', listener);
  } catch {
    return { remove: () => {} };
  }
}
