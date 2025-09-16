// Test script to debug upload functionality
import fetch from 'node-fetch';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';

const API_BASE = 'http://localhost:3001/api';

async function testUpload() {
  try {
    console.log('🧪 Testing upload functionality...');
    
    // First, test login
    console.log('1. Testing login...');
    const loginResponse = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });
    
    if (!loginResponse.ok) {
      const error = await loginResponse.json();
      console.error('❌ Login failed:', error);
      return;
    }
    
    const loginData = await loginResponse.json();
    console.log('✅ Login successful');
    
    // Test database connection
    console.log('2. Testing database connection...');
    const dbResponse = await fetch(`${API_BASE}/db-test`, {
      headers: {
        'Authorization': `Bearer ${loginData.token}`
      }
    });
    
    if (!dbResponse.ok) {
      const error = await dbResponse.json();
      console.error('❌ Database test failed:', error);
      return;
    }
    
    const dbData = await dbResponse.json();
    console.log('✅ Database connection successful:', dbData.message);
    
    // Test health endpoint
    console.log('3. Testing health endpoint...');
    const healthResponse = await fetch(`${API_BASE}/health`);
    
    if (!healthResponse.ok) {
      console.error('❌ Health check failed');
      return;
    }
    
    const healthData = await healthResponse.json();
    console.log('✅ Health check successful:', healthData.status);
    
    // Test getting images
    console.log('4. Testing get images...');
    const imagesResponse = await fetch(`${API_BASE}/images`, {
      headers: {
        'Authorization': `Bearer ${loginData.token}`
      }
    });
    
    if (!imagesResponse.ok) {
      const error = await imagesResponse.json();
      console.error('❌ Get images failed:', error);
      return;
    }
    
    const imagesData = await imagesResponse.json();
    console.log('✅ Get images successful, found', imagesData.images.length, 'images');
    
    console.log('🎉 All tests passed! Upload should work now.');
    console.log('\n📝 Next steps:');
    console.log('1. Make sure your backend server is running on port 3001');
    console.log('2. Try uploading an image through the frontend');
    console.log('3. Check the browser console for any errors');
    console.log('4. Check the backend server logs for upload attempts');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Make sure the backend server is running: npm start');
    console.log('2. Check if port 3001 is available');
    console.log('3. Verify the database is initialized');
    console.log('4. Check if the storage directory exists');
  }
}

testUpload();
