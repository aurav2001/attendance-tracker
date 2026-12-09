# TrackDesk Pro — Field Employee Attendance & GPS Tracking Web System

A client-ready workforce attendance and live GPS tracking web system built with **React (Vite + Tailwind CSS + Leaflet.js)** and **Node.js Express**.

Supports both **office check-ins** (with headquarters geofence verification) and **field staff tracking** (contact person name, phone, address, customer location, live GPS checkpoints, daily route trails, and end-of-shift clock-out + logout).

---

## 🎯 Core Features & Capabilities

- **Roles & Permissions:**
  - **Employee:** Clock in (`In Office` or `On Field`), enter customer contact name, phone, address, and destination, log field stops throughout the day, view personal attendance logs, and **Clock Out** or **Clock Out & Logout** when work is over.
  - **Admin:** Live Field & Office Map across all staff, full attendance logs & CSV/PDF reports, staff directory management (`Employee` or `Admin`), and headquarters geofence & shift policy settings.

- **Mandatory Geolocation on Login & Punch-In (High Accuracy):**
  - When a field support employee logs in or clicks "Punch In / Clock In", high-accuracy HTML5 Geolocation (`enableHighAccuracy: true`, `maximumAge: 0`) is triggered.
  - Shows active loading state: *"Detecting GPS Location (High Accuracy)..."*.
  - **Strict Blocking**: If GPS permission is denied or location services are turned off, the login/punch-in is strictly blocked with a clear, actionable error message.
  - Single request payload: Credentials + Latitude + Longitude + Device User-Agent sent together to the backend.
  - Office / Admin login mode allows desk login while still tracking GPS if available.
  - **Insecure HTTP Detection**: Displays an informative warning on mobile devices if the site is served over insecure HTTP, explaining why mobile browsers restrict geolocation APIs.

- **Automated Reverse Geocoding (Address Resolution):**
  - Automatically converts latitude and longitude into human-readable street/area addresses via the **OpenStreetMap Nominatim API**.
  - Handles network timeouts and rate-limiting gracefully with coordinate fallbacks.
  - Stores resolved street addresses directly in the attendance records.

- **Admin Dashboard & Attendance Reports:**
  - Filter logs by **Date Range (From / To)**, **Employee**, **Work Mode (Field / Office)**, and **Status**.
  - **"View on Map"** modal on every attendance record: Opens an interactive Leaflet.js popup showing the employee's exact punch-in location (Green pin), field stops (Blue pins), and punch-out location (Red pin) connected with route polylines.
  - Export filtered attendance logs to **CSV / Excel** with UTF-8 BOM encoding.

- **Security & Edge Cases:**
  - Secure password hashing with bcrypt.
  - Prevention of duplicate punch-ins on the same day without clocking out first.
  - Responsive mobile-first layout designed for field smartphone browsers.
  - `schema.sql` included for MySQL deployments alongside the zero-config SQLite backend.

---

## 🚀 Running the Project Locally

### 1. Prerequisites
- **Node.js** (v22.5.0 or higher, e.g. Node 22 LTS or Node 26 — required for zero-config built-in `node:sqlite`)
- **npm**

### 2. Install Dependencies
In the project root, run:
```bash
npm run install:all
```
*(Or simply `npm install` — the automated postinstall script will install dependencies for both client and server).*

### 3. Start Development Servers
```bash
npm run dev
```
- **Web App (Vite React):** [http://localhost:5173](http://localhost:5173)
- **API Server (Express):** [http://localhost:4000](http://localhost:4000)

> **💡 Troubleshooting 500 Error on Another Machine:**
> - **Node.js Version:** Run `node -v`. If you are on Node 18 or 20, update to Node.js LTS (v22+) from [nodejs.org](https://nodejs.org/).
> - **Missing Dependencies:** Run `npm run install:all` to ensure server and client modules are installed.
> - **Database Seed:** The database seeds automatically on first launch. To manually re-seed, run `npm run seed`. Default password for all demo accounts is `Password123!`.

---

## ☁️ Deploy on Vercel with MongoDB Atlas

This project is configured for a Vercel frontend/serverless deployment. The database is MongoDB Atlas, not a local SQLite or server file.

### 1. Create the MongoDB database

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with a strong password.
3. In **Network Access**, allow `0.0.0.0/0` for Vercel serverless connections.
4. In **Database > Connect > Drivers**, copy the connection string. It will look like:
   ```text
   mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net
   ```

### 2. Push the project to GitHub

The repository must contain the project files including `vercel.json`, `api/index.js`, `client/`, and `server/`.

### 3. Import it into Vercel

1. Open [Vercel](https://vercel.com) and choose **Add New > Project**.
2. Import the GitHub repository.
3. Keep the framework preset as **Other**.
4. Do not set a custom root directory.
5. Deploy after adding the environment variables below.

### 4. Add Vercel environment variables

In **Vercel Project > Settings > Environment Variables**, add:

| Variable | Example / purpose |
| :--- | :--- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | `trackdesk` |
| `JWT_SECRET` | Long random production secret |
| `ORG_NAME` | Your organisation name |
| `OFFICE_NAME` | Your office or headquarters name |
| `OFFICE_LAT` | Office latitude |
| `OFFICE_LNG` | Office longitude |
| `OFFICE_RADIUS_M` | Allowed geofence radius in metres |
| `SHIFT_START_TIME` | `09:30` |
| `GRACE_MINUTES` | `15` |
| `APP_TIMEZONE` | Optional. Timezone for "today" and late marking (default `Asia/Kolkata`) |

Apply these variables to Production, Preview, and Development, then redeploy.

### 5. Verify the cloud deployment

Open:

```text
https://YOUR-PROJECT.vercel.app/api/health
```

A working deployment returns:

```json
{"ok":true,"service":"trackdesk-api","db":"mongodb"}
```

The app URL is:

```text
https://YOUR-PROJECT.vercel.app
```

Because it uses `https://`, employee smartphone browsers can allow high-accuracy GPS access. Do not store `MONGODB_URI`, `JWT_SECRET`, or database passwords in a GitHub file.

## 📱 Testing on Mobile Devices (HTTPS / Localhost Note)

Modern mobile browsers (Chrome on Android, Safari on iOS) **strictly restrict** the HTML5 Geolocation API (`navigator.geolocation`) to secure origins:
- `https://...` (Valid SSL certificate)
- `http://localhost` or `http://127.0.0.1`

### How to test on your phone:
1. **Via USB Port Forwarding (Chrome DevTools):**
   - Connect phone via USB cable and enable USB Debugging.
   - In desktop Chrome, open `chrome://inspect/#devices`.
   - Forward phone port `5173` to `localhost:5173`.
   - On phone browser, open `http://localhost:5173` (treated as secure origin by Android).

2. **Via Cloudflare Tunnel / Ngrok (Recommended for Field Staff):**
   ```bash
   npx cloudflare/cloudflared tunnel --url http://localhost:5173
   # OR
   npx ngrok http 5173
   ```
   Open the generated `https://xxxx.trycloudflare.com` URL on any mobile browser.

---

## 👥 Demo Accounts (Password: `Password123!`)

| Role | Name | Email | GPS Policy |
| :--- | :--- | :--- | :--- |
| **Field Support** | Rohan Kapoor | `field@meridian.demo` | **Strict GPS Mandatory** (Blocks without GPS) |
| **General Employee** | Rohan Kapoor | `employee@meridian.demo` | Field & Customer Visits |
| **Site Technician** | Ananya Verma | `office@meridian.demo` | Office / Field Staff |
| **Admin Director** | Aarav Mehta | `admin@meridian.demo` | All Access & Admin Map Modal |
