# 🚌 School Bus Tracker

A production-grade React Native (CLI, **no Expo**) app for live school-bus tracking with three roles — **Parent**, **Driver**, and **School Admin** — backed by Firebase.

- **Parents** track their child's bus live on a map, see ETAs, get pickup/drop notifications, and review attendance history.
- **Drivers** run morning/evening trips with background GPS sharing, mark attendance (manual + QR scan), and trigger SOS.
- **Admins** manage routes/stops/buses/students/drivers, watch the whole fleet live, resolve SOS alerts, and pull reports.

---

## Tech stack

| Area | Library |
| --- | --- |
| Navigation | React Navigation v6 (native-stack + bottom-tabs) |
| State | Zustand |
| Backend | Firebase (`@react-native-firebase/*`: app, auth, firestore, messaging, storage) |
| Maps | `react-native-maps` (Google provider) |
| Location | `@react-native-community/geolocation`, `react-native-permissions`, `react-native-background-geolocation` (driver) |
| Notifications | `@react-native-firebase/messaging` + `@notifee/react-native` |
| UI | `react-native-paper`, `react-native-vector-icons` |
| Bottom sheet | `@gorhom/bottom-sheet` (+ reanimated, gesture-handler) |
| Toast | `react-native-toast-message` |
| Storage | `@react-native-async-storage/async-storage` |
| Charts | `react-native-gifted-charts` |
| QR | `react-native-vision-camera` (scan) + `react-native-qrcode-svg` (display) |

### Substitutions from the original spec (and why)

- **`react-native-camera` → `react-native-vision-camera`.** `react-native-camera` is deprecated and does not build against RN 0.85 / new architecture. Vision Camera is the maintained successor; QR scanning lives in [src/components/shared/QRScannerModal.tsx](src/components/shared/QRScannerModal.tsx).
- **`react-native-calling` → `Linking` (`tel:` / `telprompt:`).** There is no maintained `react-native-calling` package; direct calls use the built-in `Linking` API (see [sosService.callEmergency](src/services/sosService.ts) and the "Call driver" buttons). This also matches the SOS calling approach in the original spec.

### All libraries pinned to latest (June 2026)

Every third-party library is on its **latest** release. `react`, `react-native`, and the `@react-native/*` build tooling are intentionally **kept at the project's RN 0.85.3 version** — bumping the RN core requires matching native-template changes and is a separate, deliberate upgrade. Notable majors and the code changes they required:

| Library | Version | What changed in our code |
| --- | --- | --- |
| React Navigation | v7 | Compatible APIs — no code change |
| `@react-native-firebase/*` | v24 | Namespaced API still works; `DocumentSnapshot.exists` is a **method** again → `doc.exists()` |
| `react-native-reanimated` | v4 | Requires **`react-native-worklets`** + its babel plugin (`react-native-worklets/plugin`, added to [babel.config.js](babel.config.js)). New-Arch only (already enabled) |
| `react-native-vision-camera` | v5 | Nitro rewrite — `useCodeScanner` removed → scanning now uses **`useObjectOutput({ types: ['qr'] })`** + `isScannedCode()` with the `<Camera outputs={[...]} />` prop |
| `react-native-background-geolocation` | v5 | Config regrouped into nested `geolocation` / `app` / `logger` blocks; constants are now enums (`DesiredAccuracy.High`, `LogLevel.Off`) |
| `react-native-gesture-handler` | v3 | Compatible — `GestureHandlerRootView` unchanged |

> After pulling these, run `cd ios && bundle exec pod install` again so the new native modules (incl. Worklets) link.

---

## Project structure

```text
src/
  components/ui/        Button, Input, Badge, Card, Skeleton, Avatar, Screen, EmptyState
  components/shared/    BusMarker, StopMarker, RoutePolyline, ETACard, StudentCard,
                        AttendanceCard, SOSButton, NotificationItem, QRScannerModal
  constants/            colors, config, mapStyles, theme
  hooks/                useLiveTracking, useRoute, useETA, useAttendance, useNotifications
  navigation/           RootNavigator, AuthNavigator, ParentTabs, DriverTabs, AdminTabs
  screens/auth/         Splash, Login, OTPVerify, RoleSelect
  screens/parent/       Home, LiveTracking, AttendanceHistory, Notifications, Profile, Children
  screens/driver/       Home, ActiveRoute, AttendanceMark, SOS, Profile
  screens/admin/        Dashboard, ManageRoutes, AddEditRoute, ManageDrivers,
                        ManageStudents, AssignBus, LiveFleet, Reports
  services/             firebase, authService, trackingService, attendanceService,
                        routeService, studentService, busService, notificationService,
                        sosService, etaService
  store/                authStore, trackingStore, attendanceStore, notificationStore
  types/                index.ts  (all Firestore models + navigation param lists)
  utils/                formatTime, formatDate, calculateETA, distanceHelpers, permissions
functions/              Firebase Cloud Functions (6) + tsconfig + package.json
firestore.rules         Role-aware security rules
firestore.indexes.json  Composite + collection-group indexes
firebase.json           Firestore + Functions + emulator config
```

