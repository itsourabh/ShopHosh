const Ad = require('../model/adModel');

const getActiveAds = async (_req, res) => {
    try {
        return res.json(await Ad.find({ active: true }).sort({ createdAt: -1 }));
    } catch (error) {
        console.error('Failed to load active ads:', error);
        return res.status(500).json({ message: 'Unable to load promotions' });
    }
};

const getAdminAds = async (_req, res) => {
    try {
        return res.json(await Ad.find({}).sort({ createdAt: -1 }));
    } catch (error) {
        console.error('Failed to load admin ads:', error);
        return res.status(500).json({ message: 'Unable to load ads' });
    }
};

const createAd = async (req, res) => {
    try {
        const { title, message, discountPercent = 0, discountCode = '', active = true } = req.body || {};
        const ad = await Ad.create({ title, message, discountPercent: Number(discountPercent), discountCode, active: active === true || active === 'true' });
        return res.status(201).json(ad);
    } catch (error) {
        return res.status(400).json({ message: error.message || 'Unable to create ad' });
    }
};

const updateAd = async (req, res) => {
    try {
        const ad = await Ad.findById(req.params.id);
        if (!ad) return res.status(404).json({ message: 'Ad not found' });
        const { title, message, discountPercent, discountCode, active } = req.body || {};
        if (title !== undefined) ad.title = title;
        if (message !== undefined) ad.message = message;
        if (discountPercent !== undefined) ad.discountPercent = Number(discountPercent);
        if (discountCode !== undefined) ad.discountCode = discountCode;
        if (active !== undefined) ad.active = active === true || active === 'true';
        await ad.save();
        return res.json(ad);
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid ad ID' });
        return res.status(400).json({ message: error.message || 'Unable to update ad' });
    }
};

const deleteAd = async (req, res) => {
    try {
        const ad = await Ad.findByIdAndDelete(req.params.id);
        if (!ad) return res.status(404).json({ message: 'Ad not found' });
        return res.json({ message: 'Ad deleted' });
    } catch (_error) {
        return res.status(400).json({ message: 'Invalid ad ID' });
    }
};

module.exports = { getActiveAds, getAdminAds, createAd, updateAd, deleteAd };
