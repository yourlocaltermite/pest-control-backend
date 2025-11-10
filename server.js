const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require(process.env.DATABASE_URL ? './database-pg' : './database');
const ghlClient = require('./ghl-client');
const ghlWebhook = require('./ghl-webhook');
const emailService = require('./email-service');
const GorillaDesk = require('./gorilladesk-client');

// Initialize Gorilla Desk client
const gorillaDeskClient = new GorillaDesk(process.env.GORILLADESK_API_KEY);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));
app.use(express.json());

// Serve static files from public directory
app.use(express.static('public'));

// Initialize email service
emailService.initializeTransporter();

// Helper function to generate booking ID
function generateBookingId() {
  const date = new Date();
  const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `BK-${dateStr}-${random}`;
}

// Helper function to generate callback ID
function generateCallbackId() {
  const date = new Date();
  const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `CB-${dateStr}-${random}`;
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'Pest Control Booking API'
  });
});

// POST /api/bookings - Create new booking
app.post('/api/bookings', async (req, res) => {
  try {
    const bookingData = req.body;
    const bookingId = generateBookingId();

    console.log('📝 New booking request received:', bookingId);

    // Prepare data for database
    const dbData = {
      booking_id: bookingId,
      package_id: bookingData.package.id,
      package_name: bookingData.package.name,
      package_price: bookingData.package.price,
      address: bookingData.address.address || bookingData.address.street,
      suburb: bookingData.address.suburb,
      postcode: bookingData.address.postcode,
      state: bookingData.address.state,
      dwelling_type: bookingData.property.dwellingType,
      bedrooms: bookingData.property.bedrooms,
      single_pest: bookingData.property.singlePest || null,
      bonus_pest: bookingData.property.bonusPest || null,
      extra_five_six_bedrooms: bookingData.property.extras?.fiveSixBedrooms ? 1 : 0,
      extra_two_storey: bookingData.property.extras?.twoStorey ? 1 : 0,
      extra_granny_flat: bookingData.property.extras?.grannyFlat ? 1 : 0,
      first_name: bookingData.contact.firstName,
      last_name: bookingData.contact.lastName,
      email: bookingData.contact.email,
      phone: bookingData.contact.phone,
      preferred_day: bookingData.contact.preferredDay || null,
      preferred_time: bookingData.contact.preferredTime || null,
      special_instructions: bookingData.contact.specialInstructions || null,
      base_price: bookingData.pricing.base || bookingData.pricing.basePrice,
      extras_cost: bookingData.pricing.extras || 0,
      total_price: bookingData.pricing.total
    };

    // Insert into database
    const stmt = db.prepare(`
      INSERT INTO bookings (
        booking_id, package_id, package_name, package_price,
        address, suburb, postcode, state,
        dwelling_type, bedrooms, single_pest, bonus_pest,
        extra_five_six_bedrooms, extra_two_storey, extra_granny_flat,
        first_name, last_name, email, phone,
        preferred_day, preferred_time, special_instructions,
        base_price, extras_cost, total_price
      ) VALUES (
        @booking_id, @package_id, @package_name, @package_price,
        @address, @suburb, @postcode, @state,
        @dwelling_type, @bedrooms, @single_pest, @bonus_pest,
        @extra_five_six_bedrooms, @extra_two_storey, @extra_granny_flat,
        @first_name, @last_name, @email, @phone,
        @preferred_day, @preferred_time, @special_instructions,
        @base_price, @extras_cost, @total_price
      )
    `);

    stmt.run(dbData);
    console.log('✅ Booking saved to database');

    // GoHighLevel integration disabled per user request
    // let ghlContactId = null;
    // try {
    //   const ghlData = {...};
    //   const ghlResponse = await ghlClient.createBookingContact(ghlData);
    //   ghlContactId = ghlResponse.contact?.id || ghlResponse.id;
    //   if (ghlContactId) {
    //     db.prepare('UPDATE bookings SET ghl_contact_id = ? WHERE booking_id = ?')
    //       .run(ghlContactId, bookingId);
    //     console.log('✅ Contact created in GoHighLevel:', ghlContactId);
    //   }
    // } catch (ghlError) {
    //   console.error('⚠️  GHL API integration failed (booking saved locally):', ghlError.message);
    // }
    console.log('ℹ️  GoHighLevel integration disabled');

    // Try webhook integration as fallback/alternative
    try {
      const webhookData = {
        bookingId: bookingId,
        packageId: bookingData.package.id,
        packageName: bookingData.package.name,
        packagePrice: bookingData.package.price,
        firstName: bookingData.contact.firstName,
        lastName: bookingData.contact.lastName,
        email: bookingData.contact.email,
        phone: bookingData.contact.phone,
        address: bookingData.address.address || bookingData.address.street,
        suburb: bookingData.address.suburb,
        state: bookingData.address.state,
        postcode: bookingData.address.postcode,
        dwellingType: bookingData.property.dwellingType,
        bedrooms: bookingData.property.bedrooms,
        singlePest: bookingData.property.singlePest,
        bonusPest: bookingData.property.bonusPest,
        extras: bookingData.property.extras,
        preferredDay: bookingData.contact.preferredDay,
        preferredTime: bookingData.contact.preferredTime,
        specialInstructions: bookingData.contact.specialInstructions,
        basePrice: bookingData.pricing.basePrice,
        extrasPrice: bookingData.pricing.extras,
        totalPrice: bookingData.pricing.total
      };
      
      await ghlWebhook.sendBookingWebhook(webhookData);
    } catch (webhookError) {
      console.error('⚠️  GHL webhook failed:', webhookError.message);
    }

    // Create customer in Gorilla Desk
    let gorillaDeskCustomerId = null;
    try {
      const gorillaDeskData = {
        bookingId: bookingId,
        name: `${bookingData.contact.firstName} ${bookingData.contact.lastName}`,
        email: bookingData.contact.email,
        phone: bookingData.contact.phone,
        address: bookingData.address.address || bookingData.address.street,
        unit: '',
        suburb: bookingData.address.suburb,
        state: bookingData.address.state,
        postcode: bookingData.address.postcode,
        package: bookingData.package.name,
        price: bookingData.pricing.total,
        preferredDay: bookingData.contact.preferredDay,
        preferredTime: bookingData.contact.preferredTime,
        pestType: bookingData.property.singlePest || bookingData.property.bonusPest || '',
        instructions: bookingData.contact.specialInstructions || ''
      };

      const gorillaDeskResponse = await gorillaDeskClient.createCustomer(gorillaDeskData);
      
      if (gorillaDeskResponse.success) {
        gorillaDeskCustomerId = gorillaDeskResponse.customerId;
        // Update database with Gorilla Desk customer ID
        db.prepare('UPDATE bookings SET gorilladesk_customer_id = ? WHERE booking_id = ?')
          .run(gorillaDeskCustomerId, bookingId);
        console.log('✅ Customer created in Gorilla Desk:', gorillaDeskCustomerId);
      }
    } catch (gorillaDeskError) {
      console.error('⚠️  Gorilla Desk integration failed (booking saved locally):', gorillaDeskError.message);
    }

    // Send emails
    const emailData = {
      bookingId: bookingId,
      packageName: bookingData.package.name,
      totalPrice: bookingData.pricing.total,
      firstName: bookingData.contact.firstName,
      lastName: bookingData.contact.lastName,
      email: bookingData.contact.email,
      phone: bookingData.contact.phone,
      address: bookingData.address.address || bookingData.address.street,
      suburb: bookingData.address.suburb,
      state: bookingData.address.state,
      postcode: bookingData.address.postcode,
      dwellingType: bookingData.property.dwellingType,
      bedrooms: bookingData.property.bedrooms,
      singlePest: bookingData.property.singlePest,
      bonusPest: bookingData.property.bonusPest,
      extras: bookingData.property.extras,
      preferredDay: bookingData.contact.preferredDay,
      preferredTime: bookingData.contact.preferredTime,
      specialInstructions: bookingData.contact.specialInstructions
    };

    // Send confirmation to customer
    emailService.sendBookingConfirmation(emailData).catch(err => 
      console.error('Email error (customer):', err.message)
    );

    // Send alert to admin
    emailService.sendAdminBookingAlert(emailData).catch(err => 
      console.error('Email error (admin):', err.message)
    );

    // Return success response
    res.json({
      success: true,
      bookingId: bookingId,
      message: 'Booking confirmed! We\'ll call you within 24 hours.'
    });

  } catch (error) {
    console.error('❌ Booking error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process booking. Please try again or call us at 1800 556 225.'
    });
  }
});

