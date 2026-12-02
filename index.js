const cors = require("cors");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const Student = require("./models/Student");
const Admin = require("./models/Admin");
const authenticate = require("./middleware/auth");

// Whitelist of fields students can be sorted by
const SORT_FIELDS = ["name", "studentId", "semester"];

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const app = express();
const PORT = process.env.PORT || 3000;

const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;

function loginRateLimiter(req, res, next) {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    if (loginAttempts.size >= 10000) {
        for (const [attemptKey, attempt] of loginAttempts.entries()) {
            if (attempt.resetAt <= now) {
                loginAttempts.delete(attemptKey);
            }
        }
    }
    const attempt = loginAttempts.get(key);

    if (!attempt || attempt.resetAt <= now) {
        loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
        return next();
    }

    if (attempt.count >= LOGIN_MAX_ATTEMPTS) {
        const retryAfterSeconds = Math.ceil((attempt.resetAt - now) / 1000);
        res.set("Retry-After", String(retryAfterSeconds));
        return res.status(429).json({
            message: "Too many login attempts. Try again later."
        });
    }

    attempt.count += 1;
    next();
}

function validatePasswordStrength(password) {
    return typeof password === "string"
        && password.length >= 12
        && /[a-z]/.test(password)
        && /[A-Z]/.test(password)
        && /\d/.test(password)
        && /[^A-Za-z0-9]/.test(password);
}

function validateAuthEnvironment() {
    const errors = [];
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        errors.push("JWT_SECRET must be set and contain at least 32 characters");
    }
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_EMAIL.trim()) {
        errors.push("ADMIN_EMAIL must be set");
    }
    if (!process.env.ADMIN_PASSWORD) {
        errors.push("ADMIN_PASSWORD must be set");
    } else if (!validatePasswordStrength(process.env.ADMIN_PASSWORD)) {
        errors.push(
            "ADMIN_PASSWORD must be at least 12 characters and include uppercase, lowercase, number, and special characters"
        );
    }

    if (errors.length > 0) {
        return errors;
    }
    return null;
}

// Set CORS_ORIGIN to the deployed frontend URL to restrict access;
// if unset, all origins are allowed (fine for local development).
const corsOptions = process.env.CORS_ORIGIN
    ? { origin: process.env.CORS_ORIGIN.split(",").map((o) => o.trim()) }
    : {};

app.use(express.json());
app.use(cors(corsOptions));

app.post("/auth/login", loginRateLimiter, async (req, res) => {
    try {
        const email = typeof req.body.email === "string"
            ? req.body.email.trim().toLowerCase()
            : "";
        const password = typeof req.body.password === "string"
            ? req.body.password
            : "";

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const admin = await Admin.findOne({ email }).select("+passwordHash +tokenVersion");
        if (!admin || admin.active === false) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const matches = await admin.comparePassword(password);
        if (!matches) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        loginAttempts.delete(req.ip || req.socket.remoteAddress || "unknown");

        const token = jwt.sign(
            { email: admin.email, tokenVersion: admin.tokenVersion || 0 },
            process.env.JWT_SECRET,
            {
                subject: admin._id.toString(),
                expiresIn: process.env.JWT_EXPIRES_IN || "8h"
            }
        );

        res.status(200).json({
            token,
            admin: {
                id: admin._id.toString(),
                email: admin.email
            }
        });
    } catch (error) {
        console.error("Admin login failed:", error.message);
        res.status(500).json({ message: "Unable to log in" });
    }
});

app.get("/auth/me", authenticate, (req, res) => {
    res.status(200).json({
        admin: {
            id: req.admin.id,
            email: req.admin.email
        }
    });
});

app.post("/auth/logout", authenticate, async (req, res) => {
    try {
        const admin = await Admin.findById(req.admin.id).select("+tokenVersion");
        if (!admin) {
            return res.status(401).json({ message: "Admin account unavailable" });
        }
        admin.tokenVersion = (admin.tokenVersion || 0) + 1;
        await admin.save();
        res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        console.error("Admin logout failed:", error.message);
        res.status(500).json({ message: "Unable to log out" });
    }
});

