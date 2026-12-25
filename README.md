# Classnap.

**Paste messy college course schedules and snap them into a clean, color-coded weekly timetable.**  
100% free, single-page, no sign-up required — live at **[classnap.com](https://classnap.com)**.

![Classnap Weekly Schedule UI](docs/screenshots/ui-preview.png)

## Features

- **AI Schedule Parsing:** Paste raw text from university portals (PeopleSoft, Banner, Workday, or plain text) and turn it into structured weekly blocks.
- **Manual & Interactive Editing:** Add classes manually (multi-day picker), click any block to edit or recolor, and drag or resize directly on the grid.
- **Smart Course Grouping:** Lectures and labs for the same course automatically share a color, and duplicate multi-room rows are merged cleanly.
- **One-Click Exports:** Download a crisp **PNG image**, print directly, or export a repeating **`.ics` calendar file** for Google, Apple, and Outlook Calendar.
- **Browser Auto-Save:** Your schedule persists automatically in `localStorage`.

### Example Exported Schedule

![Exported Schedule PNG](docs/screenshots/schedule-export.jpg)

## Architecture

```mermaid
flowchart LR
    U["Browser (React + Chakra UI)"] -->|"Static SPA + /api/*"| N["Nginx Reverse Proxy"]
    N -->|"Proxy /api/*"| B["Express + TypeScript API"]
    B -->|"JSON Schedule Parsing"| OR["OpenRouter (DeepSeek V4 Flash)"]
    B -.->|"Non-blocking Prompt Log (WAL)"| DB[("SQLite (usage.db)")]
    B -->|"Comments / Feedback"| DB
```

- **Frontend (`schedule-maker/`):** React 18, TypeScript, Chakra UI, `react-big-calendar`, `html2canvas`, and client-side `.ics` generation.
- **Backend (`backend/`):** Express, TypeScript, OpenAI SDK routed through OpenRouter (`deepseek/deepseek-v4-flash`), duplicate-slot merging, and SQLite in WAL mode.
- **Deployment:** Multi-stage Dockerfiles for frontend (Nginx) and backend (Node 20 Alpine), orchestrated with Docker Compose.

## Quick Start (Docker)

1. **Create `backend/.env`:**
   ```env
   PORT=5000
   USE_SAMPLE_RESPONSE=false
   OPENROUTER_API_KEY=your_openrouter_key
   OPENROUTER_MODEL=deepseek/deepseek-v4-flash
   ENABLE_USAGE_LIMITS=false
   ADMIN_API_KEY=your_secret_admin_key
   ```
   *(Set `USE_SAMPLE_RESPONSE=true` to run locally without an API key.)*

2. **Build and run:**
   ```bash
   docker compose up -d --build
   ```

3. **Open:** `http://localhost:3000` (health check at `http://localhost:3000/api/health`).

---

© 2026 Classnap
