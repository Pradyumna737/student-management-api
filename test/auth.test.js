const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const supertest = require("supertest");

process.env.JWT_SECRET = "test-jwt-secret-that-is-at-least-32-characters";
process.env.JWT_EXPIRES_IN = "1h";

const { app, validateAuthEnvironment } = require("../index");
const Admin = require("../models/Admin");
const Student = require("../models/Student");

function chainResult(value) {
    return {
        select: async () => value
    };
}

test("login accepts valid credentials and rejects invalid credentials", async () => {
    const passwordHash = await bcrypt.hash("ValidPass123!", 4);
    const admin = {
        _id: { toString: () => "507f1f77bcf86cd799439011" },
        email: "admin@example.com",
        active: true,
        tokenVersion: 0,
        passwordHash,
        comparePassword: (password) => bcrypt.compare(password, passwordHash)
    };

    const originalFindOne = Admin.findOne;
    Admin.findOne = () => chainResult(admin);

    try {
        const valid = await supertest(app)
            .post("/auth/login")
            .send({ email: "admin@example.com", password: "ValidPass123!" });

        assert.equal(valid.status, 200);
        assert.equal(typeof valid.body.token, "string");
        assert.equal(valid.body.admin.email, "admin@example.com");

        admin.comparePassword = () => Promise.resolve(false);
        const invalid = await supertest(app)
            .post("/auth/login")
            .send({ email: "admin@example.com", password: "WrongPassword123!" });

        assert.equal(invalid.status, 401);
        assert.equal(invalid.body.message, "Invalid email or password");
    } finally {
        Admin.findOne = originalFindOne;
    }
});

test("invalid and missing tokens are rejected by protected routes", async () => {
    const missing = await supertest(app).get("/students");
    assert.equal(missing.status, 401);

    const invalid = await supertest(app)
        .get("/students")
        .set("Authorization", "Bearer invalid-token");
    assert.equal(invalid.status, 401);
});

test("authenticated admins can access and modify student routes", async () => {
    const admin = {
        _id: { toString: () => "507f1f77bcf86cd799439011" },
        email: "admin@example.com",
        active: true,
        tokenVersion: 0
    };
    const token = jwt.sign(
        { email: admin.email, tokenVersion: 0 },
        process.env.JWT_SECRET,
        { subject: admin._id.toString(), expiresIn: "1h" }
    );

    const originalFindById = Admin.findById;
    const originalFind = Student.find;
    Admin.findById = () => chainResult(admin);
    Student.find = () => ({
        sort: async () => [{ studentId: "101", name: "Test", department: "CSE", semester: 1 }]
    });

    try {
        const list = await supertest(app)
            .get("/students")
            .set("Authorization", `Bearer ${token}`);
        assert.equal(list.status, 200);
        assert.equal(list.body[0].studentId, "101");

        const missingAuthMutation = await supertest(app)
            .post("/students")
            .send({ studentId: "102", name: "Test 2", department: "CSE", semester: 2 });
        assert.equal(missingAuthMutation.status, 401);
    } finally {
        Admin.findById = originalFindById;
        Student.find = originalFind;
    }
});

test("department filters treat regex characters literally", async () => {
    const admin = {
        _id: { toString: () => "507f1f77bcf86cd799439011" },
        email: "admin@example.com",
        active: true,
        tokenVersion: 0
    };
    const token = jwt.sign(
        { email: admin.email, tokenVersion: 0 },
        process.env.JWT_SECRET,
        { subject: admin._id.toString(), expiresIn: "1h" }
    );
    const originalFindById = Admin.findById;
    const originalFind = Student.find;
    let capturedFilter;
    Admin.findById = () => chainResult(admin);
    Student.find = (filter) => {
        capturedFilter = filter;
        return { sort: async () => [] };
    };

    try {
        const list = await supertest(app)
            .get("/students")
            .query({ department: "C++" })
            .set("Authorization", `Bearer ${token}`);

        assert.equal(list.status, 200);
        assert.deepEqual(capturedFilter.department, {
            $regex: "^C\\+\\+$",
            $options: "i"
        });

        Student.find = (filter) => {
            capturedFilter = filter;
            return Promise.resolve([]);
        };
        const departmentSearch = await supertest(app)
            .get("/students/search/C%2B%2B")
            .set("Authorization", `Bearer ${token}`);

        assert.equal(departmentSearch.status, 200);
        assert.deepEqual(capturedFilter.department, {
            $regex: "^C\\+\\+$",
            $options: "i"
        });
    } finally {
        Admin.findById = originalFindById;
        Student.find = originalFind;
    }
});

test("logout increments the admin token version", async () => {
    const admin = {
        _id: { toString: () => "507f1f77bcf86cd799439011" },
        email: "admin@example.com",
        active: true,
        tokenVersion: 2,
        save: async function () {
            this.saved = true;
            return this;
        }
    };
    const token = jwt.sign(
        { email: admin.email, tokenVersion: 2 },
        process.env.JWT_SECRET,
        { subject: admin._id.toString(), expiresIn: "1h" }
    );

    const originalFindById = Admin.findById;
    Admin.findById = () => chainResult(admin);

    try {
        const response = await supertest(app)
            .post("/auth/logout")
            .set("Authorization", `Bearer ${token}`);

        assert.equal(response.status, 200);
        assert.equal(admin.tokenVersion, 3);
        assert.equal(admin.saved, true);

        const revoked = await supertest(app)
            .get("/students")
            .set("Authorization", `Bearer ${token}`);
        assert.equal(revoked.status, 401);
    } finally {
        Admin.findById = originalFindById;
    }
});

test("inactive admin accounts cannot use protected routes", async () => {
    const admin = {
        email: "admin@example.com",
        active: false,
        tokenVersion: 0
    };
    const token = jwt.sign(
        { email: admin.email, tokenVersion: 0 },
        process.env.JWT_SECRET,
        { subject: "507f1f77bcf86cd799439011", expiresIn: "1h" }
    );

    const originalFindById = Admin.findById;
    Admin.findById = () => chainResult(admin);

    try {
        const response = await supertest(app)
            .get("/students")
            .set("Authorization", `Bearer ${token}`);
        assert.equal(response.status, 401);
    } finally {
        Admin.findById = originalFindById;
    }
});

test("authentication environment validation reports clear errors", () => {
    const old = {
        JWT_SECRET: process.env.JWT_SECRET,
        ADMIN_EMAIL: process.env.ADMIN_EMAIL,
        ADMIN_PASSWORD: process.env.ADMIN_PASSWORD
    };

    process.env.JWT_SECRET = "short";
    process.env.ADMIN_EMAIL = "";
    process.env.ADMIN_PASSWORD = "weak";

    const errors = validateAuthEnvironment();
    assert.ok(errors);
    assert.ok(errors.some((message) => message.includes("JWT_SECRET")));
    assert.ok(errors.some((message) => message.includes("ADMIN_EMAIL")));
    assert.ok(errors.some((message) => message.includes("ADMIN_PASSWORD")));

    process.env.JWT_SECRET = old.JWT_SECRET;
    process.env.ADMIN_EMAIL = old.ADMIN_EMAIL;
    process.env.ADMIN_PASSWORD = old.ADMIN_PASSWORD;
});
