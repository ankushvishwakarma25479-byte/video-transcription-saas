const { Pinecone } = require('@pinecone-database/pinecone');

/**
 * Pinecone client instance
 * Configured using PINECONE_API_KEY and environment block.
 * WARNING: The index must be created with dimension 384 since we are using 
 * the sentence-transformers/all-MiniLM-L6-v2 model via Hugging Face.
 */
const pineconeClient = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

module.exports = { pineconeClient };
