

const { OAuth2Client } = require("google-auth-library");

const GOOGLE_CLIENT_ID =
    "491489157574-i6oobqd9ambieegodi8b3ef199q2fm44.apps.googleusercontent.com";

const googleClient =
    new OAuth2Client(GOOGLE_CLIENT_ID);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("./models/User");
const Medicine = require("./models/Medicine");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// ===============================
// TEST
// ===============================

app.get("/", (req, res) => {
    res.json({
        message: "MediMate Backend is running 🚀"
    });
});

// ===============================
// REGISTER
// ===============================

app.post("/api/auth/register", async (req, res) => {
    try {

        const {
            name,
            email,
            phone,
            password,
            role
        } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                message: "Please provide name, email, phone and password"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email: email.toLowerCase(),
            phone,
            password: hashedPassword,
            role: role || "user"
        });

        res.status(201).json({
            message: "User registered successfully",

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {

        console.error("REGISTER ERROR:", error);

        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});

// ===============================
// LOGIN
// ===============================

app.post("/api/auth/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        console.log("LOGIN REQUEST:", email);

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase()
        });

        if (!user) {

            console.log("USER NOT FOUND");

            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {

            console.log("WRONG PASSWORD");

            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        console.log("LOGIN SUCCESS:", user.email);

        res.status(200).json({

            message: "Login successful",

            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {

        console.error("LOGIN ERROR:", error);

        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});
// ===============================
// GOOGLE LOGIN
// ===============================

app.post("/api/auth/google", async (req, res) => {

    try {

        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                message: "Google credential is required"
            });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        const googleId = payload.sub;
        const name = payload.name;
        const email = payload.email;
        const picture = payload.picture;

        console.log("Google User:", email);

        // Find existing user
        let user = await User.findOne({ email });

        // Create new user if not found
        if (!user) {

            user = await User.create({

                name: name,

                email: email,

                phone: "",

                password: await bcrypt.hash(
                    googleId + Date.now(),
                    10
                ),

                role: "user"

            });

            console.log("New Google user created");
        }

        // Create JWT
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },

            process.env.JWT_SECRET,

            {
                expiresIn: "1d"
            }
        );

        // Send response
        res.status(200).json({

            message: "Google login successful",

            token: token,

            user: {

                id: user._id,

                name: user.name,

                email: user.email,

                phone: user.phone,

                role: user.role,

                picture: picture

            }

        });

    } catch (error) {

        console.error(
            "Google Login Error:",
            error
        );

        res.status(401).json({

            message: "Google authentication failed",

            error: error.message

        });

    }

});

// ===============================
// MEDICINES
// ===============================

app.post("/api/medicines", async (req, res) => {

    try {

        const {
            userId,
            name,
            dosage,
            frequency,
            time,
            startDate,
            foodInstruction,
            reminder
        } = req.body;

        if (!userId || !name || !dosage || !frequency || !time) {
            return res.status(400).json({
                message: "Required medicine fields are missing"
            });
        }

        const medicine = await Medicine.create({
            userId,
            name,
            dosage,
            frequency,
            time,
            startDate,
            foodInstruction,
            reminder: reminder !== undefined ? reminder : true
        });

        res.status(201).json({
            message: "Medicine added successfully",
            medicine
        });

    } catch (error) {

        console.error("MEDICINE ERROR:", error);

        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});

app.get("/api/medicines/:userId", async (req, res) => {

    try {

        const medicines = await Medicine.find({
            userId: req.params.userId
        }).sort({
            createdAt: -1
        });

        res.json({
            medicines
        });

    } catch (error) {

        console.error("GET MEDICINES ERROR:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

app.get("/api/medicines/single/:id", async (req, res) => {

    try {

        const medicine = await Medicine.findById(
            req.params.id
        );

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.json({
            medicine
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error"
        });
    }
});

app.put("/api/medicines/:id", async (req, res) => {

    try {

        const medicine = await Medicine.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.json({
            message: "Medicine updated successfully",
            medicine
        });

    } catch (error) {

        console.error("UPDATE ERROR:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

app.delete("/api/medicines/:id", async (req, res) => {

    try {

        const medicine = await Medicine.findByIdAndDelete(
            req.params.id
        );

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.json({
            message: "Medicine deleted successfully"
        });

    } catch (error) {

        console.error("DELETE ERROR:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

app.put("/api/medicines/:id/status", async (req, res) => {

    try {

        const medicine = await Medicine.findByIdAndUpdate(
            req.params.id,
            {
                status: req.body.status || "Completed"
            },
            {
                new: true
            }
        );

        if (!medicine) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        res.json({
            message: "Medicine status updated",
            medicine
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error"
        });
    }
});

// ===============================
// DATABASE
// ===============================

const PORT = process.env.PORT || 5000;

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {

        console.log("MongoDB Connected Successfully ✅");

        app.listen(PORT, () => {

            console.log(
                `Server running on http://localhost:${PORT} 🚀`
            );

        });

    })
    .catch((error) => {

        console.error("MongoDB Connection Failed ❌");
        console.error(error.message);

    });
    app.post("/api/auth/google", async (req, res) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                message: "Google credential is required"
            });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        const name = payload.name;
        const email = payload.email;
        const picture = payload.picture;

        let user = await User.findOne({ email });

        if (!user) {
            user = await User.create({
                name: name,
                email: email,
                phone: "",
                password: await bcrypt.hash(
                    Math.random().toString(36),
                    10
                ),
                role: "user"
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.status(200).json({
            message: "Google login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                picture: picture
            }
        });

    } catch (error) {
        console.error("Google Login Error:", error);

        res.status(401).json({
            message: "Google authentication failed",
            error: error.message
        });
    }
});
   