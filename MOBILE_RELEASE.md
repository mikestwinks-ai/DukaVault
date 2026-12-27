# DukaVault — Google Play (APK/AAB) & App Store (iOS) Build Guide

DukaVault is wrapped with **Capacitor** (`appId: com.dukavault.app`, `webDir: dist`). By default, the compiled web bundle lives **inside** the native app so the shop opens instantaneously with zero internet during power cuts, while syncing to your deployed backend whenever connectivity returns.

## 1. Sync Backend URL for Native Builds

Before generating a production mobile bundle, set `VITE_API_BASE_URL` to your deployed DukaVault HTTPS URL so Cloud SQL sync requests leave the device WebView and hit your Express API. Set `VITE_PUBLIC_WEB_URL` to the public web origin used in customer catalog links:

```bash
VITE_API_BASE_URL=https://your-deployed-app-url.run.app \
VITE_PUBLIC_WEB_URL=https://your-public-web-app.example \
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com \
npm run cap:build
```

Email/Password sign-in and password reset require the Email/Password provider to be enabled in Firebase Authentication. Google Sign-In on native builds additionally requires a configured Google OAuth client ID and the app's Android SHA-1/SHA-256 fingerprints (or iOS bundle ID). Google sign-in uses the native Capacitor plugin on devices and redirect auth on web.

The current iOS target uses Swift Package Manager; Codetrix Google Auth does not provide a `Package.swift`, so Capacitor sync warns that its iOS native implementation is not registered. Android native Google Sign-In is registered; enabling it on iOS requires adding the plugin through CocoaPods or moving to an SPM-compatible plugin release.

Public catalogs are read from Firestore without visitor authentication. Enable Firestore and deploy the repository rules before publishing links:

```bash
firebase deploy --only firestore:rules --project YOUR_FIREBASE_PROJECT_ID
```

Only shop name, location, tagline, WhatsApp number, categories, and public product fields are published. Product cost, sales, customer credits, and owner email are not part of the public catalog.

> **Optional live-hosted mode:** If you prefer Capacitor to load the live hosted site directly instead of bundling `dist/` inside the binary, pass `CAP_SERVER_URL=https://your-deployed-app-url.run.app npx cap sync`.

In the **Firebase Console → Authentication → Settings → Authorized domains**, ensure your deployed domain and `localhost` are authorized. For native Google Sign-In on Android/iOS production builds, register your Android SHA-1/SHA-256 fingerprints and iOS bundle ID (`com.dukavault.app`).

## 2. Build Android APK / AAB (Google Play)

Requires **Android Studio** (with JDK 17+ and Android SDK) on your local machine or CI runner:

```bash
npm run cap:build
npm run cap:android
```

In Android Studio:
- **Debug APK (sideload testing):** `Build → Build Bundle(s) / APK(s) → Build APK(s)`
- **Signed AAB (Google Play):** `Build → Generate Signed Bundle / APK… → Android App Bundle`, choose or create your upload keystore, and upload the generated `.aab` to **Google Play Console**.

## 3. Build iOS App (TestFlight & App Store)

Requires **macOS with Xcode** and CocoaPods:

```bash
npm run cap:build
npm run cap:ios
```

In Xcode:
1. Select the **App** target → **Signing & Capabilities**, choose your Apple Developer Team, and confirm Bundle Identifier `com.dukavault.app`.
2. Select **Any iOS Device (arm64)** as the build destination.
3. Run **Product → Archive**, then **Distribute App → App Store Connect** to publish to TestFlight or the App Store.

## 4. Re-syncing After Web Changes

Whenever you update the React UI or assets:

```bash
npm run cap:build
```
