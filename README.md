# ConnectChat

**ConnectChat** is a production-ready, real-time Android cloud messaging application built with **React Native**, **TypeScript**, **Expo Dev Client / Prebuild**, and **Firebase** (`com.aescion.connectchat`).

It works over **mobile data**, **Wi-Fi**, and when **Mobile B connects to Mobile A's mobile hotspot** — both devices communicate through Firebase cloud services over the internet.

---
srividhyavahini123@gmail.com
## 1. Project Overview

- **App Name**: ConnectChat
- **Android Package**: `com.aescion.connectchat`
- **Architecture**: Cloud-based internet messaging (NOT Bluetooth-only or local-network-only)
- **Authentication**: Firebase Phone Number OTP (India `+91` default)
- **Messaging**: Real-time 1-to-1 private chat with `sending`, `sent`, `delivered`, and `read` indicators, unread counters, cursor pagination, and offline write queuing
- **Security**: Strict Firestore & Storage rules, server-side Cloud Functions for user lookup, private chat creation, delivery/read receipts, push notifications, and account deletion

> **Important Security Note**: Transport is encrypted via TLS by Firebase. **End-to-end encryption (E2EE) is not implemented** in this version.

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React Native 0.76, TypeScript (strict), Expo SDK 52, Expo Router 4 |
| State & Forms | Zustand, Zod, React Hook Form |
| Firebase Native | `@react-native-firebase/{app,auth,firestore,functions,messaging,storage}` |
| Backend | Cloud Firestore, Firebase Auth, Cloud Functions (v2 / Node 20), FCM, Firebase Storage |
| Testing | Jest, `jest-expo`, React Native Testing Library, Firebase Emulator Suite (`@firebase/rules-unit-testing`) |
| Builds | Expo Prebuild, Gradle Wrapper, EAS Build (`development`, `preview`, `production`) |

---

## 3. Windows Development Setup (Inspected Environment)

The following tools were detected on this machine during initial inspection:

| Tool | Status | Location / Version |
|---|---|---|
| Node.js | Installed | `v24.14.1` |
| npm | Installed | `11.11.0` |
| Git | Installed | `2.53.0.windows.2` |
| EAS CLI | Installed | `eas-cli/26.0.0` |
| Firebase CLI | Installed | `firebase-tools` |
| Android Studio | Installed | `C:\Program Files\Android\Android Studio` |
| Java JDK (JBR) | Installed (not on PATH) | **OpenJDK 21.0.10** at `C:\Program Files\Android\Android Studio\jbr` |
| Android SDK | Installed (not on PATH) | `C:\Users\KARTHICK S\AppData\Local\Android\Sdk` (`android-36`, `build-tools 35.0.0`, `ndk 29.0.13846066`) |
| `JAVA_HOME` / `ANDROID_HOME` | **Not set** | Configure below |

---

## 4. JDK Installation & Environment Variables (Windows)

Expo SDK 52 / AGP 8.x requires **JDK 17 or JDK 21**. Android Studio's bundled **OpenJDK 21.0.10** (`jbr`) is already installed and compatible.

Configure User Environment Variables in PowerShell (or *System Properties → Environment Variables*):

```powershell
[Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Android\Android Studio\jbr", "User")
[Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
[Environment]::SetEnvironmentVariable("ANDROID_SDK_ROOT", "$env:LOCALAPPDATA\Android\Sdk", "User")
```

Add to your User `PATH`:
- `%JAVA_HOME%\bin`
- `%ANDROID_HOME%\platform-tools`
- `%ANDROID_HOME%\emulator`

Restart VS Code / PowerShell and verify:
```powershell
java -version
javac -version
adb version
```

---

## 5. Android Studio Configuration

1. Open **Android Studio** → **Settings → Languages & Frameworks → Android SDK**.
2. Confirm **Android 15 (API 35)** is installed (matches `compileSdkVersion: 35` and `targetSdkVersion: 35` in `app.json`).
3. Under **SDK Tools**, verify **Android SDK Build-Tools 35.0.0**, **Android SDK Platform-Tools**, and **Android SDK Command-line Tools**.

---

## 6. Environment Configuration

Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
Do **not** commit `.env`, `google-services.json`, or any service account JSON keys.

---

## 7. React Native Project Setup

Install app dependencies and Cloud Functions dependencies:
```powershell
npm install
npm --prefix functions install
```

---

## 8. Firebase Project Creation

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Create a project named **ConnectChat** (e.g., `connectchat-prod`).
3. Upgrade to the **Blaze (pay-as-you-go)** plan if deploying Cloud Functions (required for outbound FCM and Node 20 functions).

---

## 9. Firebase Android App Registration

1. In Project Settings → **Your apps** → add an **Android** app.
2. Package name: `com.aescion.connectchat`
3. Add **SHA-1** and **SHA-256** fingerprints for both debug and release/EAS signing keys.
   - Local debug SHA: `keytool -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" -alias androiddebugkey -storepass android -keypass android`
   - EAS signing SHA: `eas credentials --platform android`

---

## 10. `google-services.json` Setup

