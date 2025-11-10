const axios = require('axios');
require('dotenv').config();

/**
 * GoHighLevel Webhook Integration
 * 
 * This sends booking data to GHL via webhook instead of API
 * Works better for sub-accounts that have API restrictions
 */

class GHLWebhook {
  constructor() {
    // GHL webhook URL will be configured in .env
    this.webhookUrl = process.env.GHL_WEBHOOK_URL;
  }

  /**
   * Send booking data to GHL via webhook
   */
  async sendBookingWebhook(bookingData) {
    if (!this.webhookUrl) {
      console.log('⚠️  GHL webhook URL not configured - skipping webhook');
      return { success: false, error: 'Webhook URL not configured' };
    }

    try {
      // Prepare webhook payload
      const payload = {
        event: 'new_booking',
        timestamp: new Date().toISOString(),
        booking: {
          // Booking ID
          bookingId: bookingData.bookingId,
          
          // Contact Information
          firstName: bookingData.firstName,
          lastName: bookingData.lastName,
          email: bookingData.email,
          phone: bookingData.phone,
          
          // Address
          address: bookingData.address,
          suburb: bookingData.suburb,
          state: bookingData.state,
          postcode: bookingData.postcode,
          fullAddress: `${bookingData.address}, ${bookingData.suburb}, ${bookingData.state} ${bookingData.postcode}`,
          
          // Package Details
          packageId: bookingData.packageId,
          packageName: bookingData.packageName,
          packagePrice: bookingData.packagePrice,
          
          // Property Details
          dwellingType: bookingData.dwellingType,
          bedrooms: bookingData.bedrooms,
          singlePest: bookingData.singlePest || 'N/A',
          bonusPest: bookingData.bonusPest || 'N/A',
          
          // Extras
          extraFiveSixBedrooms: bookingData.extras?.fiveSixBedrooms || false,
          extraTwoStorey: bookingData.extras?.twoStorey || false,
          extraGrannyFlat: bookingData.extras?.grannyFlat || false,
          extrasDescription: this.formatExtras(bookingData.extras),
          
          // Preferences
          preferredDay: bookingData.preferredDay || 'Not specified',
          preferredTime: bookingData.preferredTime || 'Not specified',
          specialInstructions: bookingData.specialInstructions || 'None',
          
          // Pricing
          basePrice: bookingData.basePrice,
          extrasPrice: bookingData.extrasPrice || 0,
          totalPrice: bookingData.totalPrice,
          
          // Tags for GHL
          tags: ['New Booking', bookingData.packageName, 'Website Lead']
        }
      };

      // Send webhook
      const response = await axios.post(this.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 second timeout
      });

      console.log('✅ Webhook sent to GoHighLevel successfully');
      return { success: true, response: response.data };

    } catch (error) {
      console.error('❌ Webhook error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send callback request to GHL via webhook
   */
  async sendCallbackWebhook(callbackData) {
    if (!this.webhookUrl) {
      console.log('⚠️  GHL webhook URL not configured - skipping webhook');
      return { success: false, error: 'Webhook URL not configured' };
    }

    try {
      const nameParts = callbackData.name.split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || firstName;

      // Prepare webhook payload
      const payload = {
        event: 'callback_request',
        timestamp: new Date().toISOString(),
        callback: {
          callbackId: callbackData.callbackId,
          firstName: firstName,
          lastName: lastName,
          fullName: callbackData.name,
          email: callbackData.email,
          phone: callbackData.phone,
          message: callbackData.message || 'No message provided',
          tags: ['Callback Request', 'Website Lead']
        }
      };

      // Send webhook
      const response = await axios.post(this.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      console.log('✅ Callback webhook sent to GoHighLevel successfully');
      return { success: true, response: response.data };

    } catch (error) {
      console.error('❌ Callback webhook error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Format extras for display
   */
  formatExtras(extras) {
    if (!extras) return 'None';
    
    const extrasList = [];
    if (extras.fiveSixBedrooms) extrasList.push('5/6 Bedrooms');
    if (extras.twoStorey) extrasList.push('2 Storey');
    if (extras.grannyFlat) extrasList.push('Granny Flat');
    
    return extrasList.length > 0 ? extrasList.join(', ') : 'None';
  }

  /**
   * Test webhook connection
   */
  async testWebhook() {
    if (!this.webhookUrl) {
      return { success: false, error: 'Webhook URL not configured' };
    }

    try {
      const testPayload = {
        event: 'test',
        timestamp: new Date().toISOString(),
        message: 'Test webhook from Pest Control API'
      };

      const response = await axios.post(this.webhookUrl, testPayload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });

      return { success: true, response: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new GHLWebhook();

