# VAS PWA with Neon Postgres Integration

## Backend Setup

1. `cd backend`
2. `npm install` (installs express, pg, cors, dotenv, nodemon)
3. Setup DB tables & samples: Visit `http://localhost:3000` → run:
   ```
   curl -X POST http://localhost:3000/api/setup-stickers-db
   curl -X POST http://localhost:3000/api/setup-vas-table
   curl -X POST http://localhost:3000/api/add-sticker-samples
   ```
   Samples added: A001(Grp1,50Pcs), B001(Grp2,100Cs), etc. → auto-fills Group/Desc/PcsCs!

## Run Backend

```
cd backend
npm start  # or npm run dev for nodemon
```

Test: `http://localhost:3000/api/test-db`

## Frontend

Open `UI/main.html` in browser.

## Features

- **Barcode Scanner**: RF/USB + Camera
- **Neon DB Auto-fill**: SKU → Description/PcsCs
- **Form Submit**: Saves to Neon `vas_submissions` table
- **PWA Ready**: Installable, offline fallback

## Endpoints

- `GET /api/test-db` - Connection test
- `GET /api/sticker/:sku` - Get sticker data
- `POST /api/submit-vas` - Save VAS form
- `GET /api/vas-submissions` - View submissions

**Security Note**: `.env` contains your Neon connection string. Use environment variables in production. Never commit secrets.
