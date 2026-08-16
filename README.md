# Your First Background Job - AI Simulation

![Node.js](https://img.shields.io/badge/Node.js-18-green)
![Express](https://img.shields.io/badge/Express-API-blue)
![SQLite](https://img.shields.io/badge/SQLite-Database-lightblue)
![OpenAI](https://img.shields.io/badge/LLM-OpenAI-green)

A production-grade background worker implementation built from scratch for the FlyRank Backend AI Engineering track. This project demonstrates core asynchronous programming principles by moving a slow, unpredictable operation (an LLM API call) out of the main request thread into a dedicated background worker.

## 🚀 Key Architectural Features

- **Instant `202 Accepted` Responses:** The API immediately responds with a Job ID, ensuring the frontend never hangs or times out while waiting for the AI.
- **Strict Idempotency:** Implements an `Idempotency-Key` header check. If the client sends duplicate requests, the server safely returns the existing job state rather than triggering redundant AI calls.
- **Robust Retry Logic:** The background worker automatically intercepts API failures and retries the AI call up to 3 times before permanently marking the job as failed.
- **State Persistence (SQLite):** Jobs are reliably tracked in a database through their lifecycle: `queued` ➔ `processing` ➔ `completed` (or `failed`).

## 🛠️ Tech Stack

- **Backend:** Node.js, Express.js
- **Persistence Layer:** SQLite3
- **AI Integration:** OpenAI Node SDK (configured for OpenRouter LLMs)
- **Frontend Demo:** Vanilla JavaScript + HTML polling dashboard.

## 🏃‍♂️ How to Run Locally

1. **Clone & Install**
   ```bash
   git clone https://github.com/AnkitGit-prog/W7-ai-job-simulations.git
   cd W7-ai-job-simulations
   npm install
   ```

2. **Environment Setup**
   Create a `.env` file in the root directory:
   ```env
   OPENAI_API_KEY=your_api_key_here
   OPENAI_BASE_URL=https://openrouter.ai/api/v1
   OPENAI_MODEL=meta-llama/llama-3.1-8b-instruct:free
   ```

3. **Start the API Server**
   ```bash
   node src/server.js
   ```
   *The server runs on port 4001.*

4. **Test the Queue & Worker**
   - Open your browser to `http://localhost:4001`.
   - Submit a prompt to watch the frontend immediately receive a `202` response.
   - The UI will actively poll the `GET /api/status/:id` endpoint as the worker processes the AI call in the background.

## 📌 Deliverables Addressed
- ✅ Move a slow operation into a background job.
- ✅ Endpoint answers instantly with 202.
- ✅ Idempotency (prevent duplicate job execution).
- ✅ Built-in worker retries.
- ✅ Status polling endpoint.
