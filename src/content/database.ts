import type { Topic } from '@/types';

export const databaseTopic: Topic = {
    id: 'database',
    title: 'Database Fundamentals',
    shortTitle: 'Database',
    description:
        'Write efficient database queries, design proper schemas, and understand performance implications. Covers indexing, transactions, and common pitfalls.',
    icon: 'Database',
    color: 'orange',
    principles: [
        {
            id: 'n-plus-one',
            title: 'Avoiding N+1 Queries',
            shortTitle: 'N+1 Problem',
            description:
                'The N+1 problem occurs when code executes N additional queries to fetch related data for N records. Recognize and fix this common performance killer.',
            keyPoints: [
                'One query for parent, N queries for children = N+1',
                'Use eager loading (JOIN or separate batch query)',
                'ORMs often hide N+1 behind lazy loading',
                'Monitor query count in development',
            ],
            examples: [
                {
                    title: 'N+1 query pattern',
                    language: 'typescript',
                    isGood: false,
                    description: 'Fetching 100 posts triggers 101 database queries',
                    code: `// Repository method seems innocuous
class PostRepository {
  async findAll(): Promise<Post[]> {
    return db.query('SELECT * FROM posts LIMIT 100');
  }
}

class UserRepository {
  async findById(id: string): Promise<User> {
    return db.query('SELECT * FROM users WHERE id = $1', [id]);
  }
}

// Controller triggers N+1
async function getPostsWithAuthors(req: Request, res: Response) {
  const posts = await postRepository.findAll();  // 1 query
  
  // For each post, fetch the author - 100 more queries!
  const postsWithAuthors = await Promise.all(
    posts.map(async (post) => ({
      ...post,
      author: await userRepository.findById(post.authorId),  // N queries
    }))
  );

  res.json(postsWithAuthors);
}

// With ORM lazy loading - even more hidden
const posts = await Post.findAll();
for (const post of posts) {
  console.log(post.author.name);  // Each access triggers a query!
}

// Total: 101 queries for 100 posts
// At 10ms per query = 1+ second response time
// Database connection pool exhaustion under load`,
                },
                {
                    title: 'Eager loading solutions',
                    language: 'typescript',
                    isGood: true,
                    description: 'Fetch all related data in minimal queries',
                    code: `// Solution 1: JOIN query
class PostRepository {
  async findAllWithAuthors(): Promise<PostWithAuthor[]> {
    const result = await db.query(\`
      SELECT 
        p.*,
        u.id as author_id,
        u.name as author_name,
        u.email as author_email,
        u.avatar_url as author_avatar
      FROM posts p
      JOIN users u ON p.author_id = u.id
      LIMIT 100
    \`);

    return result.rows.map(row => ({
      id: row.id,
      title: row.title,
      content: row.content,
      author: {
        id: row.author_id,
        name: row.author_name,
        email: row.author_email,
        avatarUrl: row.author_avatar,
      },
    }));
  }
}
// Total: 1 query

// Solution 2: Batch loading (DataLoader pattern)
import DataLoader from 'dataloader';

const userLoader = new DataLoader<string, User>(async (userIds) => {
  // Single query for all user IDs
  const users = await db.query(
    'SELECT * FROM users WHERE id = ANY($1)',
    [userIds]
  );
  
  // Return in same order as input IDs
  const userMap = new Map(users.rows.map(u => [u.id, u]));
  return userIds.map(id => userMap.get(id)!);
});

async function getPostsWithAuthors() {
  const posts = await postRepository.findAll();  // 1 query
  
  // DataLoader batches and dedupes automatically
  const postsWithAuthors = await Promise.all(
    posts.map(async (post) => ({
      ...post,
      author: await userLoader.load(post.authorId),  // Batched!
    }))
  );

  return postsWithAuthors;
}
// Total: 2 queries (posts + batch users)

// Solution 3: ORM eager loading (Prisma example)
const posts = await prisma.post.findMany({
  take: 100,
  include: {
    author: true,  // Eager load authors
    comments: {
      include: {
        author: true,  // Nested eager loading
      },
      take: 5,
    },
  },
});
// Generates optimized queries automatically

// Solution 4: Query builder with relations (Knex/Objection)
const posts = await Post.query()
  .withGraphFetched('author')
  .withGraphFetched('comments.[author]')
  .limit(100);`,
                },
            ],
        },
        {
            id: 'indexing',
            title: 'Database Indexing',
            shortTitle: 'Indexing',
            description:
                'Indexes dramatically speed up queries but have costs. Know when to add indexes and how to design them effectively.',
            keyPoints: [
                'Index columns used in WHERE, JOIN, ORDER BY',
                'Composite indexes must match query column order',
                'Indexes slow down writes - don\'t over-index',
                'Use EXPLAIN ANALYZE to verify index usage',
            ],
            examples: [
                {
                    title: 'Missing or wrong indexes',
                    language: 'sql',
                    isGood: false,
                    description: 'Slow queries due to full table scans',
                    code: `-- Table with no indexes (except primary key)
CREATE TABLE orders (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  status VARCHAR(20) NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- This query does a full table scan - O(n)
SELECT * FROM orders 
WHERE user_id = '123e4567-e89b-12d3-a456-426614174000'
ORDER BY created_at DESC;
-- Seq Scan on orders (rows=1000000, time=2500ms)

-- Adding wrong index
CREATE INDEX idx_orders_status ON orders(status);

-- Still slow! We're filtering by user_id, not status
SELECT * FROM orders WHERE user_id = '...' ORDER BY created_at DESC;
-- Still a sequential scan

-- Composite index in wrong order
CREATE INDEX idx_orders_date_user ON orders(created_at, user_id);

-- Index not used efficiently - leading column must be in WHERE
SELECT * FROM orders WHERE user_id = '...' ORDER BY created_at DESC;
-- Index Scan but not optimal`,
                },
                {
                    title: 'Strategic index design',
                    language: 'sql',
                    isGood: true,
                    description: 'Indexes matched to actual query patterns',
                    code: `-- Analyze your actual queries first!
-- Common queries:
-- 1. Get user's orders: WHERE user_id = ? ORDER BY created_at DESC
-- 2. Get pending orders: WHERE status = 'pending' ORDER BY created_at
-- 3. Dashboard stats: WHERE created_at > ? AND status = ?

-- Index for query 1: user's orders sorted by date
CREATE INDEX idx_orders_user_date ON orders(user_id, created_at DESC);

-- Now the query uses index efficiently
EXPLAIN ANALYZE
SELECT * FROM orders 
WHERE user_id = '123e4567-e89b-12d3-a456-426614174000'
ORDER BY created_at DESC
LIMIT 20;
-- Index Scan using idx_orders_user_date (rows=20, time=0.5ms)

-- Index for query 2: orders by status and date
CREATE INDEX idx_orders_status_date ON orders(status, created_at DESC)
WHERE status IN ('pending', 'processing');  -- Partial index!

-- Partial index is smaller and faster for common status values
SELECT * FROM orders WHERE status = 'pending' ORDER BY created_at DESC;
-- Index Scan using idx_orders_status_date (time=1ms)

-- Covering index to avoid table lookups
CREATE INDEX idx_orders_user_covering ON orders(user_id, created_at DESC)
INCLUDE (status, total);  -- Include columns needed in SELECT

-- Index-only scan - doesn't need to read table
SELECT status, total, created_at 
FROM orders 
WHERE user_id = '...' 
ORDER BY created_at DESC 
LIMIT 10;
-- Index Only Scan (time=0.3ms)

-- Monitor index usage
SELECT 
  indexrelname as index_name,
  idx_scan as times_used,
  idx_tup_read as tuples_read,
  idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

-- Find unused indexes (candidates for removal)
SELECT indexrelname FROM pg_stat_user_indexes 
WHERE idx_scan = 0 AND indexrelname NOT LIKE '%_pkey';

-- Always EXPLAIN ANALYZE before and after
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT * FROM orders WHERE user_id = '...' ORDER BY created_at DESC;`,
                },
            ],
        },
        {
            id: 'transactions',
            title: 'Transaction Management',
            shortTitle: 'Transactions',
            description:
                'Use transactions to ensure data consistency across multiple operations. Understand isolation levels and their trade-offs.',
            keyPoints: [
                'ACID: Atomic, Consistent, Isolated, Durable',
                'Wrap related operations in a transaction',
                'Choose appropriate isolation level',
                'Handle deadlocks and retries',
            ],
            examples: [
                {
                    title: 'Operations without transactions',
                    language: 'typescript',
                    isGood: false,
                    description: 'Partial failures leave data inconsistent',
                    code: `async function transferMoney(fromId: string, toId: string, amount: number) {
  // Get current balances
  const fromAccount = await db.query(
    'SELECT balance FROM accounts WHERE id = $1',
    [fromId]
  );
  const toAccount = await db.query(
    'SELECT balance FROM accounts WHERE id = $1',
    [toId]
  );

  // Validate
  if (fromAccount.rows[0].balance < amount) {
    throw new Error('Insufficient funds');
  }

  // Deduct from sender
  await db.query(
    'UPDATE accounts SET balance = balance - $1 WHERE id = $2',
    [amount, fromId]
  );

  // ⚠️ If this fails, money is lost!
  // - Network error
  // - Database crash
  // - toId doesn't exist
  
  // Add to recipient
  await db.query(
    'UPDATE accounts SET balance = balance + $1 WHERE id = $2',
    [amount, toId]
  );

  // Also: race condition if two transfers happen simultaneously
  // Both might read the same balance, then both deduct
}`,
                },
                {
                    title: 'Proper transaction handling',
                    language: 'typescript',
                    isGood: true,
                    description: 'Atomic operations with proper isolation and error handling',
                    code: `async function transferMoney(fromId: string, toId: string, amount: number) {
  const client = await pool.connect();
  
  try {
    // Start transaction
    await client.query('BEGIN');

    // Lock rows to prevent concurrent modifications
    const fromAccount = await client.query(
      'SELECT balance FROM accounts WHERE id = $1 FOR UPDATE',
      [fromId]
    );
    
    if (!fromAccount.rows[0]) {
      throw new AccountNotFoundError(fromId);
    }
    
    if (fromAccount.rows[0].balance < amount) {
      throw new InsufficientFundsError(fromId, amount);
    }

    const toAccount = await client.query(
      'SELECT id FROM accounts WHERE id = $1 FOR UPDATE',
      [toId]
    );
    
    if (!toAccount.rows[0]) {
      throw new AccountNotFoundError(toId);
    }

    // Both updates happen atomically
    await client.query(
      'UPDATE accounts SET balance = balance - $1 WHERE id = $2',
      [amount, fromId]
    );
    
    await client.query(
      'UPDATE accounts SET balance = balance + $1 WHERE id = $2',
      [amount, toId]
    );

    // Record the transfer
    await client.query(
      \`INSERT INTO transfers (from_account, to_account, amount, created_at)
       VALUES ($1, $2, $3, NOW())\`,
      [fromId, toId, amount]
    );

    // Commit - all or nothing
    await client.query('COMMIT');
    
  } catch (error) {
    // Rollback on any error
    await client.query('ROLLBACK');
    throw error;
  } finally {
    // Always release the client
    client.release();
  }
}

// Reusable transaction helper
async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Usage
const result = await withTransaction(async (client) => {
  await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [100, fromId]);
  await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [100, toId]);
  return { success: true };
});

// With retry for deadlocks
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3
): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const isDeadlock = error.code === '40P01';  // PostgreSQL deadlock
      const isSerializationFailure = error.code === '40001';
      
      if ((isDeadlock || isSerializationFailure) && attempt < maxRetries) {
        await sleep(Math.pow(2, attempt) * 100);  // Exponential backoff
        continue;
      }
      throw error;
    }
  }
  throw new Error('Max retries exceeded');
}

// Combined usage
await withRetry(() => withTransaction(async (client) => {
  // Transaction logic with automatic retry on conflicts
}));`,
                },
            ],
        },
        {
            id: 'query-optimization',
            title: 'Query Optimization',
            shortTitle: 'Query Optimization',
            description:
                'Write efficient queries that scale. Avoid common patterns that seem simple but perform poorly on large datasets.',
            keyPoints: [
                'SELECT only columns you need',
                'Use LIMIT for large result sets',
                'Avoid functions on indexed columns in WHERE',
                'Batch operations instead of row-by-row',
            ],
            examples: [
                {
                    title: 'Inefficient query patterns',
                    language: 'sql',
                    isGood: false,
                    description: 'Common mistakes that kill database performance',
                    code: `-- Anti-pattern 1: SELECT * when you only need a few columns
SELECT * FROM users WHERE status = 'active';
-- Fetches 50 columns when you only need 3
-- More I/O, more network transfer, more memory

-- Anti-pattern 2: No LIMIT on large tables
SELECT * FROM audit_logs WHERE created_at > '2024-01-01';
-- Could return millions of rows, crash your server

-- Anti-pattern 3: Function on indexed column
SELECT * FROM orders WHERE YEAR(created_at) = 2024;
-- Can't use index! Has to evaluate function for every row
-- Same problem:
SELECT * FROM users WHERE LOWER(email) = 'test@example.com';

-- Anti-pattern 4: OR conditions that prevent index use
SELECT * FROM products 
WHERE category_id = 5 OR price < 100;
-- Often results in full table scan

-- Anti-pattern 5: Implicit type conversion
SELECT * FROM users WHERE id = '123';  -- id is INT
-- String '123' forces conversion, may skip index

-- Anti-pattern 6: LIKE with leading wildcard
SELECT * FROM products WHERE name LIKE '%laptop%';
-- Cannot use B-tree index, full table scan

-- Anti-pattern 7: Large IN clause
SELECT * FROM orders WHERE user_id IN (
  SELECT id FROM users WHERE country = 'US'
);
-- Subquery re-executed for each row (in some DBs)`,
                },
                {
                    title: 'Optimized query patterns',
                    language: 'sql',
                    isGood: true,
                    description: 'Efficient queries that scale to millions of rows',
                    code: `-- Select only needed columns
SELECT id, name, email FROM users WHERE status = 'active';
-- 90% less data transferred

-- Always use LIMIT with OFFSET or cursor
SELECT id, name, email FROM users 
WHERE status = 'active'
ORDER BY created_at DESC
LIMIT 20;

-- Use index-friendly date ranges
SELECT * FROM orders 
WHERE created_at >= '2024-01-01' 
  AND created_at < '2025-01-01';
-- Index on created_at is fully utilized

-- Use computed/functional indexes for function-based lookups
CREATE INDEX idx_users_email_lower ON users(LOWER(email));
-- Now this is fast:
SELECT * FROM users WHERE LOWER(email) = 'test@example.com';

-- Split OR into UNION for better index use
SELECT * FROM products WHERE category_id = 5
UNION ALL
SELECT * FROM products WHERE price < 100 AND category_id != 5;
-- Each can use its own index

-- Use EXISTS instead of large IN
SELECT * FROM orders o
WHERE EXISTS (
  SELECT 1 FROM users u 
  WHERE u.id = o.user_id 
  AND u.country = 'US'
);
-- Or better, use a JOIN:
SELECT o.* FROM orders o
JOIN users u ON o.user_id = u.id
WHERE u.country = 'US';

-- Full-text search for LIKE queries
CREATE INDEX idx_products_name_trgm ON products 
USING gin(name gin_trgm_ops);  -- PostgreSQL trigram index
-- Now this is fast:
SELECT * FROM products WHERE name ILIKE '%laptop%';

-- Batch inserts instead of row-by-row
-- Bad: 1000 INSERT statements
-- Good: Single INSERT with multiple values
INSERT INTO events (type, data, created_at) VALUES
  ('click', '{"page": "/home"}', NOW()),
  ('click', '{"page": "/about"}', NOW()),
  ('view', '{"page": "/products"}', NOW()),
  -- ... hundreds more
  ('click', '{"page": "/checkout"}', NOW());

-- Or use COPY for bulk loading (PostgreSQL)
COPY events (type, data, created_at) FROM '/tmp/events.csv' CSV;

-- Batch updates
UPDATE products 
SET price = price * 1.1
WHERE category_id = 5;
-- Not: loop through and update one at a time`,
                },
            ],
        },
        {
            id: 'migrations',
            title: 'Database Migrations',
            shortTitle: 'Migrations',
            description:
                'Manage database schema changes safely across environments. Write reversible migrations and handle deployments without downtime.',
            keyPoints: [
                'Migrations must be version controlled',
                'Make migrations reversible when possible',
                'Test migrations on production-like data',
                'Avoid locking tables during deployment',
            ],
            examples: [
                {
                    title: 'Dangerous migration patterns',
                    language: 'typescript',
                    isGood: false,
                    description: 'Migrations that cause downtime or data loss',
                    code: `// Migration that locks table for minutes
export async function up(db: Database) {
  // Adding NOT NULL column without default
  // Locks table while rewriting all rows
  await db.schema.alterTable('orders', (table) => {
    table.string('tracking_number').notNullable();  // 💀 LOCKS TABLE
  });
}

// Renaming column in one step
export async function up(db: Database) {
  await db.schema.alterTable('users', (table) => {
    table.renameColumn('name', 'full_name');  // 💀 Breaks all running code
  });
}

// Deleting column that code still uses
export async function up(db: Database) {
  await db.schema.alterTable('users', (table) => {
    table.dropColumn('legacy_id');  // 💀 Code might still reference this
  });
}

// No down migration
export async function up(db: Database) {
  // Complex changes...
}
// Missing down() - can't rollback!

// Irreversible data transformation
export async function up(db: Database) {
  await db.raw(\`
    UPDATE users SET email = LOWER(email)
  \`);
  // Can't recover original case
}`,
                },
                {
                    title: 'Safe migration patterns',
                    language: 'typescript',
                    isGood: true,
                    description: 'Zero-downtime migrations with rollback capability',
                    code: `// Safe column addition with default
export async function up(db: Database) {
  // Add nullable column first (instant, no lock)
  await db.schema.alterTable('orders', (table) => {
    table.string('tracking_number').nullable();
  });
}

export async function down(db: Database) {
  await db.schema.alterTable('orders', (table) => {
    table.dropColumn('tracking_number');
  });
}

// Safe column rename: expand-contract pattern
// Step 1: Add new column (this migration)
export async function up(db: Database) {
  await db.schema.alterTable('users', (table) => {
    table.string('full_name').nullable();
  });
  
  // Backfill data
  await db.raw('UPDATE users SET full_name = name WHERE full_name IS NULL');
}

// Step 2: Update code to write to BOTH columns
// Step 3: Deploy code
// Step 4: Run migration to copy remaining data
// Step 5: Update code to read from new column only
// Step 6: Drop old column (separate migration, after code is stable)

// Safe NOT NULL addition
export async function up(db: Database) {
  // 1. Add column as nullable
  await db.schema.alterTable('orders', (table) => {
    table.string('tracking_number').nullable();
  });

  // 2. Set default for new rows
  await db.raw(\`
    ALTER TABLE orders 
    ALTER COLUMN tracking_number SET DEFAULT 'PENDING'
  \`);

  // 3. Backfill in batches (don't lock table)
  await db.raw(\`
    UPDATE orders 
    SET tracking_number = 'LEGACY-' || id 
    WHERE tracking_number IS NULL
    LIMIT 10000
  \`);
  // Repeat until all rows updated (via separate job)
}

// Separate migration after backfill complete:
export async function up(db: Database) {
  // 4. Add NOT NULL constraint
  await db.raw(\`
    ALTER TABLE orders 
    ALTER COLUMN tracking_number SET NOT NULL
  \`);
}

// Index creation without locking (PostgreSQL)
export async function up(db: Database) {
  // CONCURRENTLY prevents table lock
  await db.raw(\`
    CREATE INDEX CONCURRENTLY idx_orders_tracking 
    ON orders(tracking_number)
  \`);
}

// Large data migration in batches
export async function up(db: Database) {
  const BATCH_SIZE = 5000;
  let processed = 0;

  while (true) {
    const result = await db.raw(\`
      WITH batch AS (
        SELECT id FROM legacy_data 
        WHERE migrated = false 
        LIMIT \${BATCH_SIZE}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE legacy_data 
      SET 
        new_format = transform(old_format),
        migrated = true
      WHERE id IN (SELECT id FROM batch)
      RETURNING id
    \`);

    processed += result.rowCount;
    console.log(\`Migrated \${processed} rows\`);

    if (result.rowCount < BATCH_SIZE) break;
    
    // Small delay to reduce database load
    await sleep(100);
  }
}`,
                },
            ],
        },
    ],
};
