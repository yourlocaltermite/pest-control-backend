const axios = require('axios');
require('dotenv').config();

const GHL_API_URL = process.env.GHL_API_URL || 'https://services.leadconnectorhq.com';
const GHL_API_KEY = process.env.GHL_API_KEY;
const GHL_LOCATION_ID = process.env.GHL_LOCATION_ID;

class GHLClient {
  constructor() {
    this.client = axios.create({
      baseURL: GHL_API_URL,
      headers: {
        'Authorization': `Bearer ${GHL_API_KEY}`,
        'Content-Type': 'application/json',
        'Version': '2021-07-28'
      }
    });
  }

  /**
   * Create a contact in GoHighLevel
   */
  async createContact(contactData) {
    try {
      const payload = {
        locationId: GHL_LOCATION_ID,
        firstName: contactData.firstName,
        lastName: contactData.lastName,
        email: contactData.email,
        phone: contactData.phone,
        address1: contactData.address,
        city: contactData.suburb,
        state: contactData.state,
        postalCode: contactData.postcode,
        tags: contactData.tags || [],
        customFields: contactData.customFields || []
      };

      const response = await this.client.post('/contacts/', payload);
      return response.data;
    } catch (error) {
      console.error('❌ GHL API Error (Create Contact):', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Update a contact's custom fields
   */
  async updateContact(contactId, updates) {
    try {
      const response = await this.client.put(`/contacts/${contactId}`, updates);
      return response.data;
    } catch (error) {
      console.error('❌ GHL API Error (Update Contact):', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create a booking contact with all details
   */
  async createBookingContact(bookingData) {
    const customFields = [
      { key: 'booking_id', value: bookingData.bookingId },
      { key: 'package_name', value: bookingData.packageName },
      { key: 'package_price', value: bookingData.packagePrice.toString() },
      { key: 'total_price', value: bookingData.totalPrice.toString() },
      { key: 'service_address', value: `${bookingData.address}, ${bookingData.suburb}, ${bookingData.state} ${bookingData.postcode}` },
      { key: 'dwelling_type', value: bookingData.dwellingType },
      { key: 'bedrooms', value: bookingData.bedrooms },
      { key: 'preferred_day', value: bookingData.preferredDay || 'Not specified' },
      { key: 'preferred_time', value: bookingData.preferredTime || 'Not specified' },
      { key: 'special_instructions', value: bookingData.specialInstructions || 'None' }
    ];

    // Add property extras
    const extras = [];
    if (bookingData.extras?.fiveSixBedrooms) extras.push('5/6 Bedrooms');
    if (bookingData.extras?.twoStorey) extras.push('2 Storey');
    if (bookingData.extras?.grannyFlat) extras.push('Granny Flat');
    
    if (extras.length > 0) {
      customFields.push({ key: 'property_extras', value: extras.join(', ') });
    }

    // Add pest selections
    if (bookingData.singlePest) {
      customFields.push({ key: 'single_pest_selection', value: bookingData.singlePest });
    }
    if (bookingData.bonusPest) {
      customFields.push({ key: 'bonus_pest_selection', value: bookingData.bonusPest });
    }

    const contactData = {
      firstName: bookingData.firstName,
      lastName: bookingData.lastName,
      email: bookingData.email,
      phone: bookingData.phone,
      address: bookingData.address,
      suburb: bookingData.suburb,
      state: bookingData.state,
      postcode: bookingData.postcode,
      tags: ['New Booking', bookingData.packageName],
      customFields: customFields
    };

    return await this.createContact(contactData);
  }

  /**
   * Create a callback request contact
   */
  async createCallbackContact(callbackData) {
    const customFields = [
      { key: 'callback_id', value: callbackData.callbackId },
      { key: 'callback_message', value: callbackData.message || 'No message provided' }
    ];

    const nameParts = callbackData.name.split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || firstName;

    const contactData = {
      firstName: firstName,
      lastName: lastName,
      email: callbackData.email,
      phone: callbackData.phone,
      tags: ['Callback Request'],
      customFields: customFields
    };

    return await this.createContact(contactData);
  }

  /**
   * Create an opportunity (optional - for tracking sales pipeline)
   */
  async createOpportunity(contactId, opportunityData) {
    try {
      const payload = {
        locationId: GHL_LOCATION_ID,
        contactId: contactId,
        name: opportunityData.name,
        monetaryValue: opportunityData.value,
        pipelineId: opportunityData.pipelineId, // You'll need to get this from GHL
        pipelineStageId: opportunityData.stageId, // You'll need to get this from GHL
        status: 'open'
      };

      const response = await this.client.post('/opportunities/', payload);
      return response.data;
    } catch (error) {
      console.error('❌ GHL API Error (Create Opportunity):', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = new GHLClient();

