
import dotenv from 'dotenv';
dotenv.config();

async function checkThreat() {
  try {
    const { sequelize } = await import('../server/config/db.js');
    const Threat = (await import('../server/models/Threat.js')).default;
    await sequelize.authenticate();
    const t = await Threat.findByPk(278);
    if (t) {
      console.log('Threat ID 278:');
      console.log('CredID:', t.awsCredentialId);
      console.log('CreatedAt:', t.createdAt);
      console.log('DetectedAt:', t.detectedAt);
    } else {
      console.log('Threat 278 not found');
    }
    process.exit(0);
  } catch (err) {
    console.error('Check failed:', err);
    process.exit(1);
  }
}
checkThreat();
