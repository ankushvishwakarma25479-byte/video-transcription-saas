require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const { createClient } = require('@supabase/supabase-js');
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

    console.log('Uploading using fetch PUT...');
    try {
      const res = await fetch(data.signedUrl, {
        method: 'PUT',
        body: fileContent,
        headers: {
          'Content-Type': 'video/mp4'
        }
      });
      if (res.ok) {
        console.log('Upload success!', res.status);
      } else {
        const text = await res.text();
        console.error('Upload failed with fetch:', res.status, text);
        console.log('Trying with apikey header...');
        
        require('dotenv').config({ path: require('path').resolve(__dirname, '../client/.env') });
        const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
        
        const res2 = await fetch(data.signedUrl, {
          method: 'PUT',
          body: fileContent,
          headers: {
            'Content-Type': 'video/mp4',
            'apikey': anonKey,
            'Authorization': `Bearer ${anonKey}`
          }
        });
        if (res2.ok) {
           console.log('Upload success with apikey!', res2.status);
        } else {
           const text2 = await res2.text();
           console.error('Upload failed again:', res2.status, text2);
        }
      }
    } catch (err) {
      console.error('Network Error:', err);
    }
  } catch (e) {
    console.error(e);
  }
}

testUpload();
