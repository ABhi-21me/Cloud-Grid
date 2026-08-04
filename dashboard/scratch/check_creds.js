import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import { sequelize } from '../server/config/db.js';
import AwsCredential from '../server/models/AwsCredential.js';

async function check() {
  try {
    await sequelize.authenticate();
    const creds = await AwsCredential.findAll();
    console.log('Credentials found:', creds.length);
    creds.forEach(c => {
      console.log(`- ID: ${c.id}, Label: ${c.label}, Default: ${c.isDefault}, UserID: ${c.userId}, SNS: ${c.snsTopicArn}`);
    });
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

check();
