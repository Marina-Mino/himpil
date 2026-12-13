import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Vibration } from 'react-native';
import type {
  AlarmPreferences,
  AlarmSoundId,
  VibrateDuration,
} from '../types/himpil';
import {
  resolveArrivalDecision,
  resolveMidRideDisconnectDecision,
  type ArrivalDecision,
  type ArrivalDecisionInput,
  type MidRideDisconnectDecision,
} from './alertPolicy';

export {
  resolveArrivalDecision,
  resolveMidRideDisconnectDecision,
  type ArrivalDecision,
  type ArrivalDecisionInput,
  type MidRideDisconnectDecision,
};

export interface AlarmSoundOption {
  id: AlarmSoundId;
  name: string;
}

export const ALARM_SOUNDS: AlarmSoundOption[] = [
  { id: 'pulse', name: 'Morning Pulse' },
  { id: 'chime', name: 'Clear Chime' },
  { id: 'bell', name: 'Transit Bell' },
  { id: 'radar', name: 'Soft Radar' },
  { id: 'deep', name: 'Deep Tone' },
];

const SOUND_ASSETS: Record<AlarmSoundId, number> = {
  pulse: require('../../assets/sounds/pulse.wav'),
  chime: require('../../assets/sounds/chime.wav'),
  bell: require('../../assets/sounds/bell.wav'),
  radar: require('../../assets/sounds/radar.wav'),
  deep: require('../../assets/sounds/deep.wav'),
};

let activeAlarmPlayer: AudioPlayer | null = null;
let testSoundPlayer: AudioPlayer | null = null;
let fadeTimer: ReturnType<typeof setInterval> | null = null;
let vibrateStopTimer: ReturnType<typeof setTimeout> | null = null;

function durationToMs(dur: VibrateDuration): number | null {
  switch (dur) {
    case '3s':
      return 3000;
    case '10s':
      return 10000;
    case '30s':
      return 30000;
    case 'loop':
      return null;
  }
}

export function triggerSubtleNudgeHaptic(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
    () => {}
  );
  Vibration.vibrate([0, 120, 110, 120]);
}

export function triggerMidRideDisconnectWarning(): void {
  Vibration.vibrate([0, 180, 90, 180, 90, 180]);
}

export async function previewAlarmSound(
  soundId: AlarmSoundId,
  volumePercent: number
): Promise<void> {
  stopPreviewSound();
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });
    const player = createAudioPlayer(SOUND_ASSETS[soundId]);
    player.loop = false;
    player.volume = Math.max(0.1, Math.min(1, volumePercent / 100));
    testSoundPlayer = player;
    player.play();
  } catch {
    // Non-fatal in headless tests
  }
}

export function stopPreviewSound(): void {
  if (testSoundPlayer) {
    try {
      testSoundPlayer.pause();
      testSoundPlayer.remove();
    } catch {
      // ignore
    }
    testSoundPlayer = null;
  }
}

export async function executeArrivalAlert(
  decision: ArrivalDecision,
  prefs: AlarmPreferences
): Promise<void> {
  stopActiveAlert();

  if (decision.shouldVibrate) {
    const pattern = decision.commuteSafeBlockedSpeaker
      ? [0, 500, 200, 500, 200, 700, 300]
      : [0, 380, 220, 380, 220];

    const repeat = decision.repeatVibration || prefs.vibrateDuration === 'loop';
    Vibration.vibrate(pattern, repeat);

    if (!decision.repeatVibration) {
      const limitMs = durationToMs(prefs.vibrateDuration);
      if (limitMs !== null) {
        vibrateStopTimer = setTimeout(() => {
          Vibration.cancel();
        }, limitMs);
      }
    }
  }

  if (decision.shouldPlayAudio) {
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
      });

      const targetVol = Math.max(
        0.1,
        Math.min(1, (prefs.volume / 100) * decision.audioVolumeMultiplier)
      );

      const player = createAudioPlayer(SOUND_ASSETS[prefs.soundId]);
      player.loop = true;
      player.volume = prefs.gradualFadeIn ? Math.min(0.15, targetVol) : targetVol;
      activeAlarmPlayer = player;
      player.play();

      if (prefs.gradualFadeIn && targetVol > 0.15) {
        let current = 0.15;
        fadeTimer = setInterval(() => {
          current = Math.min(targetVol, current + 0.08);
          if (activeAlarmPlayer) {
            activeAlarmPlayer.volume = current;
          }
          if (current >= targetVol && fadeTimer) {
            clearInterval(fadeTimer);
            fadeTimer = null;
          }
        }, 450);
      }
    } catch {
      Vibration.vibrate([0, 500, 200, 500], true);
    }
  }
}

export function stopActiveAlert(): void {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
  if (vibrateStopTimer) {
    clearTimeout(vibrateStopTimer);
    vibrateStopTimer = null;
  }
  Vibration.cancel();

  if (activeAlarmPlayer) {
    try {
      activeAlarmPlayer.pause();
      activeAlarmPlayer.remove();
    } catch {
      // ignore
    }
    activeAlarmPlayer = null;
  }
}
