
import dotenv from 'dotenv';
dotenv.config();
import pkg from 'sequelize';
const { Op } = pkg;

async function checkDb() {
  try {
    const { sequelize } = await import('../server/config/db.js');
    const Threat = (await import('../server/models/Threat.js')).default;
    const Scan = (await import('../server/models/Scan.js')).default;
    const AwsCredential = (await import('../server/models/AwsCredential.js')).default;

    await sequelize.authenticate();
    
    const creds = await AwsCredential.findAll();
    console.log('--- CREDENTIALS ---');
    creds.forEach(c => {
      console.log(`Cred ID: ${c.id}, Label: ${c.label}, Default: ${c.isDefault}`);
    });

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    console.log('\n--- RECENT THREATS (Last 24h) ---');
    const threats = await Threat.findAll({
      where: {
        createdAt: { [Op.gte]: oneDayAgo }
      }
    });
    console.log(`Found ${threats.length} threats in last 24h`);
    threats.forEach(t => {
      console.log(`ID: ${t.id}, CredID: ${t.awsCredentialId}, Date: ${t.createdAt}`);
    });

    console.log('\n--- RECENT SCANS (Last 24h) ---');
    const scans = await Scan.findAll({
      where: {
        createdAt: { [Op.gte]: oneDayAgo }
      }
    });
    console.log(`Found ${scans.length} scans in last 24h`);
    scans.forEach(s => {
      console.log(`ID: ${s.id}, CredID: ${s.awsCredentialId}, Date: ${s.createdAt}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('DB Check failed:', err);
    process.exit(1);
  }
}

checkDb();
