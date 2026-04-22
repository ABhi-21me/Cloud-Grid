import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function checkDb() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME
  });

  try {
    const [threats] = await connection.execute('SELECT * FROM threats');
    console.log('--- Threats ---');
    console.log(threats);

    const [scans] = await connection.execute('SELECT * FROM scans');
    console.log('--- Scans ---');
    console.log(scans);

    const [creds] = await connection.execute('SELECT * FROM aws_credentials');
    console.log('--- AWS Credentials ---');
    console.log(creds);

  } catch (err) {
    console.error(err);
  } finally {
    await connection.end();
  }
}

checkDb();
