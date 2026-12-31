const express = require('express')
const router = express.Router();
const { registerUser, loginUser, verifyEmailOtp, resendEmailOtp, requestPasswordReset, resetPassword, getUsers, createManagedUser, updateManagedUser, deleteManagedUser, logoutUser, getProfile, updateProfile } = require("../controllers/authController");
const { protect, admin } = require("../middleware/authAdminMiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post('/verify-otp', verifyEmailOtp);
router.post('/otp/resend', resendEmailOtp);
router.post('/password/forgot', requestPasswordReset);
router.post('/password/reset', resetPassword);
router.get("/user", protect, admin, getUsers);
router.post('/admin/users', protect, admin, createManagedUser);
router.put('/admin/users/:id', protect, admin, updateManagedUser);
router.delete('/admin/users/:id', protect, admin, deleteManagedUser);
router.post("/logout", logoutUser);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);


module.exports = router;
