// utils/cloudinaryConfig.js
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Upload base64 image with retry logic
async function uploadBase64Image(base64String, folder = 'fareed-designs', retries = 2) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      console.log(`  🔄 Upload attempt ${attempt}/${retries}...`);
      
      const result = await cloudinary.uploader.upload(base64String, {
        folder: folder,
        resource_type: 'auto',
        quality: 'auto:low',  // Lower quality for faster upload
        fetch_format: 'auto',
        timeout: 60000,  // 60 second timeout
        transformation: [
          { width: 1000, crop: 'limit' },  // Max 1000px
          { quality: 'auto:low' }  // Automatic low quality
        ]
      });
      
      console.log(`  ✅ Upload successful (${(result.bytes / 1024).toFixed(0)}KB)`);
      
      return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        size: result.bytes
      };
    } catch (error) {
      console.error(`  ⚠️ Upload attempt ${attempt} failed:`, error.message);
      
      if (attempt === retries) {
        throw error;
      }
      
      // Wait before retry (exponential backoff)
      const waitTime = attempt * 2000; // 2s, 4s, etc.
      console.log(`  ⏳ Waiting ${waitTime/1000}s before retry...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
}

// Delete image from Cloudinary
async function deleteImage(publicId) {
  try {
    await cloudinary.uploader.destroy(publicId);
    console.log('✅ Image deleted from Cloudinary:', publicId);
  } catch (error) {
    console.error('❌ Cloudinary delete error:', error);
  }
}

if (process.env.CLOUDINARY_CLOUD_NAME) {
  console.log('✅ Cloudinary configured for cloud:', process.env.CLOUDINARY_CLOUD_NAME);
} else {
  console.warn('⚠️  Cloudinary not configured - images will not be uploaded');
}

module.exports = { uploadBase64Image, deleteImage, cloudinary };