# Tech Elders

A beginner-friendly digital literacy learning platform for senior citizens.

## Technology
- Frontend: React + Vite + plain CSS
- Backend: Python + FastAPI
- Database: MongoDB (optional). The backend uses temporary in-memory storage if MongoDB is not configured.

## 1. Requirements
Install:
- Python 3.10+
- Node.js (LTS)
- VS Code

## 2. Start the backend
Open a terminal in the `backend` folder:

```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend runs at http://127.0.0.1:8000  
API documentation: http://127.0.0.1:8000/docs

Optional MongoDB:
- Create a MongoDB database.
- Copy `.env.example` to `.env`.
- Set `MONGODB_URL` and `MONGODB_DATABASE`.

## 3. Start the frontend
Open a second terminal in the `frontend` folder:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Notes
- The website is a fresh recreation based on the Tech Elders project requirements, not an export of Emergent's original private source code.
- Register a user in the app to save progress. If the backend is restarted without MongoDB, in-memory data is reset.
