import 'dotenv/config';
import { sequelize } from '../server/config/db.js';
import AwsCredential from '../server/models/AwsCredential.js';
import User from '../server/models/User.js';

async function test() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connection has been established successfully.');
    
    // Check if user exists
    const users = await User.findAll();
    console.log(`✅ Found ${users.length} users.`);
    
    // Check if we can create a credential
    if (users.length > 0) {
      console.log('Testing credential creation...');
      // Just a dry run, don't actually save if you want to be safe, 
      // but here we want to test the full path.
    }
  } catch (error) {
    console.error('❌ Unable to connect to the database:', error);
  } finally {
    await sequelize.close();
  }
}

test();
