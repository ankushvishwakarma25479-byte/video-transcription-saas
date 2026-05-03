const { hfClient } = require('../lib/huggingfaceClient');

// Simple retry utility to replace p-retry
async function withRetry(fn, retries = 3, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn()
    } catch (err) {
      if (i === retries - 1) throw err
      console.log(`Retry ${i + 1}/${retries}: ${err.message}`)
      await new Promise(res => setTimeout(res, delay * (i + 1)))
    }
  }
}

/**
 * Generates embeddings for given texts individually (due to Hugging Face free-tier limits).
 * Returns early on critical failures but generally retries to handle rate limits.
 * 
 * @param {Array<string>} texts - The array of texts to embed
 * @returns {Promise<Array<Array<number>>>} Array of 384-dimension embeddings
 */
const generateEmbeddingsInBatches = async (texts) => {
  const embeddings = [];
  
  for (let i = 0; i < texts.length; i++) {
    const textSnippet = texts[i];
    
    // Wrap the Hugging Face call in retry to gracefully handle 429 rate limits
    const embedding = await withRetry(
      async () => {
        const response = await hfClient.featureExtraction({
          model: 'sentence-transformers/all-MiniLM-L6-v2',
          inputs: textSnippet,
        });

        // Some models return [ [embedding_values] ], while some return [embedding_values].
        // HfInference standardizes this but we check just in case.
        if (Array.isArray(response) && Array.isArray(response[0])) {
          return response[0];
        }
        return response;
      }
    );
    
    embeddings.push(embedding);
  }
  
  return embeddings;
};

module.exports = { generateEmbeddingsInBatches };
