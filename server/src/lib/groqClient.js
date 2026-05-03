const Groq = require('groq-sdk');

/**
 * Groq client instance for fast transcription.
 * Configured using GROQ_API_KEY from environment variables.
 */
const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

module.exports = { groqClient };
