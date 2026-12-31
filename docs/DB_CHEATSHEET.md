# Classnap SQLite Database Cheatsheet

Prod database lives on the host at:
```
/root/schedule-maker/backend/data/prod/usage.db
```
(SQLite runs in **WAL mode**, so you'll also see `usage.db-wal` and `usage.db-shm` next to it - never delete those while the container is running.)

---

## Option A: Interactive SQLite Shell (Easiest)

Install the lightweight `sqlite3` CLI once:
```bash
apt-get update && apt-get install -y sqlite3
```

Open the prod DB (read-only recommended for browsing):
```bash
sqlite3 -readonly -header -column /root/schedule-maker/backend/data/prod/usage.db
```

Or open read-write (for deleting spam comments / updating rows):
```bash
sqlite3 -header -column /root/schedule-maker/backend/data/prod/usage.db
```

### Helpful Commands Inside `sqlite3`
```sql
.tables                          -- list all tables
.schema comments                 -- inspect columns of a table
.mode box                        -- pretty ASCII table output
.quit                            -- exit
```

---

## Common Queries

### 1. Overview / Row Counts
```sql
SELECT 'generations' AS tbl, COUNT(*) AS rows FROM generations
UNION ALL SELECT 'comments', COUNT(*) FROM comments
UNION ALL SELECT 'users_usage', COUNT(*) FROM users_usage
UNION ALL SELECT 'ad_views', COUNT(*) FROM ad_views
UNION ALL SELECT 'app_settings', COUNT(*) FROM app_settings;
```

### 2. Inspect Recent AI Generations
```sql
SELECT id, model, status, event_count, latency_ms, created_at
FROM generations
ORDER BY id DESC
LIMIT 20;
```

View a specific prompt + parsed JSON output:
```sql
SELECT id, prompt, response_json, error_message
FROM generations
WHERE id = 1;
```

Check errors only:
```sql
SELECT id, model, latency_ms, error_message, created_at
FROM generations
WHERE status = 'error'
ORDER BY id DESC
LIMIT 20;
```

Average latency & success rate:
```sql
SELECT
  status,
  COUNT(*) AS total,
  ROUND(AVG(latency_ms)) AS avg_ms,
  ROUND(AVG(event_count), 1) AS avg_events
FROM generations
GROUP BY status;
```

### 3. Inspect & Moderate Comments
```sql
SELECT id, author_name, comment, created_at
FROM comments
ORDER BY id DESC
LIMIT 30;
```

Delete a spam comment by ID:
```sql
DELETE FROM comments WHERE id = 5;
```

### 4. Export Generations to JSONL (for evals / fine-tuning)
```bash
python3 -c '
import sqlite3, json
conn = sqlite3.connect("file:/root/schedule-maker/backend/data/prod/usage.db?mode=ro", uri=True)
conn.row_factory = sqlite3.Row
with open("generations.jsonl", "w") as f:
    for r in conn.execute("SELECT * FROM generations WHERE status = \"success\" ORDER BY id"):
        f.write(json.dumps(dict(r)) + "\n")
print("Exported generations.jsonl")
'
```

---

## Option B: Quick One-Liner Without Installing `sqlite3` (uses Python)

```bash
python3 -c '
import sqlite3
conn = sqlite3.connect("file:/root/schedule-maker/backend/data/prod/usage.db?mode=ro", uri=True)
for r in conn.execute("SELECT id, author_name, comment, created_at FROM comments ORDER BY id DESC LIMIT 20"):
    print(r)
'
```

---

## Safe Backups & Restore (WAL-Safe)

Never copy `usage.db` with `cp` while the app is running (you could miss WAL writes). Use the Makefile helper instead:

```bash
cd /root/schedule-maker
make prod-backup-db
# Creates backend/data/backups/prod-YYYYMMDD-HHMMSS.db
```

To restore from a backup:
```bash
cd /root/schedule-maker
make prod-down
rm -f backend/data/prod/usage.db-wal backend/data/prod/usage.db-shm
cp backend/data/backups/prod-YYYYMMDD-HHMMSS.db backend/data/prod/usage.db
make prod-up
```
