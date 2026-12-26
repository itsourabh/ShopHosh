const jwt = require("jsonwebtoken");
const User = require("../model/User");

const protect = async (req, res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authentication required" });
    }

    try {
        const token = authorization.slice("Bearer ".length);
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(payload.id).select("-password");
        if (!user) {
            return res.status(401).json({ message: "Invalid authentication token" });
        }

        req.user = user;
        return next();
    } catch (_error) {
        return res.status(401).json({ message: "Invalid or expired authentication token" });
    }
};

const admin = (req, res, next) => {
    if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Administrator access required" });
    }
    return next();
};

module.exports = { protect, admin };
