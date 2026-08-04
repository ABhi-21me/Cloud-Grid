import 'dotenv/config';
import { sequelize } from '../server/config/db.js';
import User from '../server/models/User.js';

async function run() {
  try {
    await sequelize.authenticate();
    const users = await User.findAll();
    console.log('Users:', users.length);
    users.forEach(u => console.log(`- ID: ${u.id}, Email: ${u.email}`));
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}
run();
