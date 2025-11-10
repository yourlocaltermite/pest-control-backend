const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'bookings.db');
const db = new Database(dbPath);

// Create bookings table
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id TEXT UNIQUE NOT NULL,
    ghl_contact_id TEXT,
    
    -- Package Information
    package_id INTEGER NOT NULL,
    package_name TEXT NOT NULL,
    package_price REAL NOT NULL,
    
    -- Address Information
    address TEXT NOT NULL,
    suburb TEXT NOT NULL,
    postcode TEXT NOT NULL,
    state TEXT NOT NULL,
    
    -- Property Information
    dwelling_type TEXT NOT NULL,
    bedrooms TEXT NOT NULL,
    single_pest TEXT,
    bonus_pest TEXT,
    extra_five_six_bedrooms BOOLEAN DEFAULT 0,
    extra_two_storey BOOLEAN DEFAULT 0,
    extra_granny_flat BOOLEAN DEFAULT 0,
    
    -- Contact Information
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    preferred_day TEXT,
    preferred_time TEXT,
    special_instructions TEXT,
    
    -- Pricing
    base_price REAL NOT NULL,
    extras_cost REAL DEFAULT 0,
    total_price REAL NOT NULL,
    
    -- Status
    status TEXT DEFAULT 'pending',
    contacted BOOLEAN DEFAULT 0,
    
    -- Timestamps
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create callbacks table
db.exec(`
  CREATE TABLE IF NOT EXISTS callbacks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    callback_id TEXT UNIQUE NOT NULL,
    ghl_contact_id TEXT,
    
    -- Contact Information
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT,
    
    -- Status
    status TEXT DEFAULT 'pending',
    contacted BOOLEAN DEFAULT 0,
    
    -- Timestamps
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create index for faster queries
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
  CREATE INDEX IF NOT EXISTS idx_callbacks_created_at ON callbacks(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_callbacks_status ON callbacks(status);
`);

console.log('✅ Database initialized successfully');

module.exports = db;

