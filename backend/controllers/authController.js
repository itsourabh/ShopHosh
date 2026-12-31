const bcrypt = require("bcryptjs");
const crypto = require('crypto');
const jwt = require("jsonwebtoken");
const User = require("../model/User");
const sendEmail = require('../utils/sendMail');

const createToken = (user) => jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
);

const createEmailOtp = () => crypto.randomInt(100000, 1000000).toString();
const hashEmailOtp = (otp) => crypto.createHash('sha256').update(otp).digest('hex');

const sendVerificationCode = async (user, otp, { waitForDelivery = true } = {}) => {
    user.emailOtpHash = hashEmailOtp(otp);
    user.emailOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.emailOtpAttempts = 0;
    user.emailOtpSentAt = new Date();
    await user.save();
    const delivery = sendEmail(
        user.email,
        'Your ShopHosh verification code',
        `Hi ${user.name},\n\nYour ShopHosh verification code is ${otp}. It expires in 10 minutes.`
    );
    if (waitForDelivery) {
        await delivery;
        return;
    }

    delivery.catch((error) => {
        console.error('Registration verification email failed:', error.message);
        return User.updateOne(
            { _id: user._id, emailOtpHash: hashEmailOtp(otp) },
            { $set: { emailOtpSentAt: null } }
        ).catch((updateError) => {
            console.error('Resetting verification email cooldown failed:', updateError.message);
        });
    });
};

const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser?.verified) {
            return res.status(400).json({ message: "User already exists" });
        }
        const hashedPassword = await bcrypt.hash(password, 12);
        const user = existingUser || new User({ name: name.trim(), email: normalizedEmail });
        user.name = name.trim();
        user.password = hashedPassword;
        user.verified = false;
        await sendVerificationCode(user, createEmailOtp(), { waitForDelivery: false });
        return res.status(201).json({
            message: 'Account setup is ready. Your verification code is being sent; if it does not arrive, use Resend code.',
            email: user.email,
            requiresVerification: true
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "User already exists" });
        }
        console.error("Registration failed:", error);
        return res.status(500).json({ message: "Unable to register user" });
    }
};

const verifyEmailOtp = async (req, res) => {
    const { email, otp } = req.body || {};
    if (!email || !/^\d{6}$/.test(String(otp || ''))) {
        return res.status(400).json({ message: 'Email and a 6-digit verification code are required' });
    }
    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+emailOtpHash');
        if (!user) return res.status(404).json({ message: 'Account not found' });
        if (user.verified) return res.status(400).json({ message: 'Email is already verified. Please log in.' });
        if (!user.emailOtpHash || !user.emailOtpExpiresAt || user.emailOtpExpiresAt < new Date()) {
            return res.status(400).json({ message: 'Code expired. Request a new verification code.' });
        }
        if (user.emailOtpAttempts >= 5) {
            return res.status(429).json({ message: 'Too many incorrect attempts. Request a new code.' });
        }
        const expected = Buffer.from(user.emailOtpHash, 'hex');
        const received = Buffer.from(hashEmailOtp(String(otp)), 'hex');
        if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
            user.emailOtpAttempts += 1;
            await user.save();
            return res.status(400).json({ message: 'Incorrect verification code' });
        }
        user.verified = true;
        user.emailOtpHash = undefined;
        user.emailOtpExpiresAt = undefined;
        user.emailOtpAttempts = 0;
        await user.save();
        return res.json({ message: 'Email verified successfully. You can now log in.' });
    } catch (error) {
        console.error('Email verification failed:', error.message);
        return res.status(500).json({ message: 'Unable to verify email' });
    }
};

const resendEmailOtp = async (req, res) => {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ message: 'Email is required' });
    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) return res.status(404).json({ message: 'Account not found' });
        if (user.verified) return res.status(400).json({ message: 'Email is already verified. Please log in.' });
        if (user.emailOtpSentAt && Date.now() - user.emailOtpSentAt.getTime() < 60 * 1000) {
            return res.status(429).json({ message: 'Wait a minute before requesting another code.' });
        }
        await sendVerificationCode(user, createEmailOtp());
        return res.json({ message: 'A new verification code has been sent.' });
    } catch (error) {
        console.error('Resending verification code failed:', error.message);
        return res.status(500).json({ message: 'Unable to send a new verification code' });
    }
};

