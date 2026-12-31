# Order invoices and shipping notifications

After Razorpay verifies an online payment, ShopHosh emails the customer a PDF invoice. For cash-on-delivery orders, the customer can download the PDF invoice from the order confirmation page; it marks the total due on delivery. When an admin saves a carrier tracking ID and marks the order shipped, ShopHosh emails and texts the tracking ID.

Admins can also resend a PDF invoice from the paid order card in Admin → Orders.

Configure these values in the backend environment (never commit real credentials):

- `EMAIL_USER` and `EMAIL_PASS`: Gmail sender and a Gmail app password.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_PHONE`: Twilio account credentials and the SMS-enabled sender number.

Customer mobile numbers must be stored in E.164 format, including the country code (for example, `+919876543210`). If an email or SMS notification fails, payment/order state remains saved and the admin response reports the delivery error. A later retry can send channels that have not yet been delivered.
