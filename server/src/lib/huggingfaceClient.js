const { HfInference } = require('@huggingface/inference');

/**
 * Hugging Face client instance for free-tier semantic embeddings.
 * Configured using HUGGINGFACE_API_KEY from environment variables.
 */
const hfClient = new HfInference(process.env.HUGGINGFACE_API_KEY);

module.exports = { hfClient };