1. Download `google-services.json` from Firebase Console.
2. Place it at the project root: `e:\Karthick\Mobile_app\google-services.json` (git-ignored).
3. See `google-services.json.template` for the expected structure.

---

## 11. Phone OTP Configuration

1. Firebase Console → **Authentication → Sign-in method → Phone** → **Enable**.
2. Under **Settings → SMS region policy**, allow India (`+91`) and any other countries you support.
3. For development without SMS cost, add **Phone numbers for testing**, e.g.:
   - `+91 90000 00001` → code `123456`
   - `+91 90000 00002` → code `654321`
4. **SMS OTP limitations**: SMS delivery can be delayed by carriers, is subject to Firebase daily quotas, and requires Google Play Services / SHA-1/SHA-256 verification on physical devices.

---

## 12. Firestore Database & Storage Setup

1. Create **Cloud Firestore** in Production mode (region e.g. `asia-south1` or `us-central1`).
2. Create **Firebase Storage** bucket.
3. Ensure `EXPO_PUBLIC_FIREBASE_REGION` matches your Cloud Functions region.

---

## 13. Deploy Security Rules & Indexes

```powershell
firebase login
firebase use <YOUR_FIREBASE_PROJECT_ID>
firebase deploy --config firebase/firebase.json --only firestore:rules,firestore:indexes,storage
```

---

## 14. Deploy Cloud Functions

```powershell
npm --prefix functions run build
firebase deploy --config firebase/firebase.json --only functions
```

Deployed functions:
- `onMessageCreated` — increments recipient `unreadCount`, sends FCM push (excluding sender), honors privacy previews, cleans invalid tokens, deduplicates triggers.
- `createPrivateChat` — idempotent 1-to-1 private chat creation preventing duplicate conversations.
- `markMessagesDelivered` — server-validated delivery acknowledgement.
- `markMessagesRead` — server-validated read receipt + unread reset.
- `lookupUsers` — protected phone-number and display-name prefix lookup (no public user directory).
- `deleteUserAccount` — cleans tokens, profile doc, avatar, and Firebase Auth user.

---

## 15. FCM Setup

- Android notification channel: `connectchat_messages` (`Messages`, high importance).
- On Android 13+, runtime `POST_NOTIFICATIONS` permission is requested gracefully.
- Foreground messages show an in-app toast banner; tapping navigates directly to `/chat/[chatId]`.
- Background/terminated messages show a system notification; tapping opens the right conversation without duplicate navigation.

---

## 16. Local Development Commands

```powershell
npm run typecheck        # TypeScript strict check
npm run lint             # ESLint
npm test                 # Unit & store tests
npm run test:rules       # Firestore security rules tests (Emulator Suite)
npm run functions:build  # Build Cloud Functions TypeScript
npm run prebuild         # Generate native android/ project
npm run android          # Build & launch dev client on connected device/emulator
```

---

## 17. Testing Instructions (Two Physical Android Phones)

1. Install ConnectChat APK on **Mobile A** and **Mobile B**.
2. Register two different phone numbers (or Firebase test phone numbers) and verify OTP.
3. Complete profiles on both devices.
4. Search for the other user on **Contacts** and start a private chat.
5. Send messages A → B and B → A; verify `sent` (single tick), `delivered` (double tick), and `read` (blue double tick).
6. Background or force-close Mobile B and verify push notification delivery & tap navigation.
7. **Hotspot Test**: Enable Mobile Hotspot on **Mobile A** (with mobile data ON). Connect **Mobile B** to Mobile A's hotspot Wi-Fi. Exchange messages in both directions.
8. **Offline Test**: Disable internet temporarily, send a message (shows `Sending...`), restore internet, and verify automatic sync without duplicates.
9. Verify invalid OTP error handling, restart persistence, and unauthorized access denial via `npm run test:rules`.

---

## 18. APK Generation Instructions

Build an installable Android preview APK via **EAS Build**:
```powershell
eas login
eas init
eas build --platform android --profile preview
```
For Play Store signed AAB:
```powershell
eas build --platform android --profile production
```

---

## 19. Installation Instructions

1. Download the `.apk` artifact from the EAS build link onto Mobile A and Mobile B.
2. Enable **Install unknown apps** if prompted.
3. Install and open **ConnectChat**.

---

## 20. Troubleshooting Guide

- **`auth/app-not-authorized`**: Add your debug/release/EAS SHA-1 and SHA-256 fingerprints to Firebase Console and re-download `google-services.json`.
- **OTP not received**: Verify SMS region policy includes `+91`, confirm Blaze/quota status, or use Firebase test phone numbers during development.
- **`JAVA_HOME` / `adb` not found**: Set `JAVA_HOME`, `ANDROID_HOME`, and update `PATH` (Section 4), then restart your terminal.
- **No push notifications**: Ensure `POST_NOTIFICATIONS` is allowed on Android 13+, Cloud Functions are deployed, and Google Play Services is active.
- **Emulator rules test fails**: Ensure Java is on PATH and run `npm run test:rules`.
