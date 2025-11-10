# Pest Control Booking API

## Environment Variables Required

Add these in Railway dashboard:

```
PORT=3001
NODE_ENV=production

# Database (Neon PostgreSQL)
DATABASE_URL=postgresql://[PROVIDED_BY_NEON]

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=moirascott01@gmail.com
SMTP_PASS=[YOUR_GMAIL_APP_PASSWORD]
EMAIL_FROM=moirascott01@gmail.com
ADMIN_EMAIL=admin@yourlocaltermiteandpestcontrol.com.au

# GoHighLevel
GHL_API_KEY=[YOUR_GHL_API_KEY]
GHL_LOCATION_ID=[YOUR_GHL_LOCATION_ID]

# Gorilla Desk
GORILLADESK_API_KEY=[YOUR_GORILLADESK_API_KEY]
GORILLADESK_API_URL=https://api.gorilladesk.com

# CORS
FRONTEND_URL=https://[YOUR_NETLIFY_SITE].netlify.app
```

## Deployment

1. Push to GitHub
2. Connect to Railway
3. Add environment variables
4. Deploy

