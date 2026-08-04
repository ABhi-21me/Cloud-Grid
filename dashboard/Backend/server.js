import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB, { sequelize } from './server/config/db.js';
import authRoutes from './server/routes/auth.js';
import credentialRoutes from './server/routes/credentials.js';
import awsRoutes from './server/routes/aws.js';
import s3Routes from './server/routes/s3.js';
import simulateRoutes from './server/routes/simulate.js';
// Import models so sequelize.sync() registers and creates their tables
import './server/models/Threat.js';
import './server/models/Scan.js';

const app = express();

// ---- Security Middleware ----
app.use(helmet()); // Sets various security-related HTTP headers
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Rate limiting: prevent brute-force on API
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50000, // Extremely high for local performance testing and simulations
  message: { error: 'Too many requests from this IP, please try again after 15 minutes.' }
});
app.use('/api/', limiter);

// ---- DB-availability middleware ----
// Attach to any route that requires MongoDB. Returns 503 with a clear message
// instead of letting Mongoose throw an unhandled error.
const requireDB = (req, res, next) => {
  if (!sequelize || !sequelize.connectionManager?.pool) {
    return res.status(503).json({
      error: 'Database unavailable',
      message: 'MySQL is not connected. Check DB_USER / DB_PASS in .env and ensure MySQL service is running.',
    });
  }
  next();
};

// ---- Routes ----
// Health check — always available (no DB required)
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    await sequelize.authenticate();
    dbStatus = 'connected';
  } catch {
    dbStatus = 'disconnected';
  }
  res.json({ status: 'ok', db: dbStatus, timestamp: new Date().toISOString() });
});

// Auth routes — need DB
app.use('/api/auth', requireDB, authRoutes);

// Protected routes — need DB
app.use('/api/credentials', requireDB, credentialRoutes);
app.use('/api', requireDB, awsRoutes);
app.use('/api/s3', requireDB, s3Routes);
app.use('/api/simulate', requireDB, simulateRoutes);

// ---- Global error handler ----
app.use((err, req, res, _next) => {
  console.error('❌ Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ---- Start Server first, then attempt DB connection ----
const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`☁️  Cloud Grid API server running on http://localhost:${PORT}`);
  console.log(`🔍 Health check → http://localhost:${PORT}/api/health`);

  // Connect to DB after the server is already listening.
  // If it fails, the server stays up and routes return 503.
  await connectDB();
});
