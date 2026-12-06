# CivicProof AI

**Tagline:** *"From Civic Complaints to Verified Action."*

CivicProof AI is a full-stack civic intelligence and accountability platform that converts unstructured citizen infrastructure complaints into analyzed, deduplicated, prioritized, and human-verified repairs.

---

## Key Capabilities

- **Multimodal AI Triage (`backend/src/services/aiService.js`)**: Uses Google Gemini (`gemini-2.5-flash`) with strict JSON schema parsing for image + text classification, severity estimation, concise explanation, duplicate assistance, and before/after repair consistency checks—plus a deterministic rule-based fallback when no API key is configured. All AI outputs are clearly labeled as automated estimates.
- **Duplicate Detection Engine (`backend/src/services/duplicateService.js`)**: Scores potential duplicate complaints using Haversine geospatial proximity, category alignment, tokenized Jaccard + Cosine TF + bigram text similarity, and image characteristic fingerprinting. Uncertain matches are never auto-merged and require administrator review.
- **Smart Priority Engine (`backend/src/services/priorityService.js`)**: Transparent `0–100` scoring across estimated severity, corroborating duplicate reports, location public impact, and verification/evidence status. Includes an explicit disclaimer that scores are triage estimates, not official government assessments.
- **Geospatial Issue Map (`frontend/src/pages/MapDashboardPage.jsx`)**: Interactive Leaflet + OpenStreetMap dashboard with category-colored markers, severity indicators, filters, and click-to-pin coordinate selection.
- **Human-Gated Resolution Verification (`frontend/src/components/ResolutionVerificationPanel.jsx`)**: Side-by-side Before/After evidence comparison with AI consistency assistance. Reports can only transition to `Resolved` after explicit human administrator verification.
- **Role-Based Dashboards & Analytics**: Dedicated Citizen Dashboard, Report Issue flow, Admin Operations Console with Audit Logs, and Recharts Analytics Dashboard.
- **Zero-Key Demo Mode**: Runs out-of-the-box with 14 fictional civic reports, duplicate clusters, before/after resolution examples, and local JSON persistence (`backend/data/runtime-demo-store.json`).

---

## Project Folder Structure

```text
civicproof/
├── package.json                     # Root scripts (dev, build, start, test)
├── .env.example
├── .gitignore
├── firestore.rules                  # Production Cloud Firestore security rules
├── firestore.indexes.json           # Composite indexes for Firestore queries
├── storage.rules                    # Firebase Storage security rules
├── README.md
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── public/demo-images/          # Generated SVG demo evidence images
│   ├── uploads/                     # Local upload target in Demo Mode
│   ├── tests/engines.test.js        # Unit tests for geo, duplicate, priority, & AI fallback
│   └── src/
│       ├── index.js                 # Express server entry point
│       ├── config/
│       │   ├── env.js               # Environment & mode validation
│       │   └── firebase.js          # Firebase Admin SDK initialization
│       ├── controllers/
│       │   ├── adminController.js
│       │   ├── analyticsController.js
│       │   ├── authController.js
│       │   ├── reportController.js
│       │   └── resolutionController.js
│       ├── data/
│       │   ├── demoAssets.js
│       │   └── demoSeed.js          # 14 fictional civic reports + audit logs + demo users
│       ├── middleware/
│       │   ├── auth.js              # Firebase ID token / Demo JWT auth + role guard
│       │   ├── errorHandler.js
│       │   ├── rateLimiter.js
│       │   └── upload.js            # Multer + magic-byte file verification (5MB max)
│       ├── routes/
│       │   ├── adminRoutes.js
│       │   ├── analyticsRoutes.js
│       │   ├── authRoutes.js
│       │   ├── reportRoutes.js
│       │   └── resolutionRoutes.js
│       ├── services/
│       │   ├── aiService.js
│       │   ├── dataStore.js         # Unified Firestore / Demo Store repository
│       │   ├── duplicateService.js
│       │   └── priorityService.js
│       └── utils/
│           ├── geo.js
│           └── validators.js
└── frontend/
    ├── package.json
    ├── .env.example
    ├── vercel.json
    ├── index.html
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── config/firebase.js
        ├── contexts/AuthContext.jsx
        ├── hooks/
        │   ├── useReports.js
        │   └── useSystemStatus.js
        ├── layouts/
        │   ├── DashboardLayout.jsx
        │   └── PublicLayout.jsx
        ├── pages/
        │   ├── AdminDashboardPage.jsx
        │   ├── AnalyticsPage.jsx
        │   ├── CitizenDashboard.jsx
        │   ├── LandingPage.jsx
        │   ├── LoginPage.jsx
        │   ├── MapDashboardPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── ReportDetailPage.jsx
        │   └── ReportIssuePage.jsx
        ├── components/
        │   ├── AIAnalysisCard.jsx
        │   ├── DemoBanner.jsx
        │   ├── DuplicateAlertPanel.jsx
        │   ├── EmptyState.jsx
        │   ├── LeafletMap.jsx
        │   ├── LoadingSpinner.jsx
        │   ├── PriorityBreakdown.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── ResolutionVerificationPanel.jsx
        │   └── StatusBadge.jsx
        ├── services/api.js
        └── utils/
            ├── constants.js
            └── formatters.js
```

---

## Installation Instructions

Prerequisites: **Node.js 20+** and **npm 10+**.

```bash
# 1. Install root, backend, and frontend dependencies
npm install
npm --prefix backend install
npm --prefix frontend install

# 2. (Optional) Create environment files from examples
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Start both backend (port 5000) and frontend (port 5173)
npm run dev
```

