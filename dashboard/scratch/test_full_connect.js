import 'dotenv/config';
import connectDB from '../server/config/db.js';

async function test() {
  const success = await connectDB();
  if (success) {
    console.log('Full connectDB success!');
    process.exit(0);
  } else {
    console.error('Full connectDB FAILED.');
    process.exit(1);
  }
}

test();
