# Himpil

Offline-first Android commuter geofence alarm built with **Expo (React Native + TypeScript)** on a **$0 open-source stack**.

Sleep on the bus, jeepney, or train without missing your stop (*babaan*)—and without accidentally blasting an alarm in a crowded commute.

## Features
- **Custom Alert Zones:** Draw **Circle** zones (`150m–1.5km`, **Entry** or **Exit** trigger) or **Polygon** zones (trace one side of a divided highway like EDSA with interactive vertex editing). Evaluated 100% offline with Turf.js.
- **Earbud Safety Gate:** Local Kotlin Android `AudioManager` module (`modules/audio-route`) detects wired, USB, and Bluetooth earphones in real time. **Commute Safe Mode** blocks speaker playback if earphones disconnect and falls back to rhythmic vibration; explicit **Speaker** toggle available for private vehicles.
- **Multi-Select Subtle Nudges:** Optional 1–5 minute pre-arrival heads-up alerts before reaching your zone.
- **Android Lockscreen Live Status:** Ongoing Notifee Foreground Service notification showing ETA, remaining distance, progress bar, alert output, and a quick **Stop** button while keeping background GPS alive.
- **Alarms & Settings:** 5 bundled offline `.wav` alarm tones with **Test** preview, volume control, disconnect behavior, **Light / Charcoal Dark / System** themes, **Colorblind palettes**, **5 live languages** (`English`, `Tagalog`, `Español`, `中文`, `हिन्दी`), **Metric / Imperial** units, and a built-in **15-second Demo Ride Mode**.

## $0 Tech Stack
- **Framework:** Expo SDK 58 (React Native + TypeScript)
- **Maps:** `@maplibre/maplibre-react-native` + OpenFreeMap (`positron` / `dark`)
- **Search & Routing:** OpenStreetMap Nominatim + OSRM (offline-safe fallback)
- **Geofencing:** Turf.js (`@turf/boolean-point-in-polygon`, `@turf/distance`, `@turf/circle`)
- **Background GPS & Lockscreen:** `expo-location`, `expo-task-manager`, `@notifee/react-native`
- **Native Earbud Detection:** Custom local Kotlin Expo Module (`modules/audio-route`)

## Quick Start (CachyOS / Arch Linux → Android)
```bash
git clone https://github.com/Marina-Mino/himpil.git
cd himpil
npm install

# Run unit tests & type check
npm test
npm run typecheck

# Generate Android native project and install on a USB-connected Android phone (or Waydroid/AVD)
npx expo prebuild --platform android --clean
npx expo run:android
```

Inside the app, **Settings → Demo ride mode** is enabled by default so you can test the full 15-second Cubao → Ayala ride, lockscreen notification, subtle nudges, and Earbud Safety Gate right at your desk.
