const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

async function authenticate(req, res, next) {
    const authorization = req.headers.authorization || "";
    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Authentication required" });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired authentication token" });
    }

    try {
        if (!payload.sub || typeof payload.tokenVersion !== "number") {
            return res.status(401).json({ message: "Invalid or expired authentication token" });
        }

        const admin = await Admin.findById(payload.sub).select("+tokenVersion");
        if (!admin || admin.active === false) {
            return res.status(401).json({ message: "Admin account unavailable" });
        }
        if (admin.tokenVersion !== payload.tokenVersion) {
            return res.status(401).json({ message: "Invalid or expired authentication token" });
        }

        req.admin = {
            id: payload.sub,
            email: payload.email
        };
        next();
    } catch (error) {
        console.error("Admin authentication failed:", error.message);
        return res.status(500).json({ message: "Unable to validate authentication" });
    }
}

module.exports = authenticate;
