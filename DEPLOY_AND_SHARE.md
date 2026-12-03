# Deploy & Share Guide — Tsige Gebeya (Android + Web + Admin + API)

This guide walks you through putting **Tsige Gebeya** online 24/7 and building an installable **Android `.apk`** you can install on your own phone and share with friends via link or WhatsApp/Telegram.

---

## Step 1: Push Your Code to GitHub

Cloud hosts (Render) and EAS Build pull from or build cleanly from your project:

```powershell
git status
git add .
git commit -m "Prepare production deployment and mobile APK"
```

Create a new repository on GitHub (e.g. `tsige-gebeya`), then push `main`:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/tsige-gebeya.git
git branch -M main
git push -u origin main
```

---

## Step 2: Deploy API, Database, Web App & Admin 24/7 on Render

This repository includes a complete [`render.yaml`](./render.yaml) Blueprint.

1. Sign in at [render.com](https://render.com) with GitHub.
2. Click **New +** → **Blueprint** → select your `tsige-gebeya` repository.
3. Render automatically creates:
   - **`tsige-db`** (Managed PostgreSQL database)
   - **`tsige-api`** (Node.js API + Socket.IO + automatic Prisma migrations & seed)
   - **`tsige-web`** (Public Web Marketplace)
   - **`tsige-admin`** (Admin Dashboard)
4. Enter your Gemini `AI_API_KEY` when prompted (or leave placeholder if testing without AI).
5. After deploy finishes:
   - Copy your live **API URL** (for example `https://tsige-api.onrender.com`).
   - Verify health: open `https://tsige-api.onrender.com/api/v1/health` in your browser.
   - If Render gave `tsige-api` a different URL (e.g. `https://tsige-api-xxxx.onrender.com`), update `VITE_API_URL` in **`tsige-web`** and **`tsige-admin`** on Render to `https://<your-api-host>/api/v1` and click **Trigger Deploy**.

> **Share the Web App:** Send your friends the live `tsige-web` link (`https://tsige-web.onrender.com`).

---

## Step 3: Build & Install the Android `.apk` (and Share with Friends)

1. If your Render API URL differs from `https://tsige-api.onrender.com`, update `EXPO_PUBLIC_API_URL` under `"preview"` in [`apps/mobile/eas.json`](./apps/mobile/eas.json).
2. Log in to Expo EAS (one time) and start the Android `.apk` cloud build:

```powershell
cd apps/mobile
eas login
eas build --platform android --profile preview
```

3. Answer `Yes` if EAS asks to generate a new Android Keystore.
4. When the build completes (~10–15 min), EAS prints a **download link** and **QR code**:
   - **On your Android phone:** Scan the QR code or open the link → download the `.apk` → tap **Install** (allow "Install unknown apps" for your browser if Android asks).
   - **Share with friends:** Forward that exact EAS build link (or send the downloaded `TsigeGebeya.apk` file over Telegram / WhatsApp). Your friends install it directly without needing Expo Go, and it connects 24/7 to your cloud API!

---

## Optional: Quick Temporary Share (Without Cloud Hosting)

If you want friends to test while your PC is turned on using `ngrok`:

```powershell
# Terminal 1: Start database & API on your PC
pnpm dev:api

# Terminal 2: Expose port 4000 via HTTPS
ngrok http 4000
```

Copy the `https://xxxx.ngrok-free.app` URL, put `https://xxxx.ngrok-free.app/api/v1` into `EXPO_PUBLIC_API_URL` in `apps/mobile/eas.json`, and run `eas build --platform android --profile preview`. (Keep your PC and `ngrok` running while using this temporary URL.)
