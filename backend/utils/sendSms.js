const sendSms = async (to, body) => {
    const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_PHONE } = process.env;
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_PHONE) {
        throw new Error('Twilio is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_PHONE.');
    }
    if (!/^\+[1-9]\d{7,14}$/.test(String(to || '').trim())) {
        throw new Error('Customer mobile number must include its country code in E.164 format.');
    }

    const twilio = require('twilio');
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    await client.messages.create({
        body,
        from: TWILIO_FROM_PHONE,
        to: String(to).trim()
    });
};

module.exports = sendSms;
