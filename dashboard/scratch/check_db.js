
import dotenv from 'dotenv';
dotenv.config();

async function checkDb() {
  try {
    const { sequelize } = await import('../server/config/db.js');
    const Threat = (await import('../server/models/Threat.js')).default;
    const User = (await import('../server/models/User.js')).default;
    const AwsCredential = (await import('../server/models/AwsCredential.js')).default;

    await sequelize.authenticate();
    const threatsCount = await Threat.count();
    console.log(`Total threats in DB: ${threatsCount}`);
    
    if (threatsCount > 0) {
      const latestThreats = await Threat.findAll({ limit: 5, order: [['createdAt', 'DESC']] });
      latestThreats.forEach(t => {
        console.log(`- Threat ID: ${t.id}, UserID: ${t.userId}, CredID: ${t.awsCredentialId}, Issue: ${t.issue}`);
      });
    }

    const users = await User.findAll();
    console.log(`Total users: ${users.length}`);
    users.forEach(u => {
      console.log(`- User ID: ${u.id}, Name: ${u.name}, Email: ${u.email}`);
    });

    const creds = await AwsCredential.findAll();
    console.log(`Total credentials: ${creds.length}`);
    creds.forEach(c => {
      console.log(`- Cred ID: ${c.id}, UserID: ${c.userId}, Label: ${c.label}, Default: ${c.isDefault}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('DB Check failed:', err);
    process.exit(1);
  }
}

checkDb();
