const axios = require('axios');

class GorillaDesk {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.gorilladesk.com/v1';
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Create a customer in Gorilla Desk
   * @param {Object} bookingData - Booking data from the form
   * @returns {Promise<Object>} - Created customer data
   */
  async createCustomer(bookingData) {
    try {
      // Generate account number (timestamp-based)
      const accountNumber = `WEB${Date.now()}`;

      // Parse name
      const nameParts = bookingData.name.trim().split(' ');
      const firstName = nameParts[0] || 'Unknown';
      const lastName = nameParts.slice(1).join(' ') || 'Customer';

      // Prepare customer data
      const customerData = {
        account_number: accountNumber,
        first_name: firstName,
        last_name: lastName,
        status: 'lead', // New bookings are leads
        email: bookingData.email,
        phones: [
          {
            type: 'Mn5Akndr0P', // Mobile phone type ID from Gorilla Desk
            phone: bookingData.phone
          }
        ],
        location: {
          name: 'Service Location',
          address_to: bookingData.name,
          address_line_1: bookingData.address,
          address_line_2: bookingData.unit || '',
          city: bookingData.suburb || '',
          state: bookingData.state || 'QLD',
          zip: bookingData.postcode || '',
          county: '',
          billing_to: bookingData.name,
          billing_address_line_1: bookingData.address,
          billing_address_line_2: bookingData.unit || '',
          billing_city: bookingData.suburb || '',
          billing_state: bookingData.state || 'QLD',
          billing_zip: bookingData.postcode || '',
          latitude: '',
          longitude: '',
          note: this.formatBookingNote(bookingData)
        }
      };

      console.log('Creating customer in Gorilla Desk:', {
        name: bookingData.name,
        email: bookingData.email,
        package: bookingData.package
      });

      const response = await this.client.post('/customers', customerData);

      console.log('✅ Customer created in Gorilla Desk:', response.data);

      return {
        success: true,
        customerId: response.data.data.id,
        accountNumber: accountNumber,
        data: response.data
      };

    } catch (error) {
      console.error('❌ Gorilla Desk API Error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      return {
        success: false,
        error: error.message,
        details: error.response?.data
      };
    }
  }

  /**
   * Format booking details as a note
   * @param {Object} bookingData 
   * @returns {string}
   */
  formatBookingNote(bookingData) {
    const notes = [];
    
    notes.push(`=== WEBSITE BOOKING ===`);
    notes.push(`Package: ${bookingData.package}`);
    notes.push(`Price: $${bookingData.price}`);
    notes.push(`Preferred Day: ${bookingData.preferredDay || 'Not specified'}`);
    notes.push(`Preferred Time: ${bookingData.preferredTime || 'Not specified'}`);
    
    if (bookingData.pestType) {
      notes.push(`Pest Type: ${bookingData.pestType}`);
    }
    
    if (bookingData.instructions) {
      notes.push(`\nSpecial Instructions:\n${bookingData.instructions}`);
    }
    
    notes.push(`\nBooking ID: ${bookingData.bookingId}`);
    notes.push(`Submitted: ${new Date().toLocaleString('en-AU', { timeZone: 'Australia/Brisbane' })}`);
    
    return notes.join('\n');
  }

  /**
   * Create a customer note
   * @param {string} customerId 
   * @param {string} note 
   */
  async createNote(customerId, note) {
    try {
      const response = await this.client.post(`/customers/${customerId}/notes`, {
        note: note
      });

      console.log('✅ Note added to customer in Gorilla Desk');
      return { success: true, data: response.data };

    } catch (error) {
      console.error('❌ Error creating note in Gorilla Desk:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle callback request
   * @param {Object} callbackData 
   */
  async createCallbackLead(callbackData) {
    try {
      const accountNumber = `CALLBACK${Date.now()}`;

      const nameParts = callbackData.name.trim().split(' ');
      const firstName = nameParts[0] || 'Unknown';
      const lastName = nameParts.slice(1).join(' ') || 'Customer';

      const customerData = {
        account_number: accountNumber,
        first_name: firstName,
        last_name: lastName,
        status: 'lead',
        email: callbackData.email || '',
        phones: [
          {
            type: 'Mn5Akndr0P', // Mobile phone type ID from Gorilla Desk
            phone: callbackData.phone
          }
        ],
        location: {
          name: 'Callback Request',
          address_to: callbackData.name,
          address_line_1: 'Address not provided',
          city: '',
          state: 'QLD',
          zip: '',
          note: `=== CALLBACK REQUEST ===\nRequested: ${new Date().toLocaleString('en-AU', { timeZone: 'Australia/Brisbane' })}\nSource: Website Landing Page`
        }
      };

      console.log('Creating callback lead in Gorilla Desk:', callbackData.name);

      const response = await this.client.post('/customers', customerData);

      console.log('✅ Callback lead created in Gorilla Desk:', response.data);

      return {
        success: true,
        customerId: response.data.data.id,
        accountNumber: accountNumber,
        data: response.data
      };

    } catch (error) {
      console.error('❌ Gorilla Desk callback error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = GorillaDesk;