Open `http://localhost:5173` in your browser. Without any `.env` files, CivicProof AI runs automatically in **Demo Mode** with deterministic AI fallback.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5000`) | Express server port |
| `NODE_ENV` | No | `development` or `production` |
| `FRONTEND_URL` | Yes in prod | Allowed CORS origin (e.g. `https://civicproof.vercel.app`) |
| `DEMO_MODE` | No (auto `true` if no Firebase) | `true` for fictional demo store, `false` for Cloud Firestore |
| `DEMO_JWT_SECRET` | Recommended in demo | Signing secret for demo session JWTs |
| `GEMINI_API_KEY` | Optional | Google Gemini API key (backend-only; never expose in frontend) |
| `GEMINI_MODEL` | No (default `gemini-2.5-flash`) | Gemini model identifier |
| `FIREBASE_PROJECT_ID` | For Firestore | Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | For Firestore | Firebase service account client email |
| `FIREBASE_PRIVATE_KEY` | For Firestore | Firebase service account private key (`\n` escaped) |
| `FIREBASE_STORAGE_BUCKET` | For Storage | Firebase Storage bucket name (e.g. `project.appspot.com`) |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Alternative | Local path to `serviceAccountKey.json` (never commit to Git) |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes in prod (default `/api` via Vite proxy) | Backend API URL (e.g. `https://civicproof-api.onrender.com/api`) |
| `VITE_FIREBASE_API_KEY` | For Firebase Auth | Public Firebase Web API Key |
| `VITE_FIREBASE_AUTH_DOMAIN` | For Firebase Auth | `<project>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | For Firebase Auth | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Optional | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Optional | Firebase sender ID |
| `VITE_FIREBASE_APP_ID` | For Firebase Auth | Firebase web app ID |

---

## Firebase Setup Instructions

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication** -> **Sign-in method** -> **Email/Password**.
3. Create a **Cloud Firestore** database (Production mode).
4. Enable **Firebase Storage** for citizen report photos and resolution evidence.
5. Deploy the included security rules and composite indexes using Firebase CLI:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
6. Generate a Service Account key (**Project Settings -> Service Accounts -> Generate new private key**) and populate `backend/.env` (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET`) and set `DEMO_MODE=false`.
7. Add your Web App configuration to `frontend/.env`.
8. **Creating an Admin User**: Public sign-ups always default to `role: "citizen"` (enforced in both backend and `firestore.rules`). To promote an administrator, update their document in Firestore `users/{uid}` to `role: "admin"` via the Firebase Console.

---

## Gemini API Setup Instructions

1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. Add `GEMINI_API_KEY=your_key_here` to `backend/.env`.
3. Restart the backend. The system status banner will automatically switch from `Deterministic AI Fallback` to `Gemini (gemini-2.5-flash)`.
4. **Never** add `GEMINI_API_KEY` to `frontend/.env`. All Gemini calls occur strictly on the Express backend.

---

## Testing Instructions

### Automated Unit Tests

```bash
npm test
```

Runs `backend/tests/engines.test.js` covering Haversine distance, text similarity, duplicate detection (verifying no auto-merge), transparent priority scoring, and AI fallback/human-verification enforcement.

### Production Frontend Build Check

```bash
npm run build
```

### 10-Step Hackathon Demo Flow

1. Open the **Landing Page** (`/`) and inspect the fictional demo impact metrics.
2. Click **Explore Demo Dashboards** -> click **Demo Citizen** (`citizen@civicproof.demo`).
3. Click **Report New Issue** (`/report`), pick **Central Transit Hub (Bus Bay)**, upload a PNG/JPEG photo, enter a pothole description, and submit.
4. Observe the **AI Issue Analysis** card (estimate badge, severity, confidence, recommended action) and **Smart Priority Score** breakdown.
5. Observe the **Duplicate Detection Engine** alert flagging the existing Central Transit bus bay report (`REP-2026-1001`) without auto-merging.
6. Open **Issue Map** (`/map`) to locate the newly pinned issue and filter by category/status.
7. Sign out and sign in as **Demo Admin** (`admin@civicproof.demo`).
8. Open the **Admin Console** (`/admin`), inspect the new report, **Approve** it, and **Confirm & Group Duplicate**.
9. Scroll to **Resolution Evidence & Verification**, upload an **After Repair** image + crew notes, check the **Human Administrator Verification** box, and save.
10. Open **Analytics** (`/analytics`) to verify updated resolution rates, category bars, severity mix, and ward metrics.

---

## Deployment Instructions

### Frontend on Vercel
1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` (plus `VITE_FIREBASE_*` if using Firebase Auth).
4. `frontend/vercel.json` is already configured for React Router SPA rewrites.

### Backend on Render
1. Create a **Web Service** on Render and set **Root Directory** to `backend`.
2. Build Command: `npm install` | Start Command: `npm start`.
3. Add environment variables (`FRONTEND_URL`, `DEMO_MODE`, `DEMO_JWT_SECRET`, `GEMINI_API_KEY`, and Firebase Admin variables if using Firestore).

---

## Known Limitations

- In **Demo Mode** without external cloud storage, uploaded images are stored on local disk (`backend/uploads/`) and persisted in `backend/data/runtime-demo-store.json`. Ephemeral container filesystems (such as Render free tier) reset local uploads upon redeploy—configure Firebase Firestore + Firebase Storage for durable cloud persistence.
- Duplicate detection uses spatial proximity + text similarity + lightweight byte-histogram image fingerprinting in fallback mode; enabling `GEMINI_API_KEY` enhances multimodal visual and semantic reasoning.
- Demo coordinates represent a fictional city grid (`CivicGrid Demo City`) and are labeled explicitly as fictional data.
