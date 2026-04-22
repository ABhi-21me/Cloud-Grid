import { Sequelize } from 'sequelize';
import mysql from 'mysql2/promise';

// ── helper: create the database if it doesn't exist yet ──────
async function ensureDatabase() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: (process.env.DB_PASS || '').trim(),
  });
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'cloudgrid'}\`;`);
  await conn.end();
}

// ── Sequelize instance (exported so models can import it) ─────
export const sequelize = new Sequelize(
  process.env.DB_NAME || 'cloudgrid',
  process.env.DB_USER || 'root',
  (process.env.DB_PASS || '').trim(),
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false,           // set to console.log to see SQL queries
    dialectOptions: {
      connectTimeout: 5000,
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 5000,
      idle: 10000,
    },
  }
);

// ── main connect function called from server.js ───────────────
const connectDB = async () => {
  try {
    await ensureDatabase();               // create DB if missing
    await sequelize.authenticate();       // test connection
    await sequelize.sync({ alter: true }); // create / update tables
    console.log('🗄️  MySQL connected and tables synced');
    return true;
  } catch (err) {
    console.error('⚠️  MySQL connection failed:', err.message);
    console.warn('   Server will start WITHOUT database. Auth/data routes will return 503.');
    console.warn('   Check DB_USER / DB_PASS in your .env file.');
    return false;
  }
};

export default connectDB;
