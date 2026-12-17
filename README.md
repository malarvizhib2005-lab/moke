# AI Adaptive Mock Interview

A Next.js and TypeScript API for adaptive technical mock interviews powered by Google Gemini. Interview questions and evaluations are processed in a background queue, while sessions and answers are stored in SQLite.

## Requirements

- Node.js 18 or newer
- npm
- A Google Gemini API key for real AI responses

## Local setup

### 1. Install dependencies

```powershell
npm install
```

### 2. Configure environment variables

Create the local environment file:

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local`:

```dotenv
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_RPM=60
AI_CONCURRENCY=10
MOCK_AI=0
ADMIN_TOKEN=replace-with-a-long-random-secret
```

Set `MOCK_AI=1` to run without a Gemini API key. Mock mode is useful for development and load testing.

| Variable | Description | Default |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key | Empty |
| `GEMINI_MODEL` | Gemini model name | `gemini-3.5-flash-lite` |
| `GEMINI_RPM` | Maximum Gemini requests per minute | `60` |
| `AI_CONCURRENCY` | Maximum background AI jobs | `10` |
| `MOCK_AI` | Use mock AI responses; `1` enables mock mode | `0` |
| `ADMIN_TOKEN` | Secret required to access `/admin` and export student records | Must be configured |
| `DB_PATH` | Optional SQLite database path | `interview.db` |
| `BASE_URL` | Optional API URL used by test scripts | `http://localhost:3000` |

### 3. Run the app

Development mode:

```powershell
npm run dev
```

Open http://localhost:3000.

## Student records

The interview form collects a student name and Student ID. The backend stores them with the student's interview, answers, scores, and report in SQLite. Student IDs are unique (case-insensitive), so each student can create one record. Existing sessions created before student identity was added remain stored but are not listed in the teacher dashboard.

Set a long, private `ADMIN_TOKEN` in `.env.local` to enable the teacher dashboard at http://localhost:3000/admin. The dashboard requires this token to view/search student records and download a CSV export containing interview details. Keep the token private and do not commit `.env.local`. Restart the server after changing environment variables.

Production mode:

```powershell
npm run build
npm start
```

## Tests

Run the adaptive scoring and difficulty tests:

```powershell
npm test
```

## Sample interview

With the server running, generate a sample result:

```powershell
npm run sample
```

This creates `SAMPLE.md`. Use mock mode to avoid consuming Gemini quota:

```powershell
# .env.local
MOCK_AI=1
```

Restart the server after changing `.env.local`.

## Load test

Start the server with `MOCK_AI=1`, then run:

```powershell
npm run load
```

The default load test creates 500 interview sessions. Change the session count with:

```powershell
$env:STUDENTS=50
npm run load
```

Remove the shell variable afterward:

```powershell
Remove-Item Env:STUDENTS
```

## API

Interview session routes after creation require the `x-token` header returned when the session is created. Session creation requires `studentName` and `studentId`, in addition to the interview settings. The teacher dashboard endpoint `GET /api/admin/students` requires `x-admin-token` with the configured `ADMIN_TOKEN`.

| Route | Purpose |
|---|---|
| `POST /api/sessions` | Create a session |
| `GET /api/sessions/:id` | Poll status and interview turns |
| `POST /api/sessions/:id/answers` | Submit an answer |
| `GET /api/sessions/:id/report` | Retrieve the final report |
| `POST /api/sessions/:id/retry` | Retry a failed AI step |

Create a session:

```powershell
$body = @{
  studentName = "Sample Student"
  studentId = "STU-001"
  skills = @("Python", "FastAPI", "MySQL")
  role = "Backend Developer"
  difficulty = "medium"
  total = 3
} | ConvertTo-Json

Invoke-RestMethod `
  -Method Post `
  -Uri "http://localhost:3000/api/sessions" `
  -ContentType "application/json" `
  -Body $body
```

Submit an answer:

```powershell
$body = @{
  questionNo = 1
  answer = "FastAPI is an async Python framework that uses type hints."
} | ConvertTo-Json

Invoke-RestMethod `
  -Method Post `
  -Uri "http://localhost:3000/api/sessions/<SESSION_ID>/answers" `
  -ContentType "application/json" `
  -Headers @{ "x-token" = "<SESSION_TOKEN>" } `
  -Body $body
```

## Adaptivity

Prompts and interview logic are in `lib/interview.ts`. Student input is wrapped in `<data>` tags and marked untrusted. Gemini responses must match the expected JSON shape.

The evaluation score is:

- 50% correctness
- 30% depth
- 20% relevance

Difficulty is selected by application code:

- Score at least 7.5: move to a harder level
- Score below 4.5: move to an easier level
- Score from 4.5 to 7.499: stay at the current level

## Architecture and limits

- AI calls run in a background queue.
- API session creation returns `202 Accepted` immediately.
- Gemini concurrency, request pacing, timeout, and retry behavior are configurable.
- SQLite runs in WAL mode with a primary-key session lookup.
- Student records are uniquely indexed by Student ID; the dashboard can list and export records for a cohort of 500 students.
- Queue and rate-limiter state live in one server process.
- Restarting the server loses queued jobs; SQLite session data remains.
- For production scale, use Redis/BullMQ for jobs and a separate database and worker deployment.
