import express from 'express';
import { S3Client, ListBucketsCommand, GetPublicAccessBlockCommand, GetBucketPolicyStatusCommand, GetBucketEncryptionCommand } from '@aws-sdk/client-s3';
import authMiddleware from '../middleware/auth.js';
import { getUserAwsConfig } from '../utils/awsConfig.js';
import Threat from '../models/Threat.js';
import { Op } from 'sequelize';

const router = express.Router();
router.use(authMiddleware);

import { CloudWatchClient, GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch';

// ---- List Buckets with Security Audit ----
router.get('/buckets', async (req, res) => {
  try {
    const credId = req.headers['x-aws-credential-id'];
    const config = await getUserAwsConfig(req.user.id, credId);
    if (!config) return res.status(404).json({ error: 'AWS credentials not found' });
    const client = new S3Client(config);
    const cwClient = new CloudWatchClient(config);

    const data = await client.send(new ListBucketsCommand({}));
    const buckets = data.Buckets || [];

    const detailedBuckets = await Promise.all(buckets.map(async (bucket) => {
      let isPublic = false;
      let encryption = 'Disabled';
      let objectCount = 0;
      let storageSizeBytes = 0;

      // Security Checks
      try {
        const publicAccess = await client.send(new GetPublicAccessBlockCommand({ Bucket: bucket.Name }));
        const pab = publicAccess.PublicAccessBlockConfiguration;
        isPublic = !(pab.BlockPublicAcls && pab.BlockPublicPolicy && pab.IgnorePublicAcls && pab.RestrictPublicBuckets);
      } catch (e) {
        try {
          const policyStatus = await client.send(new GetBucketPolicyStatusCommand({ Bucket: bucket.Name }));
          isPublic = policyStatus.PolicyStatus?.IsPublic || false;
        } catch (pe) {
          isPublic = true; 
        }
      }

      try {
        const encData = await client.send(new GetBucketEncryptionCommand({ Bucket: bucket.Name }));
        encryption = encData.ServerSideEncryptionConfiguration?.Rules?.[0]?.ApplyServerSideEncryptionByDefault?.SSEAlgorithm || 'Enabled';
      } catch (e) {
        encryption = 'Disabled';
      }

      // Live Metrics (CloudWatch)
      try {
        const endTime = new Date();
        const startTime = new Date(endTime.getTime() - 86400000 * 2); // 2 days ago

        const sizeCmd = new GetMetricStatisticsCommand({
          Namespace: 'AWS/S3',
          MetricName: 'BucketSizeBytes',
          Dimensions: [
            { Name: 'BucketName', Value: bucket.Name },
            { Name: 'StorageType', Value: 'StandardStorage' }
          ],
          StartTime: startTime,
          EndTime: endTime,
          Period: 86400 * 2,
          Statistics: ['Average']
        });
        const sizeData = await cwClient.send(sizeCmd);
        if (sizeData.Datapoints && sizeData.Datapoints.length > 0) {
          storageSizeBytes = sizeData.Datapoints[0].Average || 0;
        }

        const countCmd = new GetMetricStatisticsCommand({
          Namespace: 'AWS/S3',
          MetricName: 'NumberOfObjects',
          Dimensions: [
            { Name: 'BucketName', Value: bucket.Name },
            { Name: 'StorageType', Value: 'AllStorageTypes' }
          ],
          StartTime: startTime,
          EndTime: endTime,
          Period: 86400 * 2,
          Statistics: ['Average']
        });
        const countData = await cwClient.send(countCmd);
        if (countData.Datapoints && countData.Datapoints.length > 0) {
          objectCount = countData.Datapoints[0].Average || 0;
        }
      } catch (e) {
        console.error(`Failed to fetch metrics for bucket ${bucket.Name}`, e.message);
      }

      return {
        name: bucket.Name,
        creationDate: bucket.CreationDate,
        isPublic,
        encryption,
        region: config.region,
        objectCount: Math.round(objectCount),
        storageSizeBytes
      };
    }));

    res.json(detailedBuckets);
  } catch (error) {
    console.error('S3 Fetch Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ---- S3 specific threats ----
router.get('/threats', async (req, res) => {
  try {
    const credId = req.headers['x-aws-credential-id'];
    const threats = await Threat.findAll({
      where: {
        userId: req.user.id,
        source: 'attack-simulator-v3-s3',
        ...(credId ? { awsCredentialId: credId } : {})
      },
      order: [['detectedAt', 'DESC']],
      limit: 50
    });
    res.json(threats);
  } catch (error) {
    console.error('S3 Threats Fetch Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
