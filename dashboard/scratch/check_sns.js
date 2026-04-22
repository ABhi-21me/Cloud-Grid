
import 'dotenv/config';
import AwsCredential from '../server/models/AwsCredential.js';
import User from '../server/models/User.js';

async function check() {
  try {
    const users = await User.findAll();
    for (const user of users) {
      console.log(`User: ${user.email}`);
      console.log(`Settings SNS: ${user.settings?.snsTopicArn || 'None'}`);
      
      const creds = await AwsCredential.findAll({ where: { userId: user.id } });
      creds.forEach(c => {
        console.log(`  Cred [${c.label}] (Default: ${c.isDefault}): SNS=${c.snsTopicArn || 'None'}`);
      });
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

check();
