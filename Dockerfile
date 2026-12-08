# Build stage
FROM node:24-alpine AS builder

# Install pnpm and native build tools for better-sqlite3
RUN apk add --no-cache python3 make g++ && corepack enable && corepack prepare pnpm@9.15.4 --activate

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml* ./

# Install dependencies (including devDependencies for build)
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build (rspack via Nest CLI) to dist
RUN pnpm build

# Initialize the teaching database from the committed migration
RUN node -e "require('node:fs').closeSync(require('node:fs').openSync('prisma7.db', 'a'))" && pnpm db:migrate

# Production stage
FROM node:24-alpine AS production

# Install pnpm and native build tools for better-sqlite3
RUN apk add --no-cache python3 make g++ && corepack enable && corepack prepare pnpm@9.15.4 --activate

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy package files
COPY package.json pnpm-lock.yaml* ./

# Install production dependencies only
RUN pnpm install --frozen-lockfile --prod

# Copy built artifacts from the builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma7.db ./data/prisma7.db

ENV PRISMA_DATABASE_URL=file:/app/data/prisma7.db

# Change ownership to non-root user
RUN chown -R nodejs:nodejs /app

USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/task || exit 1

# Start the application
CMD ["node", "dist/main.js"]