---

## Setup

### 1. Install JS deps

```sh
npm install --legacy-peer-deps   # React 19 peers on some libs
```

### 2. Firebase project

1. Create a Firebase project, then add an **Android app** (`com.schoolbustracker`) and an **iOS app**.
2. Enable **Phone** and **Email/Password** sign-in (Authentication → Sign-in method).
3. Create a **Cloud Firestore** database.
4. Download config files:
   - `google-services.json` → `android/app/google-services.json`
   - `GoogleService-Info.plist` → add to the iOS target in Xcode (`ios/SchoolBusTracker/`)
5. Deploy rules, indexes and functions:
   ```sh
   npm --prefix functions install
   firebase deploy --only firestore:rules,firestore:indexes,functions
   ```

### 3. Google Maps API key

Enable **Maps SDK for Android**, **Maps SDK for iOS**, and **Directions API**, then set the key in **three** places:

- `android/app/src/main/AndroidManifest.xml` → `com.google.android.geo.API_KEY`
- `ios/SchoolBusTracker/AppDelegate.swift` → `GMSServices.provideAPIKey(...)`
- `src/constants/config.ts` → `googleMapsApiKey` (used by the Directions API call in `routeService`)

> For iOS Google Maps you must also add the `GoogleMaps` pod. See `react-native-maps` iOS install docs; then `cd ios && bundle exec pod install`.

### 4. iOS native

```sh
bundle install                 # first time only
cd ios && bundle exec pod install && cd ..
```

`Info.plist` already declares the location/camera usage strings, background modes (`location`, `fetch`, `remote-notification`) and the vector-icon fonts.

### 5. Background geolocation (driver)

`react-native-background-geolocation` (Transistorsoft) is a licensed library — follow its install guide for the Android Gradle config and the iOS license setup. The foreground service permissions are already in the manifest.

### 6. Run

```sh
npm start            # Metro
npm run android      # or: npm run ios
npm run typecheck    # tsc --noEmit
```

---

## Firestore data model

Collections: `users`, `schools`, `students`, `buses`, `routes` (+ `routes/{id}/stops` sub-collection), `attendance/{date}/records`, `sos`, `notifications`. Full TypeScript shapes live in [src/types/index.ts](src/types/index.ts).

### How real-time tracking works

- **Driver** taps *Start Trip* → `react-native-background-geolocation` streams fixes → `trackingService` writes `buses/{busId}` (`currentLat/Lng/heading/speed/lastUpdated`) every few seconds, even in the background (foreground service).
- **Parent/Admin** subscribe to `buses/{busId}` (or the whole fleet) via Firestore `onSnapshot` → the animated `BusMarker` rotates to the heading and the map auto-pans. Stale data (>60s) shows a "Last seen X min ago" banner.
- **ETA** is computed client-side from haversine distance ÷ effective speed ([calculateETA](src/utils/calculateETA.ts)).

---

## Cloud Functions (`functions/`)

| Function | Trigger | Purpose |
| --- | --- | --- |
| `onAttendanceUpdate` | `attendance/{date}/records/{id}` write | Notify parent on pickup/drop status change |
| `onSOSCreated` | `sos/{id}` create | Push to **all** school admins instantly |
| `onBusUpdated` | `buses/{id}` update | Trip-started → notify route parents; trip-ended → attendance summary |
| `onBusDelayed` | scheduled (10 min) | Detect schedule overrun, notify parents |
| `scheduledAttendanceReset` | cron `0 0 * * *` (IST) | Seed daily `pending` attendance records |

> `onTripStarted` and `onTripEnded` from the spec are implemented inside the single `onBusUpdated` trigger (one write fans out to both cases) to avoid double-triggering on the same document update.

---

## Notes & next steps

- **Auth/sign-up:** First-time phone users land on `RoleSelect` to create their profile. In production, admins normally pre-create driver/parent/student records; placeholder parent/driver docs are created by the admin screens and later linked to a real auth uid on first sign-in.
- **PDF/CSV export** (attendance & reports) builds the data in-memory and currently surfaces a toast — wire up `react-native-share` + a file/pdf module to persist/share.
- **CSV bulk student import** is stubbed with a toast — add a document picker to parse the file.
- **Delay analytics** in Admin → Reports is scaffolded; populate it from the `onBusDelayed` output / recorded stop arrival times.
- A few screens show harmless `react-native/no-raw-text` lint **warnings** on ternary string comparisons inside `<Text>` — these are false positives.
