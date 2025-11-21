// database.js - SQLite Database Setup
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'database.sqlite');

// Create database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ Database connection error:', err.message);
  } else {
    console.log('✅ Connected to SQLite database');
  }
});

// Create tables
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orderNumber TEXT UNIQUE NOT NULL,
      fullName TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      garmentType TEXT,
      garmentStyle TEXT,
      garmentSize TEXT,
      garmentCount INTEGER,
      deliveryMethod TEXT,
      designDescription TEXT,
      designDrawing TEXT,
      referenceImagesCount INTEGER DEFAULT 0,
      co2Saved REAL DEFAULT 0,
      totalWeight REAL DEFAULT 0,
      garmentDetails TEXT,
      certificateName TEXT,
      packaging TEXT,
      paymentMethod TEXT,
      shareImpact INTEGER DEFAULT 1,
      payload TEXT NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('❌ Error creating orders table:', err.message);
    } else {
      console.log('✅ Orders table ready');
    }
  });
});

// Database helper functions
const dbHelpers = {
  insertOrder: (orderData, callback) => {
    const sql = `
      INSERT INTO orders (
        orderNumber, fullName, email, phone, address,
        garmentType, garmentStyle, garmentSize, garmentCount,
        deliveryMethod, designDescription, designDrawing,
        referenceImagesCount, co2Saved, totalWeight,
        garmentDetails, certificateName, packaging,
        paymentMethod, shareImpact, payload
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      orderData.orderNumber,
      orderData.fullName,
      orderData.email,
      orderData.phone,
      orderData.address,
      orderData.garmentType,
      orderData.garmentStyle,
      orderData.garmentSize,
      orderData.garmentCount,
      orderData.deliveryMethod,
      orderData.designDescription,
      orderData.designDrawing,
      orderData.referenceImagesCount,
      orderData.co2Saved,
      orderData.totalWeight,
      orderData.garmentDetails,
      orderData.certificateName,
      orderData.packaging,
      orderData.paymentMethod,
      orderData.shareImpact,
      orderData.payload
    ];

    db.run(sql, params, function(err) {
      if (err) {
        callback(err, null);
      } else {
        callback(null, { id: this.lastID, orderNumber: orderData.orderNumber });
      }
    });
  },

  getOrderByNumber: (orderNumber, callback) => {
    const sql = 'SELECT * FROM orders WHERE orderNumber = ?';
    db.get(sql, [orderNumber], callback);
  },

  getAllOrders: (callback) => {
    const sql = 'SELECT * FROM orders ORDER BY createdAt DESC';
    db.all(sql, [], callback);
  },

  getOrdersByDateRange: (startDate, endDate, callback) => {
    const sql = `
      SELECT * FROM orders 
      WHERE DATE(createdAt) BETWEEN DATE(?) AND DATE(?)
      ORDER BY createdAt DESC
    `;
    db.all(sql, [startDate, endDate], callback);
  },

  getTodaysOrders: (callback) => {
    const sql = `
      SELECT * FROM orders 
      WHERE DATE(createdAt) = DATE('now', 'localtime')
      ORDER BY createdAt DESC
    `;
    db.all(sql, [], callback);
  },

  getOrdersCount: (callback) => {
    const sql = 'SELECT COUNT(*) as count FROM orders';
    db.get(sql, [], callback);
  },

  getTotalCO2Saved: (callback) => {
    const sql = 'SELECT SUM(co2Saved) as total FROM orders';
    db.get(sql, [], callback);
  }
};

module.exports = { db, dbHelpers };