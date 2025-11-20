# Fix: Not Receiving OTP Email

## Problem
You're not receiving the 6-digit OTP code via email after entering your password.

## Solution: Update Magic Link Email Template

The issue is that Supabase's **Magic Link** email template needs to be configured to show the OTP code instead of just a link. By default, it sends a magic link, but we need it to display `{{ .Token }}` which contains the 6-digit code.

## Step-by-Step Instructions

### 1. Go to Supabase Dashboard
- Visit: https://supabase.com/dashboard
- Login with your account
- Select project: **aureus-360**

### 2. Navigate to Email Templates
- Click on **Authentication** in the left sidebar
- Click on **Email Templates**
- Find and click on **Magic Link** template

### 3. Update the Template
You have two options:

#### Option A: Use the Provided Template (Recommended)
1. Open the file: `magic_link_otp_template.html` in this directory
2. Copy the **entire content** of that file
3. Paste it into the Magic Link template editor in Supabase Dashboard
4. Click **Save**

#### Option B: Quick Fix (Minimal Template)
Replace the existing template with this simple version:

```html
<h2>Your Verification Code</h2>

<p>You have requested to sign in to Aureus 360 Admin.</p>

<p>Your 6-digit verification code is:</p>

<div style="background-color: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; border: 2px solid #d4af37;">
  <h1 style="font-size: 36px; letter-spacing: 8px; color: #1a1a2e; margin: 0; font-family: monospace; font-weight: bold;">
    {{ .Token }}
  </h1>
</div>

<p>This code will expire in 1 hour.</p>

<p>If you didn't request this code, please ignore this email.</p>
```

### 4. Important: Subject Line
Make sure the subject line is something like:
- "Your Aureus 360 Verification Code"
- Or: "Your 6-Digit Verification Code"

### 5. Test
1. Try logging in again
2. Check your email inbox (and spam folder)
3. You should now receive an email with the 6-digit code

## Additional Checks

### Check Email Settings
1. Go to **Authentication** → **Providers** → **Email**
2. Make sure **Enable email provider** is turned ON
3. Check if you have custom SMTP configured (if not, Supabase uses their default)

### Check Rate Limits
1. Go to **Authentication** → **Rate Limits**
2. Make sure you haven't exceeded the OTP rate limit
3. Default is: 1 OTP per 60 seconds per email

### Check Spam Folder
- Sometimes emails go to spam, especially if using Supabase's default SMTP
- Consider setting up custom SMTP for better deliverability

### Check Browser Console
Open browser DevTools (F12) and check the Console tab for any errors when clicking "Sign In". Look for:
- Network errors
- Supabase API errors
- Any error messages

## Still Not Working?

### Option 1: Check Supabase Logs
1. Go to **Logs** → **API Logs** in Supabase Dashboard
2. Look for errors related to email sending
3. Check for rate limit errors

### Option 2: Verify Email Address
Make sure the email address you're using is correct and exists in the `auth.users` table.

### Option 3: Test with Supabase CLI
You can test email sending directly:

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login
supabase login

# Link your project
supabase link --project-ref mbrthcsgrkvgqchjykjy

# Check email configuration
supabase status
```

### Option 4: Use Custom SMTP
For better deliverability, set up custom SMTP:
1. Go to **Authentication** → **Providers** → **Email**
2. Scroll to **SMTP Settings**
3. Configure your SMTP provider (SendGrid, AWS SES, etc.)

## Quick Verification Checklist

- [ ] Magic Link template includes `{{ .Token }}`
- [ ] Email provider is enabled
- [ ] Not exceeding rate limits
- [ ] Checked spam folder
- [ ] Email address is correct
- [ ] No errors in browser console
- [ ] No errors in Supabase logs

## Need Help?

If you're still having issues:
1. Check the browser console for errors
2. Check Supabase Dashboard → Logs → API Logs
3. Verify the email template was saved correctly
4. Try requesting a new code (wait 60 seconds between requests)







