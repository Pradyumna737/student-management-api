const cors = require("cors");
const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();

const Student = require("./models/Student");

// Whitelist of fields students can be sorted by
const SORT_FIELDS = ["name", "studentId", "semester"];


const app = express();
const PORT = process.env.PORT || 3000;

// Set CORS_ORIGIN to the deployed frontend URL to restrict access;
// if unset, all origins are allowed (fine for local development).
const corsOptions = process.env.CORS_ORIGIN
    ? { origin: process.env.CORS_ORIGIN.split(",").map((o) => o.trim()) }
    : {};

app.use(express.json());
app.use(cors(corsOptions));

// GET all students (supports ?department=&semester=&q= filtering)
app.get("/students", async (req, res) => {
    try {
        const filter = {};

        if (req.query.department) {
            filter.department = {
                $regex: `^${req.query.department}$`,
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
            const escaped = req.query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
                $regex: `^${req.params.department}$`,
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

// Connect to MongoDB
if (!process.env.MONGO_URI) {
    console.error(
        "MongoDB Connection Failed: MONGO_URI is not set.\n" +
        "Create a .env file in the project root with your MongoDB Atlas connection string.\n" +
        "See .env.example for the expected format."
    );
    process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Failed:", error.message);
        console.error(
            "Check that your connection string in .env is correct,\n" +
            "your database user credentials are valid, and your IP\n" +
            "is allowed in the MongoDB Atlas Network Access settings."
        );
        process.exit(1);
    });
