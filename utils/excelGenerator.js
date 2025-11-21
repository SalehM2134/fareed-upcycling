// utils/excelGenerator.js
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

async function generateDailyReport(orders) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Daily Orders');

  // Define columns
  worksheet.columns = [
    { header: 'Order Number', key: 'orderNumber', width: 20 },
    { header: 'Date', key: 'createdAt', width: 20 },
    { header: 'Customer Name', key: 'fullName', width: 25 },
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Phone', key: 'phone', width: 20 },
    { header: 'Address', key: 'address', width: 40 },
    { header: 'Garment Type', key: 'garmentType', width: 15 },
    { header: 'Style', key: 'garmentStyle', width: 15 },
    { header: 'Size', key: 'garmentSize', width: 15 },
    { header: 'Quantity', key: 'garmentCount', width: 10 },
    { header: 'Delivery Method', key: 'deliveryMethod', width: 15 },
    { header: 'CO₂ Saved (kg)', key: 'co2Saved', width: 15 },
    { header: 'Weight (kg)', key: 'totalWeight', width: 15 },
    { header: 'Design Description', key: 'designDescription', width: 50 },
    { header: 'Packaging', key: 'packaging', width: 15 },
    { header: 'Payment Method', key: 'paymentMethod', width: 15 }
  ];

  // Style header row
  worksheet.getRow(1).font = { bold: true, size: 12 };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF5d15bc' }
  };
  worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

  // Add data
  orders.forEach(order => {
    worksheet.addRow({
      orderNumber: order.orderNumber,
      createdAt: new Date(order.createdAt).toLocaleString(),
      fullName: order.fullName,
      email: order.email,
      phone: order.phone || 'N/A',
      address: order.address || 'N/A',
      garmentType: order.garmentType || 'N/A',
      garmentStyle: order.garmentStyle || 'N/A',
      garmentSize: order.garmentSize || 'N/A',
      garmentCount: order.garmentCount || 1,
      deliveryMethod: order.deliveryMethod || 'N/A',
      co2Saved: order.co2Saved ? order.co2Saved.toFixed(2) : '0.00',
      totalWeight: order.totalWeight ? order.totalWeight.toFixed(2) : '0.00',
      designDescription: order.designDescription || 'No description',
      packaging: order.packaging || 'eco',
      paymentMethod: order.paymentMethod || 'instapay'
    });
  });

  // Add summary at the bottom
  const summaryRowNum = worksheet.rowCount + 2;
  worksheet.getCell(`A${summaryRowNum}`).value = 'SUMMARY';
  worksheet.getCell(`A${summaryRowNum}`).font = { bold: true, size: 14 };

  const totalOrders = orders.length;
  const totalCO2 = orders.reduce((sum, order) => sum + (order.co2Saved || 0), 0);
  const totalWeight = orders.reduce((sum, order) => sum + (order.totalWeight || 0), 0);

  worksheet.getCell(`A${summaryRowNum + 1}`).value = `Total Orders: ${totalOrders}`;
  worksheet.getCell(`A${summaryRowNum + 2}`).value = `Total CO₂ Saved: ${totalCO2.toFixed(2)} kg`;
  worksheet.getCell(`A${summaryRowNum + 3}`).value = `Total Weight Upcycled: ${totalWeight.toFixed(2)} kg`;

  // Generate filename
  const today = new Date().toISOString().split('T')[0];
  const filename = `fareed-orders-${today}.xlsx`;
  const filepath = path.join(__dirname, '../reports', filename);

  // Ensure reports directory exists
  const reportsDir = path.join(__dirname, '../reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  // Write file
  await workbook.xlsx.writeFile(filepath);

  return { filepath, filename };
}

module.exports = { generateDailyReport };