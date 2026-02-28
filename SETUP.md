# NaviQ Air — Complete Setup Guide
> From zero to running dashboard, step by step.

---

## What You Need First (One-Time Installs)

Before anything, make sure these are installed on your machine:

| Tool | Download Link | How to check if installed |
|------|--------------|--------------------------|
| **Git** | https://git-scm.com/downloads | `git --version` |
| **Node.js** (v18+) | https://nodejs.org | `node --version` |
| **Python** (3.10+) | https://python.org/downloads | `python --version` |

> After installing, close and reopen your terminal so the commands are recognized.

---

## Step 1 — Download the Code from GitHub

Open a terminal (Command Prompt / PowerShell on Windows, Terminal on Mac/Linux) and run:

```bash
git clone https://github.com/samyyy2311/NaviQ.git
```

Then move into the project folder:

```bash
cd NaviQ
```

You should now see two folders inside: `naviq-backend` and `naviq-frontend`.

---

## Step 2 — Set Up the Backend (Python / FastAPI)

The backend serves live data. The frontend works without it, but running it gives you real API responses.

### Move into the backend folder:
```bash
cd naviq-backend
```

### Create a virtual environment (keeps Python packages isolated):
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Mac / Linux
python3 -m venv venv
source venv/bin/activate
```

You'll see `(venv)` appear at the start of your terminal line — that means it's active.

### Install dependencies:
```bash
pip install -r requirements.txt
```

### Start the backend server:
```bash
uvicorn main:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

✅ Backend is running. **Leave this terminal open.**

---

## Step 3 — Set Up the Frontend (React / Vite)

Open a **new terminal window** (keep the backend one running).

### Navigate to the frontend folder:
```bash
# If you're still in NaviQ/naviq-backend, go up one level first:
cd ..

# Then into frontend:
cd naviq-frontend
```

### Install dependencies:
```bash
npm install
```

This will take 1–2 minutes the first time. You'll see a progress bar.

### Start the frontend:
```bash
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
```

✅ Frontend is running. **Leave this terminal open too.**

---

## Step 4 — Open the Dashboard

Open your browser and go to:

```
http://localhost:5173
```

NaviQ Air will load. If the backend is also running, the dashboard uses live API data. If not, it automatically falls back to pre-computed static data — either way it works fine.

---

## All Commands at a Glance

```bash
# 1. Clone
git clone https://github.com/samyyy2311/NaviQ.git
cd NaviQ

# ── Terminal 1 — Backend ──────────────────────────────
cd naviq-backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac / Linux
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# ── Terminal 2 — Frontend ─────────────────────────────
cd naviq-frontend
npm install
npm run dev

# Open browser → http://localhost:5173
```

---

## Stopping the Servers

Press `Ctrl + C` in each terminal window to stop.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `npm: command not found` | Install Node.js from nodejs.org and restart terminal |
| `python: command not found` | Try `python3` instead, or reinstall Python |
| `pip: command not found` | Try `pip3` instead |
| Port 5173 already in use | Run `npm run dev -- --port 3000` instead |
| Port 8000 already in use | Run `uvicorn main:app --reload --port 8001` instead |
| `Module not found` in frontend | Delete `node_modules/` and run `npm install` again |
| Backend won't start | Make sure venv is active — you should see `(venv)` in your terminal |
| Dashboard shows no data | That's fine — static fallbacks kick in automatically. Backend is optional. |

---

*NaviQ Air · Wild Impala · Samarth Lad · AMD Slingshot 2026*
