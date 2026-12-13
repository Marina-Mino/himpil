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
  return nativeModule.getAudioRouteState();
}

export function isEarphonesConnected(): boolean {
  if (!nativeModule) return false;
  return nativeModule.isEarphonesConnected();
}

export function addAudioRouteListener(
  listener: (state: AudioRouteState) => void
): { remove: () => void } {
  if (!nativeModule) {
    return { remove: () => {} };
  }
  return nativeModule.addListener('onAudioRouteChange', listener);
}
