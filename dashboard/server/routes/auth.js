import express from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// ── POST /api/auth/signup ─────────────────────────────────────
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const user = await User.create({ name, email, password });
    const token = generateToken(user);

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error('Signup error:', err.message);
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    res.status(500).json({ error: 'Server error during signup.' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'createdAt'],
    });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: user.toJSON() });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// ── GET /api/auth/settings ────────────────────────────────────
router.get('/settings', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ['settings'] });
    res.json(user.settings || {});
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// ── POST /api/auth/settings ───────────────────────────────────
router.post('/settings', authMiddleware, async (req, res) => {
  try {
    user.settings = { ...(user.settings || {}), ...req.body };
    user.changed('settings', true);
    await user.save();

    // If snsTopicArn is being updated, sync it to the active AWS Credential
    if (req.body.snsTopicArn) {
      const AwsCredential = (await import('../models/AwsCredential.js')).default;
      const cred = await AwsCredential.findOne({ where: { userId: req.user.id, isDefault: true } });
      if (cred) {
        cred.snsTopicArn = req.body.snsTopicArn;
        cred.snsEnabled = true;
        await cred.save();
      }
    }

    res.json({ message: 'Settings updated', settings: user.settings });
  } catch (err) {
    console.error('Settings update error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// ── POST /api/auth/sns-topics — Add a labeled SNS topic ──────
router.post('/sns-topics', authMiddleware, async (req, res) => {
  try {
    const { label, arn } = req.body;
    if (!label || !arn) return res.status(400).json({ error: 'Both a label and an ARN are required.' });

    const user = await User.findByPk(req.user.id);
    const settings = user.settings || {};
    const topics = settings.snsTopics || [];

    if (topics.some(t => t.arn === arn)) {
      return res.status(400).json({ error: 'This SNS Topic ARN is already saved.' });
    }

    const newTopic = {
      id: crypto.randomUUID(),
      label,
      arn,
      region: arn.split(':')[3] || 'unknown',
      addedAt: new Date().toISOString(),
    };

    settings.snsTopics = [...topics, newTopic];
    // Make the first added topic the active one automatically
    if (!settings.snsTopicArn) settings.snsTopicArn = arn;
    
    user.settings = settings;
    user.changed('settings', true);
    await user.save();

    // Sync active ARN to the default credential
    try {
      const AwsCredential = (await import('../models/AwsCredential.js')).default;
      const cred = await AwsCredential.findOne({ where: { userId: req.user.id, isDefault: true } });
      if (cred && !cred.snsTopicArn) {
        cred.snsTopicArn = arn;
        cred.snsEnabled = true;
        await cred.save();
      }
    } catch (_) {}

    res.status(201).json({ topic: newTopic, settings: user.settings });
  } catch (err) {
    console.error('Add SNS topic error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// ── DELETE /api/auth/sns-topics/:id — Delete a topic ────────
router.delete('/sns-topics/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    const settings = user.settings || {};
    const topics = settings.snsTopics || [];

    const toDelete = topics.find(t => t.id === req.params.id);
    if (!toDelete) return res.status(404).json({ error: 'Topic not found.' });

    const filtered = topics.filter(t => t.id !== req.params.id);
    settings.snsTopics = filtered;

    // If the deleted topic was the active one, switch to the next available
    if (settings.snsTopicArn === toDelete.arn) {
      settings.snsTopicArn = filtered[0]?.arn || null;
      // Sync to credential
      try {
        const AwsCredential = (await import('../models/AwsCredential.js')).default;
        const cred = await AwsCredential.findOne({ where: { userId: req.user.id, isDefault: true } });
        if (cred) {
          cred.snsTopicArn = settings.snsTopicArn || null;
          cred.snsEnabled = !!settings.snsTopicArn;
          await cred.save();
        }
      } catch (_) {}
    }

    user.settings = settings;
    user.changed('settings', true);
    await user.save();

    res.json({ message: 'Topic deleted.', settings: user.settings });
  } catch (err) {
    console.error('Delete SNS topic error:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// ── PATCH /api/auth/sns-topics/:id/activate — Set active topic
router.patch('/sns-topics/:id/activate', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    const settings = user.settings || {};
    const topics = settings.snsTopics || [];

    const topic = topics.find(t => t.id === req.params.id);
    if (!topic) return res.status(404).json({ error: 'Topic not found.' });

    settings.snsTopicArn = topic.arn;
    user.settings = settings;
    user.changed('settings', true);
    await user.save();

    // Sync to credential
    try {
      const AwsCredential = (await import('../models/AwsCredential.js')).default;
      const cred = await AwsCredential.findOne({ where: { userId: req.user.id, isDefault: true } });
      if (cred) {
        cred.snsTopicArn = topic.arn;
        cred.snsEnabled = true;
        await cred.save();
      }
    } catch (_) {}

    res.json({ message: `"${topic.label}" is now the active SNS topic.`, settings: user.settings });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

export default router;
