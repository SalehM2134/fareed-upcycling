// routes/designRoutes.js - API Routes for Design Submissions
const express = require('express');
const router = express.Router();
const { dbHelpers } = require('../database');

// POST /api/submit-design - Submit new design order
router.post('/submit-design', async (req, res) => {
  try {
    const submissionData = req.body;

    // Validate required fields
    if (!submissionData.personalInfo || !submissionData.personalInfo.email) {
      return res.status(400).json({
        success: false,
        error: 'Missing required personal information'
      });
    }

    // Generate order number if not provided
    const orderNumber = submissionData.orderNumber || `FAREED-${Date.now()}`;

    // Prepare order data for database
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
      designDrawing: submissionData.designVision?.canvasDrawing || '',
      referenceImagesCount: submissionData.designVision?.totalImages || 0,
      co2Saved: submissionData.environmentalImpact?.totalCO2Saved || 0,
      totalWeight: submissionData.environmentalImpact?.totalWeight || 0,
      garmentDetails: JSON.stringify(submissionData.environmentalImpact?.garments || []),
      certificateName: submissionData.checkout?.certificateName || submissionData.personalInfo.fullName,
      packaging: submissionData.checkout?.packaging || 'eco',
      paymentMethod: submissionData.checkout?.paymentMethod || 'instapay',
      shareImpact: submissionData.checkout?.shareImpact ? 1 : 0,
      payload: JSON.stringify(submissionData)
    };

    // Insert into database
    dbHelpers.insertOrder(orderData, (err, result) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({
          success: false,
          error: 'Failed to save order',
          details: err.message
        });
      }

      console.log('✅ Order saved:', result.orderNumber);

      res.status(201).json({
        success: true,
        message: 'Design submitted successfully!',
        orderNumber: result.orderNumber,
        orderId: result.id,
        co2Saved: orderData.co2Saved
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

// GET /api/orders - Get all orders
router.get('/orders', (req, res) => {
  dbHelpers.getAllOrders((err, orders) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, orders, count: orders.length });
  });
});

// GET /api/orders/:orderNumber - Get single order by order number
router.get('/orders/:orderNumber', (req, res) => {
  dbHelpers.getOrderByNumber(req.params.orderNumber, (err, order) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    res.json({ success: true, order });
  });
});

module.exports = router;