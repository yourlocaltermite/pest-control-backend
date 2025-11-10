const nodemailer = require('nodemailer');
require('dotenv').config();

class EmailService {
  constructor() {
    // For now, we'll use a simple configuration
    // User will need to configure SMTP settings or we can use a service like SendGrid
    this.transporter = null;
    this.adminEmail = process.env.ADMIN_EMAIL || 'admin@yourlocaltermiteandpestcontrol.com.au';
  }

  /**
   * Initialize email transporter
   * Note: This requires SMTP credentials to be configured
   */
  initializeTransporter() {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      console.log('✅ Email transporter initialized');
    } else {
      console.log('⚠️  Email not configured - emails will be logged to console only');
    }
  }

  /**
   * Send booking confirmation email to customer
   */
  async sendBookingConfirmation(bookingData) {
    const subject = '✅ Booking Confirmed - Your Local Termite & Pest Control';
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #DC2626;">Booking Confirmed!</h2>
        
        <p>Hi ${bookingData.firstName},</p>
        
        <p>Thank you for booking with Your Local Termite & Pest Control!</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #DC2626;">📋 BOOKING DETAILS</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0;"><strong>Package:</strong></td>
              <td style="padding: 8px 0;">${bookingData.packageName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Price:</strong></td>
              <td style="padding: 8px 0;">$${bookingData.totalPrice}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Address:</strong></td>
              <td style="padding: 8px 0;">${bookingData.address}, ${bookingData.suburb}, ${bookingData.state} ${bookingData.postcode}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Preferred Day:</strong></td>
              <td style="padding: 8px 0;">${bookingData.preferredDay || 'Not specified'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Preferred Time:</strong></td>
              <td style="padding: 8px 0;">${bookingData.preferredTime || 'Not specified'}</td>
            </tr>
          </table>
        </div>
        
        <div style="background: #EAB308; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #000;">📞 WHAT HAPPENS NEXT?</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li>We'll call you within 24 hours to confirm your appointment</li>
            <li>We'll answer any questions you have</li>
            <li>Payment is collected on the day of service (card, cash, or bank transfer)</li>
          </ul>
        </div>
        
        <div style="background: #27AE60; color: white; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center;">
          <strong>💰 NO PAYMENT REQUIRED TODAY</strong><br>
          Your booking is confirmed - we'll collect payment when we complete your service.
        </div>
        
        <div style="margin: 30px 0; padding: 20px; border-top: 2px solid #DC2626;">
          <h3 style="color: #DC2626;">📱 QUESTIONS?</h3>
          <p>Call us anytime: <strong>1800 556 225</strong><br>
          Email: <strong>admin@yourlocaltermiteandpestcontrol.com.au</strong></p>
        </div>
        
        <p>Thanks for choosing us!</p>
        
        <p><strong>Your Local Termite & Pest Control Team</strong><br>
        <a href="https://www.yourlocaltermiteandpestcontrol.com.au">www.yourlocaltermiteandpestcontrol.com.au</a></p>
      </div>
    `;

    return await this.sendEmail(bookingData.email, subject, html);
  }

  /**
   * Send booking alert to admin
   */
  async sendAdminBookingAlert(bookingData) {
    const subject = `🔔 NEW BOOKING: ${bookingData.firstName} ${bookingData.lastName}`;
    
    const extras = [];
    if (bookingData.extras?.fiveSixBedrooms) extras.push('5/6 Bedrooms');
    if (bookingData.extras?.twoStorey) extras.push('2 Storey');
    if (bookingData.extras?.grannyFlat) extras.push('Granny Flat');
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #DC2626;">NEW BOOKING RECEIVED!</h2>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">CUSTOMER DETAILS</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0;"><strong>Name:</strong></td>
              <td style="padding: 8px 0;">${bookingData.firstName} ${bookingData.lastName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Email:</strong></td>
              <td style="padding: 8px 0;">${bookingData.email}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Phone:</strong></td>
              <td style="padding: 8px 0;"><strong style="color: #DC2626; font-size: 18px;">${bookingData.phone}</strong></td>
            </tr>
          </table>
        </div>
        
        <div style="background: #EAB308; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">SERVICE DETAILS</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0;"><strong>Package:</strong></td>
              <td style="padding: 8px 0;">${bookingData.packageName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Price:</strong></td>
              <td style="padding: 8px 0;"><strong style="font-size: 18px;">$${bookingData.totalPrice}</strong></td>
            </tr>
          </table>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">PROPERTY DETAILS</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0;"><strong>Address:</strong></td>
              <td style="padding: 8px 0;">${bookingData.address}, ${bookingData.suburb}, ${bookingData.state} ${bookingData.postcode}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Dwelling Type:</strong></td>
              <td style="padding: 8px 0;">${bookingData.dwellingType}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Bedrooms:</strong></td>
              <td style="padding: 8px 0;">${bookingData.bedrooms}</td>
            </tr>
            ${extras.length > 0 ? `
            <tr>
              <td style="padding: 8px 0;"><strong>Extras:</strong></td>
              <td style="padding: 8px 0;">${extras.join(', ')}</td>
            </tr>
            ` : ''}
            ${bookingData.singlePest ? `
            <tr>
              <td style="padding: 8px 0;"><strong>Single Pest:</strong></td>
              <td style="padding: 8px 0;">${bookingData.singlePest}</td>
            </tr>
            ` : ''}
            ${bookingData.bonusPest ? `
            <tr>
              <td style="padding: 8px 0;"><strong>Bonus Pest:</strong></td>
              <td style="padding: 8px 0;">${bookingData.bonusPest}</td>
            </tr>
            ` : ''}
          </table>
        </div>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">PREFERENCES</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0;"><strong>Preferred Day:</strong></td>
              <td style="padding: 8px 0;">${bookingData.preferredDay || 'Not specified'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Preferred Time:</strong></td>
              <td style="padding: 8px 0;">${bookingData.preferredTime || 'Not specified'}</td>
            </tr>
            ${bookingData.specialInstructions ? `
            <tr>
              <td style="padding: 8px 0;"><strong>Special Instructions:</strong></td>
              <td style="padding: 8px 0;">${bookingData.specialInstructions}</td>
            </tr>
            ` : ''}
          </table>
        </div>
        
        <div style="background: #DC2626; color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">⚡ ACTION REQUIRED</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li>Call customer within 24 hours: <strong>${bookingData.phone}</strong></li>
            <li>Confirm appointment date/time</li>
            <li>Schedule technician</li>
            <li>Mark as confirmed in GHL</li>
          </ul>
        </div>
        
        <p><strong>Booking ID:</strong> ${bookingData.bookingId}<br>
        <strong>Received:</strong> ${new Date().toLocaleString('en-AU', { timeZone: 'Australia/Brisbane' })}</p>
      </div>
    `;

    return await this.sendEmail(this.adminEmail, subject, html);
  }

  /**
   * Send callback confirmation to customer
   */
  async sendCallbackConfirmation(callbackData) {
    const subject = 'We\'ll Call You Back Soon!';
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #DC2626;">We'll Call You Back Soon!</h2>
        
        <p>Hi ${callbackData.name.split(' ')[0]},</p>
        
        <p>Thanks for reaching out to Your Local Termite & Pest Control!</p>
        
        <p>We've received your callback request and will contact you within 24 hours to help you choose the perfect pest control solution.</p>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">📞 YOUR REQUEST</h3>
          <p style="margin: 0;">${callbackData.message || 'General inquiry'}</p>
        </div>
        
        <div style="background: #EAB308; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">📱 WE'LL CALL YOU AT</h3>
          <p style="margin: 0; font-size: 20px;"><strong>${callbackData.phone}</strong></p>
        </div>
        
        <div style="background: #27AE60; color: white; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center;">
          <strong>⏰ EXPECTED CALLBACK TIME</strong><br>
          Within 24 hours (usually much sooner!)
        </div>
        
        <div style="margin: 30px 0; padding: 20px; border-top: 2px solid #DC2626;">
          <h3 style="color: #DC2626;">In the meantime, you can also:</h3>
          <ul>
            <li>Call us directly: <strong>1800 556 225</strong></li>
            <li>Email us: <strong>admin@yourlocaltermiteandpestcontrol.com.au</strong></li>
            <li>Book online 24/7: <a href="https://book.yourlocaltermiteandpestcontrol.com.au">book.yourlocaltermiteandpestcontrol.com.au</a></li>
          </ul>
        </div>
        
        <p>Looking forward to speaking with you soon!</p>
        
        <p><strong>Your Local Termite & Pest Control Team</strong></p>
      </div>
    `;

    return await this.sendEmail(callbackData.email, subject, html);
  }

  /**
   * Send callback alert to admin
   */
  async sendAdminCallbackAlert(callbackData) {
    const subject = `📞 CALLBACK REQUEST: ${callbackData.name}`;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #DC2626;">CALLBACK REQUEST RECEIVED!</h2>
        
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">CUSTOMER DETAILS</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0;"><strong>Name:</strong></td>
              <td style="padding: 8px 0;">${callbackData.name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Email:</strong></td>
              <td style="padding: 8px 0;">${callbackData.email}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0;"><strong>Phone:</strong></td>
              <td style="padding: 8px 0;"><strong style="color: #DC2626; font-size: 18px;">${callbackData.phone}</strong></td>
            </tr>
          </table>
        </div>
        
        <div style="background: #EAB308; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">MESSAGE</h3>
          <p style="margin: 0;">${callbackData.message || 'No message provided'}</p>
        </div>
        
        <div style="background: #DC2626; color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">⚡ ACTION REQUIRED</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li>Call customer within 24 hours: <strong>${callbackData.phone}</strong></li>
            <li>Help them choose the right package</li>
            <li>Convert to booking if ready</li>
          </ul>
        </div>
        
        <p><strong>Request ID:</strong> ${callbackData.callbackId}<br>
        <strong>Received:</strong> ${new Date().toLocaleString('en-AU', { timeZone: 'Australia/Brisbane' })}</p>
      </div>
    `;

    return await this.sendEmail(this.adminEmail, subject, html);
  }

  /**
   * Generic email sending method
   */
  async sendEmail(to, subject, html) {
    const emailData = {
      from: `Your Local Termite & Pest Control <${this.adminEmail}>`,
      to: to,
      subject: subject,
      html: html
    };

    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail(emailData);
        console.log(`✅ Email sent to ${to}: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
      } catch (error) {
        console.error('❌ Email sending failed:', error);
        return { success: false, error: error.message };
      }
    } else {
      // Log email to console if SMTP not configured
      console.log('\n📧 EMAIL (Not sent - SMTP not configured):');
      console.log('To:', to);
      console.log('Subject:', subject);
      console.log('---');
      return { success: false, error: 'SMTP not configured' };
    }
  }
}

module.exports = new EmailService();

