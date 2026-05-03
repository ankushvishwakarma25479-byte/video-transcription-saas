require('dotenv').config({ path: require('path').resolve(__dirname, 'server/.env') });
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');
const fs = require('fs');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function testUpload() {
  try {
    const s3Key = `videos/test-user/test-video-${Date.now()}.mp4`;
    console.log('Generating signed URL for', s3Key);
    const { data, error } = await supabase.storage.from('videos').createSignedUploadUrl(s3Key);
    
    if (error) {
      console.error('Error generating URL:', error);
      return;
    }

    console.log('Signed URL:', data.signedUrl);

    // Create a dummy file
    fs.writeFileSync('test_video.mp4', 'dummy content');
    const fileContent = fs.readFileSync('test_video.mp4');

    console.log('Uploading using axios PUT...');
    try {
      const res = await axios.put(data.signedUrl, fileContent, {
        headers: {
          'Content-Type': 'video/mp4'
        }
      });
      console.log('Upload success!', res.status);
    } catch (err) {
      console.error('Upload failed with axios:', err.response?.status, err.response?.data);
      console.log('Trying with apikey header...');
      
      // Let's try to find VITE_SUPABASE_ANON_KEY from client/.env
      require('dotenv').config({ path: require('path').resolve(__dirname, 'client/.env') });
      const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
      
      try {
        const res2 = await axios.put(data.signedUrl, fileContent, {
          headers: {
            'Content-Type': 'video/mp4',
            'apikey': anonKey,
            'Authorization': `Bearer ${anonKey}`
          }
        });
        console.log('Upload success with apikey!', res2.status);
      } catch (err2) {
        console.error('Upload failed again:', err2.response?.status, err2.response?.data);
      }
    }
  } catch (e) {
    console.error(e);
  }
}

testUpload();
