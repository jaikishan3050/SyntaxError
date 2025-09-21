const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = 5001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// -------------------- Security Middleware --------------------
app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// Rate limiting (only for API routes)
const limiter = rateLimit({
  windowMs: process.env.RATE_LIMIT_WINDOW_MS
    ? parseInt(process.env.RATE_LIMIT_WINDOW_MS)
    : 15 * 60 * 1000, // default 15 minutes
  max: process.env.RATE_LIMIT_MAX_REQUESTS
    ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS)
    : 100, // default 100 requests
  message: 'Too many requests from this IP, please try again later.',
});
app.use('/api/', limiter);

// -------------------- Body Parsing --------------------
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// -------------------- MongoDB Connection --------------------
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/surakshasetu';

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('⚠️  Running without database - some features may not work');
  });

// -------------------- Routes --------------------
// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'SurakshaSetu Backend is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/students', require('./routes/students'));
app.use('/api/drills', require('./routes/drills'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/news', require('./routes/news'));
app.use('/api/emergency-reports', require('./routes/emergency-reports'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/community', require('./routes/community'));

// Data viewing endpoints (for development)
app.get('/api/data/emergency-reports', async (req, res) => {
  try {
    const EmergencyReport = require('./models/EmergencyReport');
    const reports = await EmergencyReport.find().sort({ reportedAt: -1 }).limit(10);
    res.json({
      success: true,
      count: reports.length,
      data: reports
    });
  } catch (error) {
    res.json({
      success: false,
      message: 'MongoDB not connected',
      error: error.message
    });
  }
});

app.get('/api/data/subscriptions', async (req, res) => {
  try {
    const Subscription = require('./models/Subscription');
    const subscriptions = await Subscription.find().sort({ subscribedAt: -1 }).limit(10);
    res.json({
      success: true,
      count: subscriptions.length,
      data: subscriptions
    });
  } catch (error) {
    res.json({
      success: false,
      message: 'MongoDB not connected',
      error: error.message
    });
  }
});

app.get('/api/data/community-members', async (req, res) => {
  try {
    const CommunityMember = require('./models/CommunityMember');
    const members = await CommunityMember.find().sort({ joinedAt: -1 }).limit(10);
    res.json({
      success: true,
      count: members.length,
      data: members
    });
  } catch (error) {
    res.json({
      success: false,
      message: 'MongoDB not connected',
      error: error.message
    });
  }
});

// Default route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to SurakshaSetu API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      students: '/api/students',
      drills: '/api/drills',
      alerts: '/api/alerts',
      news: '/api/news',
      emergencyReports: '/api/emergency-reports',
      subscriptions: '/api/subscriptions',
      community: '/api/community',
      // Data viewing endpoints
      viewEmergencyReports: '/api/data/emergency-reports',
      viewSubscriptions: '/api/data/subscriptions',
      viewCommunityMembers: '/api/data/community-members',
    },
  });
});

// -------------------- Error Handling --------------------
// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    message: 'Route not found',
    path: req.originalUrl,
  });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Something went wrong!',
    error: NODE_ENV === 'development' ? err.message : 'Internal Server Error',
  });
});

// -------------------- Server Start --------------------
app.listen(PORT, () => {
  console.log(`🚀 SurakshaSetu Backend running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 Environment: ${NODE_ENV}`);
});
