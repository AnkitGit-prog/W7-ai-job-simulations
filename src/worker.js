const { OpenAI } = require('openai');
const { updateJobStatus } = require('./db');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

const processJobInBackground = async (jobId, prompt) => {
  const MAX_RETRIES = 3;
  let attempt = 0;

  // Mark as processing
  await updateJobStatus(jobId, 'processing');
  console.log(`[Worker] Job ${jobId} started processing...`);

  while (attempt < MAX_RETRIES) {
    try {
      // Simulate slow operation (and actually call AI)
      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'meta-llama/llama-3.1-8b-instruct:free',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      });

      const resultText = response.choices[0].message.content;

      // Success
      await updateJobStatus(jobId, 'completed', resultText, attempt);
      console.log(`[Worker] Job ${jobId} completed successfully on attempt ${attempt + 1}.`);
      return; // Exit worker
      
    } catch (error) {
      attempt++;
      console.error(`[Worker] Job ${jobId} failed attempt ${attempt}:`, error.message);
      
      if (attempt >= MAX_RETRIES) {
        // Final failure
        await updateJobStatus(jobId, 'failed', `Error after ${MAX_RETRIES} retries: ${error.message}`, attempt);
        console.log(`[Worker] Job ${jobId} marked as failed.`);
        return;
      }
      
      // Wait before retry (Exponential backoff simulator)
      const delay = attempt * 2000;
      console.log(`[Worker] Retrying job ${jobId} in ${delay}ms...`);
      await new Promise(res => setTimeout(res, delay));
    }
  }
};

module.exports = { processJobInBackground };
