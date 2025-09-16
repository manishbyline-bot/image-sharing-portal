import fetch from 'node-fetch';

// Test script to verify icon preview endpoint
async function testIconPreview() {
  try {
    console.log('Testing icon preview endpoint...');
    
    // First, get the list of icons
    const iconsResponse = await fetch('http://localhost:3001/api/icons', {
      headers: {
        'Authorization': 'Bearer test-token' // You'll need to replace this with a real token
      }
    });
    
    if (!iconsResponse.ok) {
      console.error('Failed to fetch icons:', iconsResponse.status, iconsResponse.statusText);
      return;
    }
    
    const iconsData = await iconsResponse.json();
    console.log('Found', iconsData.icons.length, 'icons');
    
    if (iconsData.icons.length > 0) {
      const firstIcon = iconsData.icons[0];
      console.log('Testing preview for icon:', firstIcon.name);
      console.log('Preview URL:', firstIcon.previewUrl);
      console.log('Thumbnail URL:', firstIcon.thumbnailUrl);
      
      // Test the preview endpoint
      const previewResponse = await fetch(`http://localhost:3001${firstIcon.previewUrl}`);
      
      if (previewResponse.ok) {
        console.log('✅ Preview endpoint working! Status:', previewResponse.status);
        console.log('Content-Type:', previewResponse.headers.get('content-type'));
        console.log('Content-Length:', previewResponse.headers.get('content-length'));
      } else {
        console.error('❌ Preview endpoint failed:', previewResponse.status, previewResponse.statusText);
      }
    } else {
      console.log('No icons found to test');
    }
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testIconPreview();
