# Prisma Setup Guide for NestJS Backend

## Overview
This backend uses Prisma ORM to connect to a Neon PostgreSQL database.

## Setup Instructions

### 1. Configure Database Connection

Update the `.env` file with your Neon database connection string:

```env
DATABASE_URL="postgresql://[user]:[password]@[neon-hostname]/[database]?sslmode=require"
```

**To get your Neon connection string:**
1. Log in to [Neon Console](https://console.neon.tech)
2. Select your project
3. Go to the "Connection Details" section
4. Copy the connection string
5. Replace the placeholder in `.env`

### 2. Generate Prisma Client

After setting up your database URL, generate the Prisma Client:

```bash
npm run prisma:generate
```

This creates the type-safe Prisma Client in `src/generated/prisma`.

### 3. Create Your First Migration

Run your first migration to create the database tables:

```bash
npm run prisma:migrate
```

You'll be prompted to name your migration (e.g., "init" or "initial_setup").

## Available Prisma Commands

- `npm run prisma:generate` - Generate Prisma Client after schema changes
- `npm run prisma:migrate` - Create and apply migrations (development)
- `npm run prisma:migrate:prod` - Apply migrations in production
- `npm run prisma:studio` - Open Prisma Studio (visual database editor)
- `npm run prisma:seed` - Run seed script (if you create one)

## Schema Location

Your Prisma schema is located at: `prisma/schema.prisma`

## Using Prisma in Your NestJS Services

The `PrismaService` is already set up and can be injected into any service:

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class YourService {
  constructor(private prisma: PrismaService) {}

  async getUsers() {
    return this.prisma.user.findMany();
  }

  async createUser(email: string, name?: string) {
    return this.prisma.user.create({
      data: { email, name },
    });
  }
}
```

## Example Model

The schema includes a sample `User` model:

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Modify this model or add new models according to your needs.

## Database Management

### View Your Data
Run Prisma Studio to view and edit your database visually:
```bash
npm run prisma:studio
```

### Reset Database (Development Only)
To reset your database and reapply all migrations:
```bash
npx prisma migrate reset
```

⚠️ **Warning:** This will delete all data!

## Troubleshooting

### Connection Issues
- Ensure your Neon database is active
- Check that your connection string includes `?sslmode=require`
- Verify your IP is allowed in Neon's settings (or enable "Accept connections from all IPs")

### Generate Errors
If you get errors about missing Prisma Client:
1. Run `npm run prisma:generate`
2. Restart your TypeScript server

## Resources

- [Prisma Documentation](https://www.prisma.io/docs)
- [Neon Documentation](https://neon.tech/docs)
- [NestJS with Prisma](https://docs.nestjs.com/recipes/prisma)
