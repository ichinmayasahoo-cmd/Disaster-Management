# DisasterConnect

**An AI-Powered Disaster Resource Sharing and Emergency Response Management System**

DisasterConnect runs as a **100% static frontend-only web application** with a pure in-memory JavaScript engine—requiring **no backend server, no SQL, no database, and no stored data** (state resets cleanly on page reload).

---

## Features

- **4 Role Portals:** Citizen, Volunteer, NGO, and Admin (with role-based route protection and permission checks)
- **AI Priority Scoring:** 0–100 explainable scoring across medical emergencies, children/elderly vulnerability, urgency, impact scale, and active disaster zones
- **Smart Resource Matching:** Haversine proximity + stock coverage + expiry-aware NGO matching
- **Interactive Maps:** Leaflet + OpenStreetMap + `leaflet.heat` density heatmap + Nominatim place search + GPS picker
- **Analytics & CSV Export:** Recharts visualizations + browser CSV report export

---

## Run Locally (Windows CMD)

```cmd
cd /d "c:\Users\ichin\OneDrive\Desktop\Disaster management\frontend"
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Build & Deploy Online (Static Hosting)

```cmd
cd /d "c:\Users\ichin\OneDrive\Desktop\Disaster management\frontend"
npm run build
```

Upload the `frontend\dist` folder to **Netlify Drop**, **Vercel** (root directory: `frontend`), **Cloudflare Pages**, or **GitHub Pages**. SPA routing rewrites are preconfigured in `frontend\vercel.json` and `frontend\public\_redirects`.
