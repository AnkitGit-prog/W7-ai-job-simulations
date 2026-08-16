const express = require('express');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const { initDb, getJobByIdempotencyKey, getJobById, createJob } = require('./db');
const { processJobInBackground } = require('./worker');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// POST /api/process - Trigger slow AI operation in background
app.post('/api/process', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: "Prompt is required" });

    const idempotencyKey = req.headers['idempotency-key'];

    // 1. Idempotency Check (run exactly once)
    if (idempotencyKey) {
      const existingJob = await getJobByIdempotencyKey(idempotencyKey);
      if (existingJob) {
        console.log(`[API] Idempotency hit! Returning existing job ${existingJob.id}`);
        return res.status(202).json({
          jobId: existingJob.id,
          status: existingJob.status,
          message: 'Job already exists (Idempotency Key matched).'
        });
      }
    }

    // 2. Create New Job
    const jobId = uuidv4();
    await createJob(jobId, idempotencyKey);
    console.log(`[API] Created new job ${jobId}`);

    // 3. Fire background worker (DO NOT AWAIT)
    processJobInBackground(jobId, prompt).catch(err => {
      console.error(`Unhandled worker error for job ${jobId}:`, err);
    });

    // 4. Respond instantly with 202 Accepted
    return res.status(202).json({
      jobId,
      status: 'queued',
      message: 'Job accepted and processing in the background.'
    });

  } catch (error) {
    console.error("API Error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/status/:id - Poll job status
app.get('/api/status/:id', async (req, res) => {
  try {
    const job = await getJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    res.json({
      jobId: job.id,
      status: job.status,
      result: job.result,
      retries: job.retries,
      createdAt: job.created_at,
      updatedAt: job.updated_at
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start Server
app.listen(PORT, async () => {
  try {
    await initDb();
    console.log(`🚀 Background Job API running on http://localhost:${PORT}`);
  } catch (error) {
    console.error("Database initialization failed:", error);
  }
});
