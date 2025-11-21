// test-email.js
console.log('Testing nodemailer installation...\n');

try {
  console.log('1. Requiring nodemailer...');
  const nodemailer = require('nodemailer');
  
  console.log('2. nodemailer loaded:', typeof nodemailer);
  console.log('3. createTransport exists:', typeof nodemailer.createTransport);
  
  console.log('4. Creating transporter...');
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: { user: 'test@test.com', pass: 'testpass' }
  });
  
  console.log('5. ✅ Transporter created successfully!\n');
  console.log('nodemailer is working correctly.');
  
} catch (error) {
  console.error('❌ Error:', error.message);
}