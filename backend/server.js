const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const JWT_SECRET = 'your_super_secret_key_change_this_later'; // Keep this safe in a .env file later!
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const cors = require('cors');
const { spawn } = require('child_process');
const Analysis = require('./models/Analysis');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Set up Multer for PDF uploads
const upload = multer({ dest: 'uploads/' });

// Connect to MongoDB (Ensure your local MongoDB service is running!)
mongoose.connect('mongodb://127.0.0.1:27017/resume-analyzer')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// The Analysis Route
app.post('/api/analyze', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No resume file uploaded.' });
    }

    const pdfPath = req.file.path;
    const jdText = req.body.jobDescription;

    // Spawn Python process
    const pythonProcess = spawn('python', ['nlp_engine/analyzer.py', pdfPath, jdText]);

    let dataString = '';
    let errorString = '';

    // Collect data from Python script
    pythonProcess.stdout.on('data', (data) => {
      dataString += data.toString();
    });

    // Collect errors from Python script (crucial for debugging!)
    pythonProcess.stderr.on('data', (data) => {
      errorString += data.toString();
      console.error(`Python Error: ${data}`);
    });

    pythonProcess.on('close', async (code) => {
      if (code !== 0) {
        return res.status(500).json({ error: 'Error in NLP processing', details: errorString });
      }
      
      try {
        const analysisData = JSON.parse(dataString);

        // Save to MongoDB
        const newAnalysis = new Analysis({
          candidateName: "Unknown", // You can add a field for this later
          jobDescription: jdText,
          analysisResults: analysisData
        });
        await newAnalysis.save();

        // Send to Frontend
        res.json(analysisData);
      } catch (parseError) {
        console.error("Failed to parse Python output:", dataString);
        res.status(500).json({ error: 'Invalid response from NLP engine' });
      }
    });
  } catch (err) {
    console.error("Server Error:", err);
    res.status(500).json({ error: err.message });
  }
});
// --- Authentication Routes ---

// Sign Up
app.post('/api/signup', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save the user
    user = new User({ email, password: hashedPassword });
    await user.save();

    res.status(201).json({ msg: 'User created successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'Invalid credentials' });

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

    // Generate JWT token
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '1h' });
    
    res.json({ token, user: { id: user._id, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});