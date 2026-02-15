import mariadb from 'mariadb';
import dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

console.log("connect");

dotenv.config();

async function setupDatabase() {
  const pool = mariadb.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionLimit: 5
  });

  let conn;
  try {
    conn = await pool.getConnection();
    
    // Create database if not exists
    await conn.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_DATABASE}`);
    await conn.query(`USE ${process.env.DB_DATABASE}`);
    
    // Read and execute schema.sql
    const schemaSQL = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    const statements = schemaSQL.split(';').filter(stmt => stmt.trim());
    
    for (const statement of statements) {
      if (statement.trim()) {
        await conn.query(statement);
      }
    }
    
    console.log('✅ Database setup completed successfully!');
    
  } catch (err) {
    console.error('❌ Database setup failed:', err);
  } finally {
    if (conn) conn.end();
    await pool.end();
  }
}

setupDatabase();