// POST /api/callbacks - Create callback request
app.post('/api/callbacks', async (req, res) => {
  try {
    const callbackData = req.body;
    const callbackId = generateCallbackId();

    console.log('📞 New callback request received:', callbackId);

    // Insert into database
    const stmt = db.prepare(`
      INSERT INTO callbacks (callback_id, name, phone, email, message)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(
      callbackId,
      callbackData.name,
      callbackData.phone,
      callbackData.email,
      callbackData.message || null
    );
    console.log('✅ Callback request saved to database');

    // Create contact in GoHighLevel
    let ghlContactId = null;
    try {
      const ghlData = {
        callbackId: callbackId,
        name: callbackData.name,
        email: callbackData.email,
        phone: callbackData.phone,
        message: callbackData.message
      };

      const ghlResponse = await ghlClient.createCallbackContact(ghlData);
      ghlContactId = ghlResponse.contact?.id || ghlResponse.id;
      
      // Update database with GHL contact ID
      if (ghlContactId) {
        db.prepare('UPDATE callbacks SET ghl_contact_id = ? WHERE callback_id = ?')
          .run(ghlContactId, callbackId);
        console.log('✅ Contact created in GoHighLevel:', ghlContactId);
      }
    } catch (ghlError) {
      console.error('⚠️  GHL API integration failed (callback saved locally):', ghlError.message);
    }

    // Try webhook integration as fallback/alternative
    try {
      const webhookData = {
        callbackId: callbackId,
        name: callbackData.name,
        email: callbackData.email,
        phone: callbackData.phone,
        message: callbackData.message
      };
      
      await ghlWebhook.sendCallbackWebhook(webhookData);
    } catch (webhookError) {
      console.error('⚠️  GHL webhook failed:', webhookError.message);
    }

    // Create customer in Gorilla Desk
    let gorillaDeskCustomerId = null;
    try {
      const gorillaDeskData = {
        bookingId: bookingId,
        name: `${bookingData.contact.firstName} ${bookingData.contact.lastName}`,
        email: bookingData.contact.email,
        phone: bookingData.contact.phone,
        address: bookingData.address.address || bookingData.address.street,
        unit: '',
        suburb: bookingData.address.suburb,
        state: bookingData.address.state,
        postcode: bookingData.address.postcode,
        package: bookingData.package.name,
        price: bookingData.pricing.total,
        preferredDay: bookingData.contact.preferredDay,
        preferredTime: bookingData.contact.preferredTime,
        pestType: bookingData.property.singlePest || bookingData.property.bonusPest || '',
        instructions: bookingData.contact.specialInstructions || ''
      };

      const gorillaDeskResponse = await gorillaDeskClient.createCustomer(gorillaDeskData);
      
      if (gorillaDeskResponse.success) {
        gorillaDeskCustomerId = gorillaDeskResponse.customerId;
        // Update database with Gorilla Desk customer ID
        db.prepare('UPDATE bookings SET gorilladesk_customer_id = ? WHERE booking_id = ?')
          .run(gorillaDeskCustomerId, bookingId);
        console.log('✅ Customer created in Gorilla Desk:', gorillaDeskCustomerId);
      }
    } catch (gorillaDeskError) {
      console.error('⚠️  Gorilla Desk integration failed (booking saved locally):', gorillaDeskError.message);
    }

    // Send emails
    const emailData = {
      callbackId: callbackId,
      name: callbackData.name,
      email: callbackData.email,
      phone: callbackData.phone,
      message: callbackData.message
    };

    // Send confirmation to customer
    emailService.sendCallbackConfirmation(emailData).catch(err => 
      console.error('Email error (customer):', err.message)
    );

    // Send alert to admin
    emailService.sendAdminCallbackAlert(emailData).catch(err => 
      console.error('Email error (admin):', err.message)
    );

    // Return success response
    res.json({
      success: true,
      callbackId: callbackId,
      ghlContactId: ghlContactId,
      message: 'We\'ll call you back within 24 hours!'
    });

  } catch (error) {
    console.error('❌ Callback error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process callback request. Please try again or call us at 1800 556 225.'
    });
  }
});

// GET /api/bookings - List all bookings (for admin)
app.get('/api/bookings', (req, res) => {
  try {
    const bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all();
    res.json({ success: true, bookings });
  } catch (error) {
    console.error('❌ Error fetching bookings:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch bookings' });
  }
});

// GET /api/callbacks - List all callbacks (for admin)
app.get('/api/callbacks', (req, res) => {
  try {
    const callbacks = db.prepare('SELECT * FROM callbacks ORDER BY created_at DESC').all();
    res.json({ success: true, callbacks });
  } catch (error) {
    console.error('❌ Error fetching callbacks:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch callbacks' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Pest Control Booking API running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
  console.log(`📝 Bookings endpoint: http://localhost:${PORT}/api/bookings`);
  console.log(`📞 Callbacks endpoint: http://localhost:${PORT}/api/callbacks`);
  console.log(`\n✅ Database initialized`);
  console.log(`✅ GoHighLevel integration ready`);
  console.log(`${emailService.transporter ? '✅' : '⚠️ '} Email service ${emailService.transporter ? 'ready' : 'not configured'}\n`);
});

module.exports = app;

