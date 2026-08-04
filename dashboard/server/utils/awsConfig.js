import AwsCredential from '../models/AwsCredential.js';
import { decrypt } from './encryption.js';

/**
 * Helper: Get AWS credentials for a specific user and credential ID
 * @param {number} userId - The ID of the logged-in user
 * @param {string|number} credentialId - The specific credential ID or 'all'
 * @param {string} overrideRegion - Optional region to override the credential's default
 * @returns {Promise<Object|Array>} - Returns a single config object or an array if credentialId is 'all'
 */
export async function getUserAwsConfig(userId, credentialId = null, overrideRegion = null) {
  console.log(`[awsConfig] Fetching config for user ${userId}, credId: ${credentialId}`);

  if (credentialId === 'all') {
    const allCreds = await AwsCredential.findAll({ where: { userId } });
    return allCreds.map(cred => formatConfig(cred, overrideRegion));
  }

  let query = { where: { userId } };
  
  // Clean up credentialId - handle common string pitfalls
  if (credentialId === 'null' || credentialId === 'undefined' || !credentialId) {
    credentialId = null;
  }

  if (credentialId) {
    query.where.id = credentialId;
  } else {
    query.where.isDefault = true;
  }

  let cred = await AwsCredential.findOne(query);

  if (!cred && credentialId) {
    console.warn(`[awsConfig] Requested credId ${credentialId} not found for user ${userId}. Falling back to default/first available.`);
    cred = await AwsCredential.findOne({ 
      where: { userId }, 
      order: [['isDefault', 'DESC'], ['createdAt', 'DESC']] 
    });
  }

  // Fallback: only if no specific/default was even attempted or found
  if (!cred && !credentialId) {
    console.log(`[awsConfig] No default found, falling back to first available.`);
    cred = await AwsCredential.findOne({ 
      where: { userId }, 
      order: [['isDefault', 'DESC'], ['createdAt', 'DESC']] 
    });
  }

  if (!cred) {
    console.error(`[awsConfig] No credentials found for user ${userId}`);
    return null;
  }

  console.log(`[awsConfig] Resolved to cred: ${cred.label} (ID: ${cred.id})`);
  return formatConfig(cred, overrideRegion);
}

/**
 * Helper: Always returns an array of configs (one or more)
 */
export async function getEffectiveConfigs(userId, credentialId = null, overrideRegion = null) {
  const result = await getUserAwsConfig(userId, credentialId, overrideRegion);
  if (!result) return [];
  return Array.isArray(result) ? result : [result];
}

/**
 * Internal: Format DB model to AWS SDK config object
 */
function formatConfig(cred, overrideRegion) {
  return {
    region: overrideRegion || cred.region || 'ap-south-1',
    credentials: {
      accessKeyId: decrypt(cred.accessKeyId),
      secretAccessKey: decrypt(cred.secretAccessKey),
    },
    snsTopicArn: cred.snsTopicArn,
    snsEnabled: cred.snsEnabled,
    notificationFilters: (cred.notificationFilters || 'CRITICAL,HIGH').split(','),
    credentialId: cred.id,
    label: cred.label
  };
}
