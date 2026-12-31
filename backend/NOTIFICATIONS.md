# Order invoices and shipping notifications

After Razorpay verifies an online payment, ShopHosh emails the customer a PDF invoice. For cash-on-delivery orders, the customer can download the PDF invoice from the order confirmation page; it marks the total due on delivery. When an admin saves a carrier tracking ID and marks the order shipped, ShopHosh emails and texts the tracking ID.

Admins can also resend a PDF invoice from the paid order card in Admin → Orders.

Every newly created order triggers an email and SMS to registered admin accounts. Online-order alerts are sent when the order is created, before payment is completed.

Configure these values in the backend environment (never commit real credentials):

- `EMAIL_USER` and `EMAIL_PASS`: Gmail sender and a Gmail app password.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_PHONE`: Twilio account credentials and the SMS-enabled sender number.

Customer and admin mobile numbers must be stored in E.164 format, including the country code (for example, `+919876543210`). If a notification fails, the order remains saved and the failed delivery is logged by the backend.
