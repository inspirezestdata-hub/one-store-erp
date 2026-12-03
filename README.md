# one-store-erp

One Store mobile ERP application built with Expo, React Native, Expo Router, and Firebase (Authentication, Cloud Firestore, and Cloud Storage).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` from `.env.example` and fill in your Firebase Web App credentials:
   ```bash
   cp .env.example .env.local
   ```
3. Start the Expo development server:
   ```bash
   npx expo start
   ```

## Scripts

- `npm run lint` (`npx expo lint`) — run ESLint checks
- `npm run typecheck` (`npx tsc --noEmit`) — run TypeScript type checking
- `npx expo-doctor` — check Expo SDK compatibility

## EAS Build (Android Preview APK)

```bash
npx eas-cli@latest build --platform android --profile preview
```
