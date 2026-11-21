# React frontend

React + Vite UI for Secure People Manager. It talks to the Flask API through the `/api` development proxy configured in `vite.config.js`.

```powershell
cd frontend
npm install
npm run dev
```

Start the Flask API separately from the project root with `python run.py`. Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Structure

- `src/components/`: navigation, dialogs, table, top bar, and reusable UI
- `src/pages/`: sign-in, password recovery/change, people, import, user access, employee details, and audit views
- `src/services/`: CSRF-aware API client and feature service modules
- `src/App.jsx`: authenticated app state and page composition

There is no local-storage demo mode. People and account data come from the backend API.
