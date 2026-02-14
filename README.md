# Clinic Phone Assistant

## Overview

A minimal AI-powered clinic phone assistant that turns call transcripts into structured JSON. It exposes a **POST /api/analyze** endpoint (Node.js + Express) and an optional **React** single-page UI. The system uses a **mock LLM** (keyword + regex) by default and is designed so that a real OpenAI client can be swapped in with minimal change.

## How the system works

1. **User** pastes a call transcript into the frontend textarea (or sends a POST body to the API).
2. **Frontend** sends **POST /api/analyze** with `{ "transcript": "..." }`.
3. **Backend** validates the request (transcript required, non-empty string).
4. **Service layer** (`services/llm.js`) runs analysis: by default the **mock** implementation; optionally a real OpenAI call.
5. **Analysis** returns a single JSON object: `intent`, `name`, `dob`, `phone`, `summary`, `urgency`.
6. **Frontend** displays the result in a preformatted JSON block (or an error message).

## AI usage

- **Why an LLM is appropriate:** Call transcripts are unstructured (natural language). An LLM can infer intent, extract names/DOB/phone, summarize, and assess urgency in one step. The same prompt can be used for different transcripts.
- **Why a mock is used:** No OpenAI API key is available for this demo. The mock simulates **deterministic** LLM behavior using keyword and regex rules so the product flow and API contract can be developed and tested without external services.
- **How to swap in a real OpenAI client:**  
  - Add the `openai` package to the backend.  
  - In `services/llm.js`, implement (or uncomment) a path that calls OpenAI using the system and user messages from `prompts/clinicPrompt.js` (e.g. `getAnalyzePrompt(transcript)`).  
  - Parse the model’s JSON response and map it to the same response schema (intent, name, dob, phone, summary, urgency).  
  - Toggle via e.g. `USE_OPENAI=true` so `analyzeTranscript()` uses the real client instead of the mock.  
  The **real OpenAI integration is intentionally abstracted** behind `analyzeTranscript()` and the prompt in `prompts/clinicPrompt.js`; the route and response shape stay unchanged.

## Architecture decisions

- **Separation of concerns:** Routes handle HTTP; services contain analysis logic; prompts live in a dedicated module; validation is in utils. This keeps the mock and a future OpenAI implementation easy to swap.
- **No database or auth:** Single stateless endpoint for a demo; no persistence or user identity.
- **Schema-first response:** The API returns a fixed JSON schema. Both the mock and a real LLM must conform to it, which keeps clients and tests simple.
- **Single endpoint:** One POST endpoint keeps the API surface small and the README/plan clear.

## Assumptions and limitations

- **English-only mock:** Keyword and regex rules are written for English transcripts.
- **Deterministic mock:** The mock does not handle nuance or synonyms beyond the implemented patterns; it simulates deterministic LLM behavior for demo purposes.
- **No persistence:** Results are not stored; no database.
- **No authentication or rate limiting:** Suitable for local/demo use only.
- **Cursor:** This project used Cursor for prompt iteration, refactoring, and documentation.

## What you would improve with more time

- Replace the mock with a **real LLM** (OpenAI or similar) using the existing prompt abstraction.
- Add **authentication** and **rate limiting** for production.
- Add **unit and integration tests** (e.g. for validation, mock extraction, and the analyze route).
- **Logging** and error reporting (e.g. structured logs, optional alerting).
- **Deployment** (e.g. Dockerfile, env-based config, health check).
- Richer **validation** and **error messages** (e.g. schema validation for the response before sending).

---

## Running the project

**Backend**

```bash
cd backend
npm install
npm start
```

Server runs at `http://localhost:3001`. The analyze endpoint is **POST http://localhost:3001/api/analyze**.

**Frontend (optional)**

```bash
cd frontend
npm install
npm run dev
```

Open the URL shown by Vite (e.g. `http://localhost:5173`). Ensure the backend is running so the proxy to `/api` works.

**Example request**

```bash
curl -X POST http://localhost:3001/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"transcript": "Hi, I need to book an appointment. My name is Jane Doe, DOB 01/15/1990. Call me at 555-123-4567."}'
```

**Example transcripts** for manual testing are in `examples/transcripts.json` (appointment, refill, billing, urgent medical, general inquiry).
