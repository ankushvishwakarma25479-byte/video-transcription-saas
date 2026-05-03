require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const { createClient } = require('@supabase/supabase-js');

/**
 * Supabase Storage Client instance
 * Configured using environment variables:
 * SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */
console.log('=== Supabase Storage Client Initialization ===');
console.log('SUPABASE_URL:', process.env.SUPABASE_URL);
console.log('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '***loaded***' : '***MISSING***');
console.log('===============================================');

const supabaseClient = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = { supabaseClient };
