const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');

// Create a connection pool for PostgreSQL
const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });

// Instantiate the Prisma PG adapter
const adapter = new PrismaPg(pool);

// Singleton pattern: Prevents creating multiple PrismaClient instances
// (important in development with hot-reload tools like nodemon)
// Prisma v7 requires passing the adapter for direct database connections
const prisma = new PrismaClient({ adapter });

module.exports = prisma;
