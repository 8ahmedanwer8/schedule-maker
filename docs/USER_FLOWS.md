# Classnap User Flows & Error Messages

Reference of all UI states, rate limits, and exact messages shown to users.

*(There are no modal popups for errors - generation errors appear as an inline red alert under the paste box, and comment/export feedback uses toast notifications.)*

## Flows & Messages

| Flow / Condition | HTTP | UI Element | Exact Message Shown |
|---|---|---|---|
| **Empty paste box** | - | Disabled button | `"Generate Schedule"` is disabled |
| **Prompt > 10,000 chars** | `400` | Inline red alert under textarea | `"Input is too long (max 10000 characters). Please paste just your class schedule."` |
| **Valid text, 0 classes found** | `200` | Inline red alert under textarea | `"We couldn't find any classes with days and times in that text. Try including days and hours (e.g., Mon/Wed 10:00 AM - 11:15 AM)."` |
| **User exceeds 20 gen/hr (IP limit)** | `429` | Inline red alert under textarea | `"Too many schedule generations from your IP. Please try again later."` |
| **User hits daily quota** *(only if `ENABLE_USAGE_LIMITS=true` later)* | `429` | Inline red alert under textarea | DB message, or fallback `"You've reached today's free generation limit. You can still add, edit, or export classes manually, or come back tomorrow!"` |
| **OpenRouter $ balance empty or provider 429** | `503` | Inline red alert under textarea | `"The server is taking a quick breather - please try again later! You can still add or edit classes manually."` |
| **Server failure / offline** | `500` / network | Inline red alert under textarea | `"Error generating schedule. Please try again in a moment."` (or `"Could not generate schedule right now. Please try again in a moment."`) |
| **Add / Edit Class modal invalid** | - | Inline red alert inside modal | `"Please enter a class title."` / `"End time must be after start time."` / `"Select at least one day of the week."` |
| **Export `.ics` success** | - | Green toast | `"Calendar file downloaded"` - `"Import classnap-schedule.ics into Google Calendar, Apple Calendar, or Outlook."` |
| **Download PNG fails** | - | Red toast | `"Could not export PNG"` |
| **Comment missing name or text** | `400` | Disabled `Post` button / yellow toast | `"Please enter your name"` / `"Comment cannot be empty"` |
| **Comment posted** | `200` | Green toast | `"Feedback posted!"` |
| **Comment daily limit (3/day)** | `429` | Red toast | `"You've reached the daily comment limit (3 per day)"` |
| **Comment hourly IP limit (10/hr)** | `429` | Red toast | `"Too many comment requests. Please try again later."` |
| **Comments empty / load error** | `200` / `500` | Text / inline red alert | `"0 comments loaded"` / `"Failed to load comments"` |

## Loading Labels

- **Calendar overlay loader (`CampusRunLoader.tsx`):** `"Go go go go go..."`
- **Generate button:** `"Generating..."`
- **Download PNG button:** `"Saving..."`
- **Comments:** `"Posting..."` / `"Loading comments..."`

## Current Prod Limits (`backend/.env.prod`)

- **AI Generation (`POST /api/chat`):** 20 requests / hour per IP, max `10,000` chars (`100 KB` JSON body)
- **Comments (`POST /api/comments`):** 10 requests / hour per IP, max 3 comments / day per user (name max 40 chars, comment max 300 chars)
- **General `/api/*`:** 120 requests / 15 min per IP (excluding `/api/health`)
- **Daily free quota / ad wall:** disabled (`ENABLE_USAGE_LIMITS=false`)
- **Admin routes (`/api/usage/settings`, `/reset`, `/stats`, `/ad-completed`):** disabled (`403`, `ADMIN_API_KEY` unset)
