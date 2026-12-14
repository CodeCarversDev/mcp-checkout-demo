import { defineConfig } from 'prisma/config';

// Prisma 7 no longer reads .env by itself. Node's loader keeps dotenv out of
// the dependencies; on Vercel and in CI the variables are already set.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the environment.
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // `prisma generate` needs no database; a placeholder keeps it working without one.
    url:
      process.env.DATABASE_URL ?? 'postgresql://placeholder:placeholder@localhost:5432/placeholder',
  },
});
