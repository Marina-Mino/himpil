import {
  resolveArrivalDecision,
  resolveMidRideDisconnectDecision,
} from '../services/alertPolicy';

describe('Earbud Safety Gate & Two-Stage Alert Policy', () => {
  test('Alarm + Earphones connected plays audio privately', () => {
    const res = resolveArrivalDecision({
      alertMode: 'alarm',
      playOn: 'earphones',
      earbudsConnected: true,
      disconnectBehavior: 'vibrate',
      vibrateSlideToStop: true,
      vibrateWithAlarm: true,
    });

    expect(res.shouldPlayAudio).toBe(true);
    expect(res.audioVolumeMultiplier).toBe(1);
    expect(res.commuteSafeBlockedSpeaker).toBe(false);
    expect(res.outputLabel).toBe('Earphones');
    expect(res.showWakeOverlay).toBe(true);
  });

  test('Commute Safe Mode blocks speaker and triggers max vibration when earphones disconnect', () => {
    const res = resolveArrivalDecision({
      alertMode: 'alarm',
      playOn: 'earphones',
      earbudsConnected: false,
      disconnectBehavior: 'vibrate',
      vibrateSlideToStop: true,
      vibrateWithAlarm: false,
    });

    expect(res.shouldPlayAudio).toBe(false);
    expect(res.audioVolumeMultiplier).toBe(0);
    expect(res.shouldVibrate).toBe(true);
    expect(res.repeatVibration).toBe(true);
    expect(res.commuteSafeBlockedSpeaker).toBe(true);
    expect(res.outputLabel).toBe('Vibration safe');
  });

  test('Speaker Override explicitly plays audible alarm even without earphones', () => {
    const res = resolveArrivalDecision({
      alertMode: 'alarm',
      playOn: 'speaker',
      earbudsConnected: false,
      disconnectBehavior: 'vibrate',
      vibrateSlideToStop: true,
      vibrateWithAlarm: true,
    });

    expect(res.shouldPlayAudio).toBe(true);
    expect(res.audioVolumeMultiplier).toBe(1);
    expect(res.commuteSafeBlockedSpeaker).toBe(false);
    expect(res.outputLabel).toBe('Speaker');
  });

  test('Soft speaker disconnect behavior reduces speaker gain to 0.35', () => {
    const res = resolveArrivalDecision({
      alertMode: 'alarm',
      playOn: 'earphones',
      earbudsConnected: false,
      disconnectBehavior: 'soft_speaker',
      vibrateSlideToStop: true,
      vibrateWithAlarm: true,
    });

    expect(res.shouldPlayAudio).toBe(true);
    expect(res.audioVolumeMultiplier).toBe(0.35);
    expect(res.shouldVibrate).toBe(true);
    expect(res.outputLabel).toBe('Soft speaker');
  });

  test('Vibrate mode respects Slide to stop setting', () => {
    const slideOn = resolveArrivalDecision({
      alertMode: 'vibrate',
      playOn: 'earphones',
      earbudsConnected: false,
      disconnectBehavior: 'vibrate',
      vibrateSlideToStop: true,
      vibrateWithAlarm: false,
    });
    expect(slideOn.shouldPlayAudio).toBe(false);
    expect(slideOn.shouldVibrate).toBe(true);
    expect(slideOn.repeatVibration).toBe(true);
    expect(slideOn.showWakeOverlay).toBe(true);

    const slideOff = resolveArrivalDecision({
      alertMode: 'vibrate',
      playOn: 'earphones',
      earbudsConnected: false,
      disconnectBehavior: 'vibrate',
      vibrateSlideToStop: false,
      vibrateWithAlarm: false,
    });
    expect(slideOff.repeatVibration).toBe(false);
    expect(slideOff.showWakeOverlay).toBe(false);
  });

  test('Mid-ride disconnect warns only in Earphones mode', () => {
    expect(resolveMidRideDisconnectDecision('earphones', 'vibrate')).toEqual({
      shouldWarnVibrate: true,
      newOutputLabel: 'Vibration safe',
    });
    expect(resolveMidRideDisconnectDecision('speaker', 'vibrate')).toEqual({
      shouldWarnVibrate: false,
      newOutputLabel: 'Speaker',
    });
  });
});