const requestPasswordReset = async (req, res) => {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ message: 'Email is required' });
    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) return res.status(404).json({ message: 'Account not found' });
        if (!user.verified) return res.status(400).json({ message: 'Please verify your email before resetting your password.' });
        if (user.emailOtpSentAt && Date.now() - user.emailOtpSentAt.getTime() < 60 * 1000) {
            return res.status(429).json({ message: 'Wait a minute before requesting another code.' });
        }
        await sendVerificationCode(user, createEmailOtp());
        return res.json({ message: 'A password reset code has been sent to your email.' });
    } catch (error) {
        console.error('Password reset request failed:', error.message);
        return res.status(500).json({ message: 'Unable to send a reset code' });
    }
};

const resetPassword = async (req, res) => {
    const { email, otp, password } = req.body || {};
    if (!email || !/^\d{6}$/.test(String(otp || '')) || !password) {
        return res.status(400).json({ message: 'Email, a 6-digit code, and a new password are required' });
    }
    if (String(password).length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }
    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+emailOtpHash');
        if (!user) return res.status(404).json({ message: 'Account not found' });
        if (!user.emailOtpHash || !user.emailOtpExpiresAt || user.emailOtpExpiresAt < new Date()) {
            return res.status(400).json({ message: 'Code expired. Request a new reset code.' });
        }
        if (user.emailOtpAttempts >= 5) {
            return res.status(429).json({ message: 'Too many incorrect attempts. Request a new code.' });
        }
        const expected = Buffer.from(user.emailOtpHash, 'hex');
        const received = Buffer.from(hashEmailOtp(String(otp)), 'hex');
        if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
            user.emailOtpAttempts += 1;
            await user.save();
            return res.status(400).json({ message: 'Incorrect reset code' });
        }
        user.password = await bcrypt.hash(password, 12);
        user.emailOtpHash = undefined;
        user.emailOtpExpiresAt = undefined;
        user.emailOtpAttempts = 0;
        await user.save();
        return res.json({ message: 'Password updated successfully. You can now log in.' });
    } catch (error) {
        console.error('Password reset failed:', error.message);
        return res.status(500).json({ message: 'Unable to reset password' });
    }
};

const getUsers = async (req, res) => {
    try{
        const users = await User.find({}).select("-password");
        return res.json(users);
    } catch(error) {
        console.error("Fetching users failed:", error);
        return res.status(500).json({ message: "Server error" });
    }
}

