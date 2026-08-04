import express from 'express';
import { Op } from 'sequelize';
import AwsCredential from '../models/AwsCredential.js';
import authMiddleware from '../middleware/auth.js';
import { encrypt, decrypt } from '../utils/encryption.js';

const router = express.Router();
router.use(authMiddleware);

function maskKey(encryptedKey) {
  try {
    const plaintext = decrypt(encryptedKey);
    return '••••••••••••' + plaintext.slice(-4);
  } catch {
    return '••••••••••••????';
  }
}

// ── GET /api/credentials ──────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const [credentials, user] = await Promise.all([
      AwsCredential.findAll({
        where: { userId: req.user.id },
        order: [['isDefault', 'DESC'], ['createdAt', 'DESC']],
      }),
      (async () => {
        const User = (await import('../models/User.js')).default;
        return User.findByPk(req.user.id, { attributes: ['settings'] });
      })()
    ]);

    const globalSnsArn = user?.settings?.snsTopicArn || null;

    const masked = credentials.map(cred => {
      // Fallback to global settings if it's the default credential and has no specific ARN
      let displayArn = cred.snsTopicArn;
      let isInherited = false;

      return {
        id: cred.id,
        label: cred.label,
        accessKeyId: maskKey(cred.accessKeyId),
        secretAccessKey: maskKey(cred.secretAccessKey),
        region: cred.region,
        isDefault: cred.isDefault,
        snsTopicArn: cred.snsTopicArn,
        snsEnabled: cred.snsEnabled,
        notificationFilters: cred.notificationFilters || 'CRITICAL,HIGH',
        isSnsInherited: false,
        createdAt: cred.createdAt,
      };
    });

    res.json(masked);
  } catch (err) {
    console.error('Error fetching credentials:', err.message);
    res.status(500).json({ error: 'Failed to fetch credentials.' });
  }
});

// ── POST /api/credentials ─────────────────────────────────────
router.post('/', async (req, res) => {
  console.log('[Credentials] POST / request received');
  try {
    const { label, accessKeyId, secretAccessKey, region, isDefault, snsTopicArn, snsEnabled, notificationFilters } = req.body;
    console.log('[Credentials] Data:', { label, region, isDefault });

    if (!label || !accessKeyId || !secretAccessKey) {
      console.warn('[Credentials] Missing required fields');
      return res.status(400).json({ error: 'Label, Access Key ID, and Secret Access Key are required.' });
    }
    
    if (!accessKeyId.startsWith('AKIA') && !accessKeyId.startsWith('ASIA')) {
      console.warn('[Credentials] Invalid Access Key format');
      return res.status(400).json({ error: 'Invalid Access Key ID format. It should start with AKIA or ASIA.' });
    }

    // If setting as default, unset all others for this user first
    if (isDefault) {
      console.log('[Credentials] Unsetting existing defaults');
      await AwsCredential.update({ isDefault: false }, { where: { userId: req.user.id } });
    }

    console.log('[Credentials] Encrypting keys...');
    const encryptedAccessKey = encrypt(accessKeyId);
    const encryptedSecretKey = encrypt(secretAccessKey);

    console.log('[Credentials] Saving to database...');
    const credential = await AwsCredential.create({
      userId: req.user.id,
      label,
      accessKeyId: encryptedAccessKey,
      secretAccessKey: encryptedSecretKey,
      region: region || 'ap-south-1',
      isDefault: isDefault || false,
      snsTopicArn: snsTopicArn || null,
      snsEnabled: snsEnabled || false,
      notificationFilters: notificationFilters || 'CRITICAL,HIGH',
    });

    console.log('[Credentials] Saved successfully ID:', credential.id);
    res.status(201).json({
      message: 'Credential saved successfully',
      credential: {
        id: credential.id,
        label: credential.label,
        accessKeyId: maskKey(credential.accessKeyId),
        secretAccessKey: maskKey(credential.secretAccessKey),
        region: credential.region,
        isDefault: credential.isDefault,
        snsTopicArn: credential.snsTopicArn,
        snsEnabled: credential.snsEnabled,
        notificationFilters: credential.notificationFilters,
      },
    });
  } catch (err) {
    console.error('❌ [Credentials] Error saving credential:', err);
    res.status(500).json({ error: 'Failed to save credential.', details: err.message });
  }
});

// ── PUT /api/credentials/:id ──────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const credential = await AwsCredential.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!credential) return res.status(404).json({ error: 'Credential not found.' });

    const { label, accessKeyId, secretAccessKey, region, snsTopicArn, snsEnabled, notificationFilters } = req.body;
    if (label) credential.label = label;
    if (region) credential.region = region;
    if (snsTopicArn !== undefined) credential.snsTopicArn = snsTopicArn;
    if (snsEnabled !== undefined) credential.snsEnabled = snsEnabled;
    if (notificationFilters !== undefined) credential.notificationFilters = notificationFilters;
    if (accessKeyId) credential.accessKeyId = encrypt(accessKeyId);
    if (secretAccessKey) credential.secretAccessKey = encrypt(secretAccessKey);

    await credential.save();

    res.json({
      message: 'Credential updated successfully',
      credential: {
        id: credential.id,
        label: credential.label,
        accessKeyId: maskKey(credential.accessKeyId),
        secretAccessKey: maskKey(credential.secretAccessKey),
        region: credential.region,
        isDefault: credential.isDefault,
        snsTopicArn: credential.snsTopicArn,
        snsEnabled: credential.snsEnabled,
      },
    });
  } catch (err) {
    console.error('Error updating credential:', err.message);
    res.status(500).json({ error: 'Failed to update credential.' });
  }
});

// ── DELETE /api/credentials/:id ───────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await AwsCredential.destroy({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!deleted) return res.status(404).json({ error: 'Credential not found.' });
    res.json({ message: 'Credential deleted successfully.' });
  } catch (err) {
    console.error('Error deleting credential:', err.message);
    res.status(500).json({ error: 'Failed to delete credential.' });
  }
});

// ── PATCH /api/credentials/:id/default ───────────────────────
router.patch('/:id/default', async (req, res) => {
  try {
    const credential = await AwsCredential.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!credential) return res.status(404).json({ error: 'Credential not found.' });

    // Unset all others for this user, then set this one
    await AwsCredential.update({ isDefault: false }, { where: { userId: req.user.id } });
    credential.isDefault = true;
    await credential.save();

    res.json({ message: `"${credential.label}" is now the default credential.` });
  } catch (err) {
    console.error('Error setting default:', err.message);
    res.status(500).json({ error: 'Failed to set default credential.' });
  }
});

export default router;
