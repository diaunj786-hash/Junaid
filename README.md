# PTCL KnockTrace: Field Sales Tracking, Visit Verification, Forms and Diary

Enterprise field operations management system designed for **Pakistan Telecommunication Company Limited (PTCL)** door-to-door sales teams. It empowers Salesmen with GPS tracking, camera-only visit verification, photo fingerprinting (dHash), digital customer diaries, and verification forms, while providing Managers and Admins with real-time team location maps, fraud review queues, and organizational controls.

---

## 🚀 Key Features

1. **Three Dedicated Role Portals**:
   - **Salesman Portal**: Clock in/out, automatic GPS breadcrumb tracking, standardized customer check (Repeater / New), camera-only visit verification with 800px compression and dHash, digital diary with Excel/CSV import/export, and offline-capable 5-step application verification form with IndexedDB auto-save.
   - **Manager Portal**: Live Leaflet team map (Active / Silent / Offline status), route replay with gap analysis, fraud review queue (photo comparison, GPS trail divergence, score breakdown), team performance KPI tables, account approvals, and team diary summary.
   - **Admin Portal**: Enterprise-wide analytics, role assignments, team & zone geofencing (center + radius), PTCL Flash Fiber package management, configurable fraud rule points & thresholds (Green <30, Amber 30–59, Red 60+), system settings, and an immutable audit log.

2. **Tamper-Resistant Fraud Engine**:
   - In-browser **dHash (64-bit difference hash)** computed via HTML5 Canvas on 800px resized photos to catch duplicate or recycled photos across visits (Hamming distance $\le 5$ bits).
   - In-app camera ONLY (no gallery picker allowed) to ensure live photo authenticity.
   - Trail-distance verification against device GPS breadcrumbs.
   - Speed calculation between consecutive visits (flags velocity $> 60\text{ km/h}$).
   - Mock location provider flag detection and poor GPS accuracy penalties.
   - Optional Gemini AI vision hint for screen-recaptures or synthetic images.

3. **Offline-First & Resilience**:
   - IndexedDB (`idb`) persists visit drafts, application forms, and unsent records even if the browser crashes or connectivity drops.
   - Automatic unique UUID generated upon opening any form prevents double-submits.

---

## ⚠️ Honest Limits (Web Applications vs. Native Android)

| Feature | KnockTrace Web PWA | Native Android (Flutter/Kotlin) |
| :--- | :--- | :--- |
| **Foreground GPS Tracking** | ✅ High accuracy ($\le 10\text{m}$) while tab is open | ✅ Continuous |
| **Phone Locked / Screen Off** | ⚠️ Browsers throttle or pause JavaScript execution to conserve battery. Points may lag until phone is unlocked. | ✅ Background foreground-service runs 24/7 with wakelock. |
| **Browser Closed** | ❌ Web apps cannot run background threads without push wakes. | ✅ System service continues sending breadcrumbs. |
| **Hardware GPS Force-On** | ❌ Browser security prevents enabling location toggle automatically. | ⚠️ Android Location Settings API can prompt system dialog. |
| **Camera Enforcement** | ✅ Enforces HTML5 media stream and direct camera capture; gallery picker disabled. | ✅ Native CameraX API ensures camera origin. |

**KnockTrace Mitigation**: KnockTrace continuously measures time since last received breadcrumb. If a salesman's phone locks or loses GPS for over 5 minutes (configurable), the Manager's live map immediately flags them as **Silent** or **Offline** and issues a proactive alert.

---

## 🛠️ Supabase Setup & Deployment

KnockTrace includes a complete Demo Mode with realistic PTCL data, but connects directly to your live Supabase instance with Row Level Security:

### 1. Run Schema Migration
1. Go to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Open the **SQL Editor** and paste the contents of `supabase/schema.sql`.
3. Click **Run**. This provisions all tables, indexes, RLS policies, default fraud rules, and system settings.

### 2. Configure Storage Bucket
1. Under **Storage**, create a private bucket named `visit-photos` and another named `application-docs`.
2. Ensure public access is disabled; the application requests short-lived signed URLs.

### 3. Environment Variables
In your local environment or AI Studio secrets:
```bash
VITE_SUPABASE_URL="https://your-supabase-project.supabase.co"
VITE_SUPABASE_ANON_KEY="your-anon-public-key"
# Optional Gemini API key for photo analysis hints
GEMINI_API_KEY="your-gemini-key"
```

### 4. First Admin Setup Code
To bootstrap the very first Admin account securely without hardcoding passwords, use the one-time bootstrap setup button on the Admin login screen with code:
```
PTCL-ADMIN-FIRST-SETUP-2026
```
After the first Admin is created, all subsequent Manager and Admin registrations require manual approval by an existing Admin in the User Management tab.