const createManagedUser = async (req, res) => {
    try {
        const { name, email, password, role = 'user' } = req.body || {};
        if (!name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({ message: 'Name, email, and password are required' });
        }
        if (String(password).length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters long' });
        }
        if (!['user', 'admin'].includes(role)) {
            return res.status(400).json({ message: 'Role must be user or admin' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const passwordHash = await bcrypt.hash(password, 12);
        const created = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: passwordHash,
            role,
            verified: true
        });
        return res.status(201).json({
            message: `${role === 'admin' ? 'Admin' : 'User'} account created`,
            user: {
                id: created._id,
                name: created.name,
                email: created.email,
                role: created.role,
                verified: created.verified
            }
        });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
        console.error('Admin account creation failed:', error);
        return res.status(500).json({ message: 'Unable to create account' });
    }
};

const updateManagedUser = async (req, res) => {
    try {
        const target = await User.findById(req.params.id);
        if (!target) return res.status(404).json({ message: 'Account not found' });
        const { name, email, role, password } = req.body || {};

        if (target._id.equals(req.user._id) && role && role !== 'admin') {
            return res.status(400).json({ message: 'You cannot remove your own admin access' });
        }
        if (role !== undefined && !['user', 'admin'].includes(role)) {
            return res.status(400).json({ message: 'Role must be user or admin' });
        }
        if (name !== undefined && !String(name).trim()) {
            return res.status(400).json({ message: 'Name cannot be empty' });
        }
        if (email !== undefined && !String(email).trim()) {
            return res.status(400).json({ message: 'Email cannot be empty' });
        }
        if (password && String(password).length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters long' });
        }
        if (target.role === 'admin' && role === 'user') {
            const adminCount = await User.countDocuments({ role: 'admin' });
            if (adminCount <= 1) return res.status(409).json({ message: 'The last admin account cannot be demoted' });
        }

        if (name !== undefined) target.name = String(name).trim();
        if (email !== undefined) target.email = String(email).trim().toLowerCase();
        if (role !== undefined) target.role = role;
        if (password) target.password = await bcrypt.hash(password, 12);
        await target.save();
        return res.json({
            message: 'Account updated successfully',
            user: { id: target._id, name: target.name, email: target.email, role: target.role, verified: target.verified }
        });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid account ID' });
        console.error('Admin account update failed:', error);
        return res.status(500).json({ message: 'Unable to update account' });
    }
};

const deleteManagedUser = async (req, res) => {
    try {
        const target = await User.findById(req.params.id);
        if (!target) return res.status(404).json({ message: 'Account not found' });
        if (target._id.equals(req.user._id)) {
            return res.status(400).json({ message: 'You cannot delete your own admin account' });
        }
        if (target.role === 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
            return res.status(409).json({ message: 'The last admin account cannot be deleted' });
        }
        await target.deleteOne();
        return res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid account ID' });
        console.error('Admin account deletion failed:', error);
        return res.status(500).json({ message: 'Unable to delete account' });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        if (!user.verified) {
            return res.status(403).json({ message: 'Please verify your email before logging in', requiresVerification: true });
        }

        return res.status(200).json({
            message: "Login successful",
            token: createToken(user),
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error("Login failed:", error);
        return res.status(500).json({ message: "Unable to log in" });
    }
};

const logoutUser = (_req, res) => {
    return res.status(200).json({ message: "Logged out successfully. Discard the token on the client." });
};

const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('name email role mobileNumber address profilePhoto verified');
        if (!user) return res.status(404).json({ message: 'User not found' });
        return res.json(user);
    } catch (_error) {
        return res.status(500).json({ message: 'Unable to load profile' });
    }
};

const updateProfile = async (req, res) => {
    const { name, mobileNumber, address, profilePhoto } = req.body || {};
    if (mobileNumber !== undefined && mobileNumber && !/^[+()\d\s.-]{7,30}$/.test(mobileNumber)) {
        return res.status(400).json({ message: 'Enter a valid mobile number' });
    }
    if (address !== undefined && typeof address !== 'string') {
        return res.status(400).json({ message: 'Address must be text' });
    }
    if (profilePhoto !== undefined && (typeof profilePhoto !== 'string' || profilePhoto.length > 1500000 || (profilePhoto && !profilePhoto.startsWith('data:image/')))) {
        return res.status(400).json({ message: 'Profile photo must be an image smaller than 1 MB' });
    }

    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        if (name !== undefined) user.name = String(name).trim();
        if (mobileNumber !== undefined) user.mobileNumber = String(mobileNumber).trim();
        if (address !== undefined) user.address = address.trim();
        if (profilePhoto !== undefined) user.profilePhoto = profilePhoto;
        await user.save();
        return res.json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                mobileNumber: user.mobileNumber,
                address: user.address,
                profilePhoto: user.profilePhoto,
                verified: user.verified
            }
        });
    } catch (error) {
        return res.status(400).json({ message: error.message || 'Unable to update profile' });
    }
};

module.exports = { registerUser, loginUser, verifyEmailOtp, resendEmailOtp, requestPasswordReset, resetPassword, getUsers, createManagedUser, updateManagedUser, deleteManagedUser, logoutUser, getProfile, updateProfile };
