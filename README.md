# Classnap.

[![Live](https://img.shields.io/badge/Live-classnap.com-F45B69?style=flat-square)](https://classnap.com)
[![LLM](https://img.shields.io/badge/LLM-DeepSeek%20V4%20Flash-22181C?style=flat-square)](https://openrouter.ai)
[![Inference](https://img.shields.io/badge/Gateway-OpenRouter-5A0001?style=flat-square)](https://openrouter.ai)
[![Output](https://img.shields.io/badge/Extraction-Structured%20JSON-3B82F6?style=flat-square)](#architecture)
[![Telemetry](https://img.shields.io/badge/Logging-SQLite%20WAL-0D9488?style=flat-square)](#architecture)
[![Containerized](https://img.shields.io/badge/Infra-Docker%20%2B%20Nginx-2496ED?style=flat-square)](#quick-start-docker)

**LLM-powered college schedule parser that turns unstructured university portal text into clean, exportable weekly timetables.**  
100% free, single-page, no sign-up required — live at **[classnap.com](https://classnap.com)**.

![Classnap Weekly Schedule UI](docs/screenshots/ui-preview.png)

## Features

- **Structured LLM Extraction:** Parses messy raw text from university portals (PeopleSoft, Banner, Workday, or natural language) into strict weekly meeting JSON.
- **Deterministic Post-Processing:** Automatically deduplicates and merges multi-room lab rows for identical time slots and normalizes course groups (Lectures & Labs share a color).
- **Interactive Schedule Grid:** Add classes manually (multi-day picker), edit/recolor blocks, and drag or resize directly on the calendar.
- **One-Click Exports:** Download a crisp **PNG image**, print directly, or export a repeating **`.ics` calendar file** for Google, Apple, and Outlook Calendar.
- **Non-Blocking Telemetry:** Asynchronously logs anonymized prompts, parsed outputs, and latency to SQLite (WAL mode) after sending the response (0 ms added user latency).

### Example Exported Schedule

![Exported Schedule PNG](docs/screenshots/schedule-export.jpg)

## Architecture

```mermaid
flowchart LR
    U["Client (Interactive Grid + .ics/PNG Export)"] -->|"Static SPA + /api/*"| N["Nginx Reverse Proxy"]
    N -->|"Proxy /api/*"| B["Express API + Post-Processing"]
    B -->|"Structured JSON Parsing"| OR["OpenRouter (DeepSeek V4 Flash)"]
    B -.->|"Async Prompt/Output Telemetry (WAL)"| DB[("SQLite (usage.db)")]
    B -->|"Feedback"| DB
```

- **Extraction Pipeline (`backend/`):** OpenRouter inference (`deepseek/deepseek-v4-flash`, non-reasoning mode for low-latency JSON extraction), resilient JSON parsing, same-slot meeting deduplication, and SQLite WAL telemetry.
- **Client (`schedule-maker/`):** Interactive weekly grid with drag/resize, course color grouping, `localStorage` persistence, PNG capture, and RFC 5545 `.ics` export.
- **Infrastructure:** Multi-stage Dockerfiles (`node:20-alpine` + `nginx:alpine`) orchestrated via Docker Compose.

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

## Next Steps (AI & Inference Roadmap)

- **Eval Harness & Dataset Curation:** Build a golden benchmark from logged portal formats (PeopleSoft, Banner, Workday, handwritten) scoring JSON validity, exact meeting F1, and p95 latency.
- **Teacher–Student Distillation (LoRA):** Fine-tune/distill structured schedule extraction into a lightweight 3B–4B open-weight model and benchmark accuracy, TTFT, and cost per 1k schedules against API models.
- **Inference Gateway & Serving:** Experiment with a dedicated LLM gateway routing between self-hosted runtimes (**vLLM / SGLang** with guided JSON decoding & automatic prefix caching) and OpenRouter fallbacks on Kubernetes.

---

© 2026 Classnap