app.use("/students", authenticate);

// GET all students (supports ?department=&semester=&q= filtering)
app.get("/students", async (req, res) => {
    try {
        const filter = {};

        if (req.query.department) {
            filter.department = {
                $regex: `^${escapeRegex(req.query.department)}$`,
                $options: "i"
            };
        }

        if (req.query.semester) {
            const semester = Number(req.query.semester);
            if (Number.isInteger(semester) && semester >= 1 && semester <= 8) {
                filter.semester = semester;
            }
        }

        if (req.query.q) {
            const escaped = escapeRegex(req.query.q);
            filter.$or = [
                { name: { $regex: escaped, $options: "i" } },
                { studentId: { $regex: escaped, $options: "i" } }
            ];
        }

        let sort = {};
        if (SORT_FIELDS.includes(req.query.sortBy)) {
            sort[req.query.sortBy] = req.query.order === "desc" ? -1 : 1;
        }

        const students = await Student.find(filter).sort(sort);
        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET dashboard stats (total students and per-department counts)
app.get("/students/stats/overview", async (req, res) => {
    try {
        const total = await Student.countDocuments();
        const byDepartment = await Student.aggregate([
            {
                $group: {
                    _id: "$department",
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            }
        ]);

        res.status(200).json({
            total,
            departments: byDepartment.map((d) => ({
                department: d._id,
                count: d.count
            }))
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET students by department
app.get("/students/search/:department", async (req, res) => {
    try {
        const students = await Student.find({
            department: {
                $regex: `^${escapeRegex(req.params.department)}$`,
                $options: "i"
            }
        });

        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET student by ID
app.get("/students/:id", async (req, res) => {
    try {
        const student = await Student.findOne({
            studentId: req.params.id
        });

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json(student);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST - Add new student
app.post("/students", async (req, res) => {
    try {
        const student = new Student(req.body);
        const savedStudent = await student.save();

        res.status(201).json(savedStudent);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// PUT - Update student
app.put("/students/:id", async (req, res) => {
    try {
        const student = await Student.findOneAndUpdate(
            { studentId: req.params.id },
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json(student);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// DELETE - Delete student
app.delete("/students/:id", async (req, res) => {
    try {
        const student = await Student.findOneAndDelete({
            studentId: req.params.id
        });

        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.status(200).json({
            message: "Student deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

async function ensureInitialAdmin() {
    const adminEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const existingAdmin = await Admin.findOne({ email: adminEmail });

    if (existingAdmin) {
        console.log("Existing admin account found; credentials were not overwritten.");
        return existingAdmin;
    }

    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);

    try {
        const admin = await Admin.create({
            email: adminEmail,
            passwordHash,
            active: true,
            tokenVersion: 0
        });
        console.log("Initial admin account created.");
        return admin;
    } catch (error) {
        if (error && (error.code === 11000 || error.code === 11001)) {
            const concurrentlyCreatedAdmin = await Admin.findOne({ email: adminEmail });
            if (concurrentlyCreatedAdmin) {
                console.log("Existing admin account found; credentials were not overwritten.");
                return concurrentlyCreatedAdmin;
            }
        }
        throw error;
    }
}

async function startServer() {
    if (!process.env.MONGO_URI) {
        throw new Error(
            "MongoDB Connection Failed: MONGO_URI is not set. " +
            "Create a root .env file using .env.example."
        );
    }

    const authErrors = validateAuthEnvironment();
    if (authErrors) {
        throw new Error(
            "Authentication Configuration Failed:\n- " +
            authErrors.join("\n- ")
        );
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected Successfully!");
    await ensureInitialAdmin();

    return app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
}

module.exports = {
    app,
    ensureInitialAdmin,
    startServer,
    validateAuthEnvironment
};
