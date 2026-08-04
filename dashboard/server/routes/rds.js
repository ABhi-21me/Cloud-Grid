import express from 'express';
import { RDSClient, DescribeDBInstancesCommand } from '@aws-sdk/client-rds';
import authMiddleware from '../middleware/auth.js';
import { getUserAwsConfig } from '../utils/awsConfig.js';
import Threat from '../models/Threat.js';

const router = express.Router();
router.use(authMiddleware);

// ---- List RDS Instances with Security Audit ----
router.get('/instances', async (req, res) => {
  try {
    const credId = req.headers['x-aws-credential-id'];
    const config = await getUserAwsConfig(req.user.id, credId);
    if (!config) return res.status(404).json({ error: 'AWS credentials not found' });
    const client = new RDSClient(config);

    const data = await client.send(new DescribeDBInstancesCommand({}));
    const rdsInstances = data.DBInstances || [];

    const detailedInstances = rdsInstances.map(inst => ({
      id: inst.DBInstanceIdentifier,
      engine: inst.Engine,
      engineVersion: inst.EngineVersion,
      class: inst.DBInstanceClass,
      status: inst.DBInstanceStatus,
      publiclyAccessible: inst.PubliclyAccessible,
      storageEncrypted: inst.StorageEncrypted,
      allocatedStorage: inst.AllocatedStorage,
      storageType: inst.StorageType,
      multiAz: inst.MultiAZ,
      availabilityZone: inst.AvailabilityZone,
      endpoint: inst.Endpoint?.Address,
      port: inst.Endpoint?.Port,
      region: config.region
    }));

    res.json(detailedInstances);
  } catch (error) {
    console.error('RDS Fetch Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ---- RDS specific threats ----
router.get('/threats', async (req, res) => {
  try {
    const credId = req.headers['x-aws-credential-id'];
    const threats = await Threat.findAll({
      where: {
        userId: req.user.id,
        source: 'attack-simulator-v4-rds',
        ...(credId ? { awsCredentialId: credId } : {})
      },
      order: [['detectedAt', 'DESC']],
      limit: 50
    });
    res.json(threats);
  } catch (error) {
    console.error('RDS Threats Fetch Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
