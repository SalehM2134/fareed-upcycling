require('dotenv').config();
console.log('🔍 Cloudinary Config:', {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY ? 'SET ✅' : 'MISSING ❌',
  apiSecret: process.env.CLOUDINARY_API_SECRET ? 'SET ✅' : 'MISSING ❌'
});
// server.js - Main Express Server with Cloudinary Integration
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');
const { dbHelpers } = require('./database');
const { generateDailyReport } = require('./utils/excelGenerator');
const { sendDailyReport, sendOrderConfirmation } = require('./utils/emailService');
const { uploadBase64Image } = require('./utils/cloudinaryConfig');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware - Using express.json instead of body-parser
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.url}`);
  next();
});

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Enhanced submit endpoint with Cloudinary image upload
app.post('/api/submit-design', async (req, res) => {
  try {
    console.log('🎯 Submit design endpoint hit');
    const submissionData = req.body;

    // Validate required fields
    if (!submissionData.personalInfo || !submissionData.personalInfo.email) {
      return res.status(400).json({
        success: false,
        error: 'Missing required personal information'
      });
    }

    const orderNumber = submissionData.orderNumber || `FAREED-${Date.now()}`;
    console.log(`📦 Processing order: ${orderNumber}`);

    // Upload canvas drawing to Cloudinary
    let canvasImageUrl = null;
    if (submissionData.designVision?.canvasDrawing) {
      try {
        console.log('📤 Uploading canvas drawing to Cloudinary...');
        const uploadResult = await uploadBase64Image(
          submissionData.designVision.canvasDrawing,
          `fareed-designs/${orderNumber}`
        );
        canvasImageUrl = uploadResult.url;
        console.log('✅ Canvas drawing uploaded:', canvasImageUrl);
      } catch (uploadError) {
        console.error('⚠️ Canvas upload failed, continuing without it:', uploadError.message);
      }
    }

    // Upload reference images to Cloudinary
let referenceImageUrls = [];
if (submissionData.designVision?.referenceImages?.length > 0) {
  console.log(`📤 Uploading ${submissionData.designVision.referenceImages.length} reference images...`);
  
  try {
    const uploadPromises = submissionData.designVision.referenceImages.map(async (img, index) => {
      try {
        // Check if image data exists in different possible formats
        const imageData = img.preview || img.data || img;
        
        if (!imageData || typeof imageData !== 'string') {
          console.error(`  ⚠️ Reference image ${index + 1}: Invalid image data format`);
          return null;
        }
        
        console.log(`  📤 Uploading reference image ${index + 1}...`);
        const result = await uploadBase64Image(
          imageData,
          `fareed-designs/${orderNumber}/references`
        );
        console.log(`  ✅ Reference image ${index + 1} uploaded`);
        return {
          url: result.url,
          name: img.name || `reference-${index + 1}`,
          publicId: result.publicId
        };
      } catch (err) {
        console.error(`  ⚠️ Reference image ${index + 1} failed:`, err.message);
        console.error(`  📊 Image object:`, JSON.stringify(img).substring(0, 100) + '...');
        return null;
      }
    });
    
    const results = await Promise.all(uploadPromises);
    referenceImageUrls = results.filter(r => r !== null);
    console.log(`✅ Uploaded ${referenceImageUrls.length} of ${submissionData.designVision.referenceImages.length} reference images`);
  } catch (uploadError) {
    console.error('⚠️ Reference images upload failed:', uploadError.message);
  }
}

    // Prepare order data with Cloudinary URLs (not base64)
    const orderData = {
      orderNumber: orderNumber,
      fullName: submissionData.personalInfo.fullName || '',
      email: submissionData.personalInfo.email,
      phone: submissionData.personalInfo.phone || '',
      address: submissionData.personalInfo.address || '',
      garmentType: submissionData.garmentDetails?.type || '',
      garmentStyle: submissionData.garmentDetails?.style || '',
      garmentSize: submissionData.garmentDetails?.size || '',
      garmentCount: submissionData.garmentDetails?.count || 1,
      deliveryMethod: submissionData.garmentDetails?.deliveryMethod || '',
      designDescription: submissionData.designVision?.description || '',
      designDrawing: canvasImageUrl, // Cloudinary URL instead of base64
      referenceImagesCount: referenceImageUrls.length,
      co2Saved: submissionData.environmentalImpact?.totalCO2Saved || 0,
      totalWeight: submissionData.environmentalImpact?.totalWeight || 0,
      garmentDetails: JSON.stringify(submissionData.environmentalImpact?.garments || []),
      certificateName: submissionData.checkout?.certificateName || submissionData.personalInfo.fullName,
      packaging: submissionData.checkout?.packaging || 'eco',
      paymentMethod: submissionData.checkout?.paymentMethod || 'instapay',
      shareImpact: submissionData.checkout?.shareImpact ? 1 : 0,
      payload: JSON.stringify({
        ...submissionData,
        designVision: {
          ...submissionData.designVision,
          canvasDrawing: canvasImageUrl, // Replace base64 with URL
          referenceImages: referenceImageUrls // Replace base64 array with URL array
        }
      })
    };

    // Insert into database
    dbHelpers.insertOrder(orderData, async (err, result) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({
          success: false,
          error: 'Failed to save order',
          details: err.message
        });
      }

      // Send confirmation email to customer
      try {
        await sendOrderConfirmation(orderData.email, orderData);
        console.log('📧 Confirmation email sent to:', orderData.email);
      } catch (emailError) {
        console.error('⚠️ Email sending failed:', emailError.message);
        // Continue even if email fails
      }

      console.log('✅ Order saved successfully:', result.orderNumber);

      res.status(201).json({
        success: true,
        message: 'Design submitted successfully! Check your email for confirmation.',
        orderNumber: result.orderNumber,
        orderId: result.id,
        co2Saved: orderData.co2Saved,
        imageUrls: {
          canvas: canvasImageUrl,
          references: referenceImageUrls.map(img => img.url)
        }
      });
    });

  } catch (error) {
    console.error('❌ Server error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
});

// Get all orders
app.get('/api/orders', (req, res) => {
  dbHelpers.getAllOrders((err, orders) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, orders, count: orders.length });
  });
});

// Get single order by order number
app.get('/api/orders/:orderNumber', (req, res) => {
  dbHelpers.getOrderByNumber(req.params.orderNumber, (err, order) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    
    // Parse payload to get image URLs
    let images = null;
    try {
      const payload = JSON.parse(order.payload);
      images = {
        canvas: payload.designVision?.canvasDrawing,
        references: payload.designVision?.referenceImages || []
      };
    } catch (e) {
      console.error('Error parsing order payload:', e);
    }
    
    res.json({ success: true, order, images });
  });
});

// Manual report generation endpoint (for testing)
app.get('/api/generate-report', async (req, res) => {
  try {
    dbHelpers.getTodaysOrders(async (err, orders) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      if (orders.length === 0) {
        return res.json({ 
          success: true, 
          message: 'No orders today',
          orderCount: 0 
        });
      }

      const totalCO2 = orders.reduce((sum, order) => sum + (order.co2Saved || 0), 0);
      const { filepath, filename } = await generateDailyReport(orders);
      
      const emailResult = await sendDailyReport(filepath, filename, orders.length, totalCO2);

      res.json({
        success: true,
        message: 'Report generated and sent',
        orderCount: orders.length,
        totalCO2: totalCO2.toFixed(2),
        emailSent: emailResult.success,
        filename: filename
      });
    });
  } catch (error) {
    console.error('❌ Error generating report:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Cron job for daily reports at 1:00 AM Cairo time
const cronSchedule = process.env.REPORT_CRON_SCHEDULE || '0 1 * * *';
cron.schedule(cronSchedule, async () => {
  console.log('🕐 Running daily report job at', new Date().toLocaleString());
  
  dbHelpers.getTodaysOrders(async (err, orders) => {
    if (err) {
      console.error('❌ Error fetching orders:', err);
      return;
    }

    if (orders.length === 0) {
      console.log('ℹ️ No orders today, skipping report');
      return;
    }

    try {
      const totalCO2 = orders.reduce((sum, order) => sum + (order.co2Saved || 0), 0);
      const { filepath, filename } = await generateDailyReport(orders);
      await sendDailyReport(filepath, filename, orders.length, totalCO2);
      
      console.log(`✅ Daily report sent: ${orders.length} orders, ${totalCO2.toFixed(2)} kg CO₂ saved`);
    } catch (error) {
      console.error('❌ Error in daily report job:', error);
    }
  });
}, {
  timezone: process.env.TIMEZONE || "Africa/Cairo"
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime(),
    cloudinaryConfigured: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY)
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.path });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({ 
    success: false, 
    error: 'Internal server error',
    message: err.message 
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 ========================================');
  console.log(`✅ Fareed Upcycling Platform Server`);
  console.log(`✅ Running on: http://localhost:${PORT}`);
  console.log(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`✅ Cloudinary: ${process.env.CLOUDINARY_CLOUD_NAME ? 'Configured ✅' : 'Not configured ⚠️'}`);
  console.log(`✅ Cron schedule: ${cronSchedule}`);
  console.log(`✅ Timezone: ${process.env.TIMEZONE || 'Africa/Cairo'}`);
  console.log('🚀 ========================================\n');
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('👋 SIGINT signal received: closing HTTP server');
  process.exit(0);
});