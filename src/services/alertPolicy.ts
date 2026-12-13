import type {
  AlertMode,
  DisconnectBehavior,
  PlayOnTarget,
} from '../types/himpil';

export interface ArrivalDecisionInput {
  alertMode: AlertMode;
  playOn: PlayOnTarget;
  earbudsConnected: boolean;
  disconnectBehavior: DisconnectBehavior;
  vibrateSlideToStop: boolean;
  vibrateWithAlarm: boolean;
}

export interface ArrivalDecision {
  shouldPlayAudio: boolean;
  audioVolumeMultiplier: number; // 1.0 normal, 0.35 soft speaker fallback, 0 muted
  shouldVibrate: boolean;
  repeatVibration: boolean;
  showWakeOverlay: boolean;
  outputLabel: string;
  commuteSafeBlockedSpeaker: boolean;
}

/**
 * Pure decision engine implementing Himpil's Earbud Safety Gate.
 * Guarantees that Commute Safe Mode NEVER blasts the phone speaker unless
 * Play On is explicitly set to Speaker or the user opted into soft_speaker fallback.
 */
export function resolveArrivalDecision(
  input: ArrivalDecisionInput
): ArrivalDecision {
  const {
    alertMode,
    playOn,
    earbudsConnected,
    disconnectBehavior,
    vibrateSlideToStop,
    vibrateWithAlarm,
  } = input;

  if (alertMode === 'notify') {
    return {
      shouldPlayAudio: false,
      audioVolumeMultiplier: 0,
      shouldVibrate: false,
      repeatVibration: false,
      showWakeOverlay: false,
      outputLabel: 'Notification',
      commuteSafeBlockedSpeaker: false,
    };
  }

  if (alertMode === 'vibrate') {
    return {
      shouldPlayAudio: false,
      audioVolumeMultiplier: 0,
      shouldVibrate: true,
      repeatVibration: vibrateSlideToStop,
      showWakeOverlay: vibrateSlideToStop,
      outputLabel: 'Vibration',
      commuteSafeBlockedSpeaker: false,
    };
  }

  // alertMode === 'alarm'
  if (playOn === 'speaker') {
    return {
      shouldPlayAudio: true,
      audioVolumeMultiplier: 1,
      shouldVibrate: vibrateWithAlarm,
      repeatVibration: vibrateWithAlarm,
      showWakeOverlay: true,
      outputLabel: 'Speaker',
      commuteSafeBlockedSpeaker: false,
    };
  }

  // playOn === 'earphones' (Commute Safe Gate)
  if (earbudsConnected) {
    return {
      shouldPlayAudio: true,
      audioVolumeMultiplier: 1,
      shouldVibrate: vibrateWithAlarm,
      repeatVibration: vibrateWithAlarm,
      showWakeOverlay: true,
      outputLabel: 'Earphones',
      commuteSafeBlockedSpeaker: false,
    };
  }

  // Earphones NOT connected while playOn === 'earphones' -> apply disconnect safety behavior
  if (disconnectBehavior === 'soft_speaker') {
    return {
      shouldPlayAudio: true,
      audioVolumeMultiplier: 0.35,
      shouldVibrate: true,
      repeatVibration: true,
      showWakeOverlay: true,
      outputLabel: 'Soft speaker',
      commuteSafeBlockedSpeaker: false,
    };
  }

  if (disconnectBehavior === 'warn_silent') {
    return {
      shouldPlayAudio: false,
      audioVolumeMultiplier: 0,
      shouldVibrate: true,
      repeatVibration: false,
      showWakeOverlay: true,
      outputLabel: 'Silent safe',
      commuteSafeBlockedSpeaker: true,
    };
  }

  // Default Commute Safe ('vibrate'): NEVER blasts speaker -> max rhythmic vibration
  return {
    shouldPlayAudio: false,
    audioVolumeMultiplier: 0,
    shouldVibrate: true,
    repeatVibration: true,
    showWakeOverlay: true,
    outputLabel: 'Vibration safe',
    commuteSafeBlockedSpeaker: true,
  };
}

export interface MidRideDisconnectDecision {
  shouldWarnVibrate: boolean;
  newOutputLabel: string;
}

export function resolveMidRideDisconnectDecision(
  playOn: PlayOnTarget,
  disconnectBehavior: DisconnectBehavior
): MidRideDisconnectDecision {
  if (playOn === 'speaker') {
    return { shouldWarnVibrate: false, newOutputLabel: 'Speaker' };
  }
  const label =
    disconnectBehavior === 'soft_speaker'
      ? 'Soft speaker'
      : disconnectBehavior === 'warn_silent'
        ? 'Silent safe'
        : 'Vibration safe';
  return { shouldWarnVibrate: true, newOutputLabel: label };
}
