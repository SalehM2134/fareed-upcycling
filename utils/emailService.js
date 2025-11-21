// utils/emailService.js
const nodemailer = require('nodemailer');
require('dotenv').config();

// Create email transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify connection
transporter.verify(function (error, success) {
  if (error) {
    console.error('❌ Email configuration error:', error);
  } else {
    console.log('✅ Email server is ready to send messages');
  }
});

async function sendDailyReport(reportPath, reportFilename, orderCount, totalCO2) {
  const mailOptions = {
    from: `"Fareed Upcycling" <${process.env.EMAIL_USER}>`,
    to: process.env.OWNER_EMAIL,
    subject: `📊 Daily Fareed Orders Report - ${new Date().toLocaleDateString()}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #5d15bc 0%, #944BBB 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">فريد Fareed</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Daily Orders Report</p>
        </div>
        
        <div style="padding: 30px; background: #f7f6f8;">
          <h2 style="color: #14080E; margin-top: 0;">Summary for ${new Date().toLocaleDateString()}</h2>
          
          <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;">
                  <strong>📦 Total Orders:</strong>
                </td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">
                  <span style="color: #5d15bc; font-size: 24px; font-weight: bold;">${orderCount}</span>
                </td>
              </tr>
              <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;">
                  <strong>🌱 Total CO₂ Saved:</strong>
                </td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">
                  <span style="color: #28a745; font-size: 24px; font-weight: bold;">${totalCO2.toFixed(2)} kg</span>
                </td>
              </tr>
              <tr>
                <td style="padding: 10px;">
                  <strong>📅 Report Date:</strong>
                </td>
                <td style="padding: 10px; text-align: right;">
                  ${new Date().toLocaleString()}
                </td>
              </tr>
            </table>
          </div>

          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            The complete Excel report is attached to this email.
          </p>

          <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin-top: 20px;">
            <p style="margin: 0; color: #856404;">
              <strong>⚠️ Note:</strong> This is an automated report generated at 1:00 AM Cairo time daily.
            </p>
          </div>
        </div>

        <div style="background: #14080E; padding: 20px; text-align: center; color: #CAC4CE; font-size: 12px;">
          <p style="margin: 0;">© 2024 Fareed Upcycling Platform</p>
          <p style="margin: 5px 0 0 0;">Wear Your Story. Save the Planet.</p>
        </div>
      </div>
    `,
    attachments: [
      {
        filename: reportFilename,
        path: reportPath
      }
    ]
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Daily report email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending email:', error);
    return { success: false, error: error.message };
  }
}

// Send confirmation email to customer
async function sendOrderConfirmation(customerEmail, orderData) {
  const mailOptions = {
    from: `"Fareed Upcycling" <${process.env.EMAIL_USER}>`,
    to: customerEmail,
    subject: `✅ Order Confirmed - ${orderData.orderNumber}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #5d15bc 0%, #944BBB 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">🎨 Thank You!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Your order has been received</p>
        </div>
        
        <div style="padding: 30px; background: #f7f6f8;">
          <h2 style="color: #14080E;">Order Details</h2>
          
          <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Order Number:</strong></td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; color: #5d15bc; font-weight: bold;">${orderData.orderNumber}</td>
              </tr>
              <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Garment Type:</strong></td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${orderData.garmentType || 'Custom'} - ${orderData.garmentStyle || ''}</td>
              </tr>
              <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Size:</strong></td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${orderData.garmentSize || 'N/A'}</td>
              </tr>
              <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>CO₂ Saved:</strong></td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; color: #28a745; font-weight: bold;">${orderData.co2Saved ? orderData.co2Saved.toFixed(2) : '0.00'} kg</td>
              </tr>
              <tr>
                <td style="padding: 10px;"><strong>Order Date:</strong></td>
                <td style="padding: 10px; text-align: right;">${new Date().toLocaleString()}</td>
              </tr>
            </table>
          </div>

          <div style="background: #d1ecf1; border-left: 4px solid #0c5460; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #0c5460;">
              <strong>📞 What's Next?</strong><br>
              Our team will contact you within <strong>24 hours</strong> to discuss your design details and confirm the production timeline.
            </p>
          </div>

          <div style="text-align: center; margin-top: 30px;">
            <p style="color: #666; font-size: 14px;">Thank you for choosing sustainable fashion! 🌱</p>
          </div>
        </div>

        <div style="background: #14080E; padding: 20px; text-align: center; color: #CAC4CE; font-size: 12px;">
          <p style="margin: 0;">© 2024 Fareed Upcycling</p>
          <p style="margin: 5px 0 0 0;">Questions? Reply to this email</p>
        </div>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Confirmation email sent to customer:', customerEmail);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending confirmation email:', error);
    return { success: false, error: error.message };
  }
}

module.exports = { sendDailyReport, sendOrderConfirmation };