# Rayhan Calendar

A native Expo Android client for managing the shared calendar behind [rayhan354.dev](https://www.rayhan354.dev/calendar).

## Usage

Install dependencies and start the development client:

```bash
npm install
npx expo start --lan
```

Open the QR code with Expo Go, or build an Android APK with EAS:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

The app connects to the existing HTTPS calendar API. Enter the calendar password only in the app at runtime; no password, token, database credential, or session file is included in this repository.

## Before building

```bash
npx tsc --noEmit
npx expo-doctor
npx expo export --platform android
```

The Android package is `dev.rayhan354.calendar`. The supplied `354` artwork is used for the icon and splash screen.
