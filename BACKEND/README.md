# Julie backend

This directory contains the existing Julie Node.js HTTP API, SQLite persistence layer, domain modules, tests, and the Prisma schema reference.

## Run locally

- Node.js 22.18 or newer.
- From this directory: `npm test` then `npm start`.
- The server serves the frontend from the sibling `../WEB/public` directory.
- Configure production values using environment variables. Never commit `.env` files or credentials.

## Database status

SQLite is the implemented runtime database. `prisma/schema.prisma` is a design reference only; PostgreSQL migration is not complete or verified. See `docs/IMPLEMENTATION_STATUS.md` and `docs/DEPLOYMENT.md`.
