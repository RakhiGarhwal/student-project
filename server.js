const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

mongoose.connect("mongodb+srv://test:test123@cluster0.agb8r0r.mongodb.net/studentDB")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

const Student = mongoose.model("Student", {
  name: String,
  email: { type: String, unique: true },
  password: String,
  course: String
});

app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password, course } = req.body;

    const hashed = await bcrypt.hash(password, 10);

    const user = new Student({
      name,
      email,
      password: hashed,
      course
    });

    await user.save();
    res.json("Registered Successfully");
  } catch (err) {
    res.status(400).json("Error registering");
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await Student.findOne({ email });
  if (!user) return res.status(400).json("User not found");

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(400).json("Wrong password");

  const token = jwt.sign({ id: user._id }, "secret123");

  res.json({ token, user });
});

function auth(req, res, next) {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json("No token");

  try {
    const verified = jwt.verify(token, "secret123");
    req.user = verified;
    next();
  } catch {
    res.status(400).json("Invalid token");
  }
}

app.get("/api/dashboard", auth, async (req, res) => {
  const user = await Student.findById(req.user.id);
  res.json(user);
});

app.put("/api/update-course", async (req, res) => {
  const { email, course } = req.body;

  await Student.findOneAndUpdate({ email }, { course });

  res.json("Course Updated");
});

app.put("/api/update-password", async (req, res) => {
  const { email, oldPassword, newPassword } = req.body;

  const user = await Student.findOne({ email });

  const match = await bcrypt.compare(oldPassword, user.password);

  if (!match) return res.status(400).json("Wrong old password");

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json("Password Updated");
});

app.listen(5000, () => console.log("Server running on port 5000"));