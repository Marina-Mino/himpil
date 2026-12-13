# Himpil — Commuter Geofence Alarm v1 Specification (`SPEC.md`)

> **App Name:** `Himpil`
> **Platform:** Android (Expo / React Native — Local Dev Build)
> **Design Language:** Clean pure-white (`#FFFFFF`) editorial UI modeled on Inspo #2 — generous whitespace, borderless soft-shadow cards, deep navy-slate (`#1B2536`) ink, `#58C456` leaf-green glow CTAs, Plus Jakarta Sans typography, **zero uppercase tracked labels**, and **zero filler text**. Supports live Light/Dark themes and Colorblind palettes.
> **Budget:** $0 (100% free APIs, open-source maps, local Gradle builds on CachyOS)

---

## 1. Screen Architecture (7 Views)

1. **Splash Transition:** Clean Himpil logo on pure canvas that animates smoothly downward to reveal the Dashboard.
2. **Dashboard (`Home` tab):**
   - Full clean map centered on current location.
   - Idle state: current location card + leaf-green **`Start Trip`** button (opens Map & Alarm setup).
   - Active trip state: compact trip status card (destination, ETA, distance, alert type) + **`Stop`** button.
   - 4-tab bottom navigation bar (`Home`, `My Stops`, `Alarms`, `Settings`) — automatically hidden on full-map screens (`Map & Alarm` and `On the Trip`).
3. **Map & Alarm Setup:**
   - Full-height Positron map with top search bar (Nominatim OSM) + **draggable bottom sheet** (drag down to expand the map view).
   - Location name + **Favorite / Save icon** right beside it (saves location, zone, and alert config to **My Stops**).
   - **Circle Zone:** Radius slider (`100m – 2km`) + **`On Entry` / `On Exit`** trigger toggle.
   - **Polygon Zone:** `Undo` / `Reset` + explicit **vertex selection indicator** (tap empty map to add point; tap an existing vertex to highlight & drag/reposition or delete that exact point).
   - Alert Type (`Notify` | `Vibrate` | `Alarm`), **`Play on:` toggle** (`Earphones` ↔ `Speaker`, triggering `"Allow Phone Speaker Alarm?"` confirmation modal when switching to Speaker), and **Subtle Nudge** popup (`Off`, or **multi-select** `1–5 min` colored green).
   - Primary CTA: **`Start →`** launches **On the Trip**.
4. **On the Trip & Wake Screen:**
   - Full-view map with drawn zone + route + live puck.
   - Clean compact bottom info sheet (destination, ETA, distance, progress ring) + **`Stop`** button (zero debug buttons or filler copy).
   - Minimal Wake overlay on arrival with **Slide to stop** gesture (no fluff text, no uppercase tracked labels).
5. **My Stops (`My Stops` tab):**
   - **`Create New Stop`** card at top.
   - Saved stop cards displaying location name, drawn zone summary, alarm type, subtle nudge times, `Play on` route, green **`Start`** button, and **Edit** icon.
6. **Alarms (`Alarms` tab):**
   - **Notify:** Visual notification style previews (Banner / Lockscreen Live Card / Minimal Pill).
   - **Vibrate:** Duration selector + **Alarm-style slide to stop** toggle.
   - **Alarm:** 5 selectable alarm sounds with **`Test`** playback button, **Volume** slider, **Earphone Disconnect behavior** (vibrate fallback / warn & stay silent / soft speaker), gradual fade-in, and auto-vibrate toggles.
7. **Settings (`Settings` tab):**
   - Live **Theme** (`Light` / `Dark` / `System`)
   - Live **Language** (`English` / `Tagalog`)
   - Live **Distance Units** (`Metric km/m` / `Imperial mi/ft`)
   - Live **Colorblind Mode** (`Off` / `Deuteranopia & Protanopia` / `Tritanopia`)
   - **Demo Ride Mode** toggle (runs the 15-second Cubao → Ayala simulator on `Start →` without cluttering the live trip UI)
   - Keep screen awake during trip toggle.

---

## 2. Core Native & Offline Engine ($0 Stack)
- **Maps:** `@maplibre/maplibre-react-native` + OpenFreeMap Positron (light) & Dark styles.
- **Geofencing & ETA:** Offline Turf.js (`@turf/boolean-point-in-polygon`, `@turf/distance`, `@turf/circle`) supporting both `entry` and `exit` triggers, plus multi-threshold pre-arrival tracking (`1–5 min`) and optional OSRM route preview.
- **Background Tracking & Lockscreen:** `expo-location` + `expo-task-manager` + `@notifee/react-native` Ongoing Foreground Notification with live ETA, distance, progress bar, and `Stop` action.
- **Earbud Safety Gate:** Local Kotlin Expo Module (`modules/audio-route`) reading Android `AudioManager` wired/USB/Bluetooth output devices + live `AudioDeviceCallback`.
- **Persistence:** `@react-native-async-storage/async-storage` for saved stops, alarm preferences, and app settings.
