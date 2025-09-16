import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

console.log('🧪 Testing icon display functionality...');

try {
  // Login as admin
  console.log('1. Logging in as admin...');
  const loginResponse = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: 'admin',
      password: 'admin123'
    })
  });

  if (!loginResponse.ok) {
    console.log('❌ Admin login failed');
    process.exit(1);
  }

  const loginData = await loginResponse.json();
  console.log('✅ Admin login successful');

  // Test icons API to see current icons
  console.log('\n2. Testing icons API...');
  const iconsResponse = await fetch('http://localhost:3001/api/icons', {
    headers: {
      'Authorization': `Bearer ${loginData.token}`
    }
  });

  if (iconsResponse.ok) {
    const iconsData = await iconsResponse.json();
    console.log('✅ Icons API successful!');
    console.log(`📊 Found ${iconsData.icons.length} icons`);
    
    if (iconsData.icons.length > 0) {
      const firstIcon = iconsData.icons[0];
      console.log('\n📋 First icon details:');
      console.log(`  - ID: ${firstIcon.id}`);
      console.log(`  - Name: ${firstIcon.name}`);
      console.log(`  - Original Name: ${firstIcon.original_name}`);
      console.log(`  - File Type: ${firstIcon.file_type}`);
      console.log(`  - File Size: ${firstIcon.file_size} bytes`);
      console.log(`  - Style: ${firstIcon.style}`);
      console.log(`  - Tags: ${JSON.stringify(firstIcon.tags)}`);
      console.log(`  - Preview URL: ${firstIcon.previewUrl}`);
      console.log(`  - Download URL: ${firstIcon.downloadUrl}`);
      console.log(`  - File Path: ${firstIcon.file_path}`);
      
      // Test preview URL
      console.log('\n3. Testing preview URL...');
      const previewResponse = await fetch(firstIcon.previewUrl);
      if (previewResponse.ok) {
        console.log('✅ Preview URL accessible');
        console.log(`  - Content-Type: ${previewResponse.headers.get('content-type')}`);
        console.log(`  - Content-Length: ${previewResponse.headers.get('content-length')}`);
      } else {
        console.log('❌ Preview URL not accessible');
        console.log(`  - Status: ${previewResponse.status}`);
      }
    } else {
      console.log('📝 No icons found in database');
    }
  } else {
    console.log('❌ Icons API failed');
    const errorData = await iconsResponse.json();
    console.log('Error:', errorData);
  }

} catch (error) {
  console.error('❌ Test failed:', error.message);
  console.error('Stack:', error.stack);
}

process.exit(0);

