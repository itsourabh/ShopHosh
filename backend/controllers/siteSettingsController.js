const SiteSettings = require('../model/siteSettingsModel');

const editableFields = [
    'siteName',
    'siteTagline',
    'metaDescription',
    'aboutHeading',
    'aboutContent',
    'aboutExtra',
    'contactHeading',
    'contactContent',
    'contactEmail',
    'contactPhone',
    'invoiceEmail',
    'invoicePhone',
    'returnPolicy',
    'disclaimer',
    'upiId',
    'upiPayeeName',
    'upiInstructions'
];

const serializeSettings = (settings) => Object.fromEntries(
    editableFields.map((field) => [field, settings[field] || ''])
);

const getSettings = async (_req, res) => {
    try {
        const settings = await SiteSettings.findOne({ key: 'storefront' }).lean();
        if (settings) return res.json(serializeSettings(settings));
        return res.json(serializeSettings(new SiteSettings().toObject()));
    } catch (error) {
        console.error('Loading site settings failed:', error.message);
        return res.status(500).json({ message: 'Unable to load site settings' });
    }
};

const updateSettings = async (req, res) => {
    const body = req.body || {};
    const updates = {};
    for (const field of editableFields) {
        if (body[field] === undefined) continue;
        if (typeof body[field] !== 'string') {
            return res.status(400).json({ message: `${field} must be text` });
        }
        updates[field] = body[field].trim();
    }

    for (const field of ['contactEmail', 'invoiceEmail']) {
        if (updates[field] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates[field])) {
            return res.status(400).json({ message: `Enter a valid ${field === 'contactEmail' ? 'contact' : 'invoice'} email address` });
        }
    }
    for (const field of ['contactPhone', 'invoicePhone']) {
        if (updates[field] && !/^[+()\d\s.-]{7,30}$/.test(updates[field])) {
            return res.status(400).json({ message: `Enter a valid ${field === 'contactPhone' ? 'contact' : 'invoice'} phone number` });
        }
    }
    if (updates.upiId && !/^[A-Za-z0-9._-]{2,100}@[A-Za-z0-9.-]{2,100}$/.test(updates.upiId)) {
        return res.status(400).json({ message: 'Enter a valid UPI ID, such as name@bank' });
    }

    try {
        const settings = await SiteSettings.findOneAndUpdate(
            { key: 'storefront' },
            { $set: updates, $setOnInsert: { key: 'storefront' } },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        ).lean();
        return res.json({
            message: 'Store settings saved.',
            settings: serializeSettings(settings)
        });
    } catch (error) {
        console.error('Saving site settings failed:', error.message);
        return res.status(400).json({ message: error.message || 'Unable to save site settings' });
    }
};

module.exports = { getSettings, updateSettings };
