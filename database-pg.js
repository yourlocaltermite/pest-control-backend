const { Pool } = require('pg');

// Create PostgreSQL connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Initialize database tables
async function initDatabase() {
  const client = await pool.connect();
  
  try {
    // Create bookings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        booking_id TEXT UNIQUE NOT NULL,
        ghl_contact_id TEXT,
        gorilladesk_customer_id TEXT,
        
        -- Package Information
        package_id INTEGER NOT NULL,
        package_name TEXT NOT NULL,
        package_price DECIMAL(10,2) NOT NULL,
        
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
        extra_five_six_bedrooms BOOLEAN DEFAULT FALSE,
        extra_two_storey BOOLEAN DEFAULT FALSE,
        extra_granny_flat BOOLEAN DEFAULT FALSE,
        
        -- Contact Information
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        preferred_day TEXT,
        preferred_time TEXT,
        special_instructions TEXT,
        
        -- Pricing
        base_price DECIMAL(10,2) NOT NULL,
        extras_cost DECIMAL(10,2) DEFAULT 0,
        total_price DECIMAL(10,2) NOT NULL,
        
        -- Status
        status TEXT DEFAULT 'pending',
        contacted BOOLEAN DEFAULT FALSE,
        
        -- Timestamps
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create callbacks table
    await client.query(`
      CREATE TABLE IF NOT EXISTS callbacks (
        id SERIAL PRIMARY KEY,
        callback_id TEXT UNIQUE NOT NULL,
        ghl_contact_id TEXT,
        
        -- Contact Information
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT,
        
        -- Status
        status TEXT DEFAULT 'pending',
        contacted BOOLEAN DEFAULT FALSE,
        
        -- Timestamps
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
      CREATE INDEX IF NOT EXISTS idx_callbacks_created_at ON callbacks(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_callbacks_status ON callbacks(status);
    `);

    console.log('✅ PostgreSQL database initialized successfully');
  } finally {
    client.release();
  }
}

// Wrapper functions to match SQLite API
const db = {
  prepare: (sql) => {
    return {
      run: async (...params) => {
        const client = await pool.connect();
        try {
          // Convert SQLite placeholders (?) to PostgreSQL ($1, $2, etc.)
          let pgSql = sql;
          let paramIndex = 1;
          pgSql = pgSql.replace(/\?/g, () => `$${paramIndex++}`);
          
          const result = await client.query(pgSql, params);
          return { changes: result.rowCount, lastInsertRowid: result.rows[0]?.id };
        } finally {
          client.release();
        }
      },
      get: async (...params) => {
        const client = await pool.connect();
        try {
          let pgSql = sql;
          let paramIndex = 1;
          pgSql = pgSql.replace(/\?/g, () => `$${paramIndex++}`);
          
          const result = await client.query(pgSql, params);
          return result.rows[0];
        } finally {
          client.release();
        }
      },
      all: async (...params) => {
        const client = await pool.connect();
        try {
          let pgSql = sql;
          let paramIndex = 1;
          pgSql = pgSql.replace(/\?/g, () => `$${paramIndex++}`);
          
          const result = await client.query(pgSql, params);
          return result.rows;
        } finally {
          client.release();
        }
      }
    };
  }
};

// Initialize on module load
initDatabase().catch(console.error);

module.exports = db;

