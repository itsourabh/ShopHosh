# Order invoices and shipping notifications

After Razorpay verifies an online payment, ShopHosh emails the customer a PDF invoice. For cash-on-delivery orders, the customer can download the PDF invoice from the order confirmation page; it marks the total due on delivery. When an admin saves a carrier tracking ID and marks the order shipped, ShopHosh emails and texts the tracking ID.

Admins can also resend a PDF invoice from the paid order card in Admin → Orders.

Every newly created order triggers an email and SMS to registered admin accounts. Online-order alerts are sent when the order is created, before payment is completed.

Admins configure public storefront copy and the manual UPI receiving ID under Admin → Website settings. Customers submit a UPI transaction reference with the order; the order stays unpaid until an admin verifies it and marks it paid. Marking a UPI order paid attempts to email the invoice to the customer. Invoice email/phone settings are public contact details printed on the PDF, not email credentials.

Configure these values in `backend/.env` (never commit real credentials):

- `EMAIL_USER` and `EMAIL_PASS`: Gmail sender and a Google App Password. Enable 2-Step Verification on the Google account and generate an App Password; a normal Gmail account password is rejected by SMTP.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_PHONE`: Twilio account credentials and the SMS-enabled sender number.
- `ADMIN_NOTIFICATION_EMAIL` and `ADMIN_NOTIFICATION_PHONE`: optional comma-separated alert recipients. When the email override is omitted, `EMAIL_USER` receives admin alerts; admin profile mobile numbers are used unless a phone override is set.

Admin alert phone numbers and customer mobile numbers must use E.164 format, including the country code (for example, `+919876543210`). Admin SMS is skipped until an admin number is configured. If a notification fails, the order remains saved and the failed delivery is logged by the backend.
