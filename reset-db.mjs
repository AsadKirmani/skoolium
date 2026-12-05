import postgres from 'postgres';
import dotenv from 'dotenv';

// .env.local se DATABASE_URL load karne ke liye
dotenv.config({ path: '.env.local' });

// Agar aapke env variable ka naam alag hai (jaise POSTGRES_URL), toh yahan change kar lein
const connectionString = process.env.DATABASE_URL; 

if (!connectionString) {
  console.error('❌ Error: DATABASE_URL nahi mila! Apni .env.local file check karein ya connection string yahan paste karein.');
  process.exit(1);
}

const sql = postgres(connectionString);

async function resetDatabase() {
  try {
    console.log('⏳ Database schemas drop ho rahe hain...');
    
    await sql.unsafe(`
      DROP SCHEMA IF EXISTS drizzle CASCADE;
      DROP SCHEMA public CASCADE;
      CREATE SCHEMA public;
      GRANT ALL ON SCHEMA public TO public;
    `);

    console.log('✅ Database successfully clean aur reset ho gaya hai!');
  } catch (error) {
    console.error('❌ Reset fail ho gaya:', error);
  } finally {
    await sql.end();
  }
}

resetDatabase();
