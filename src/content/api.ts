import type { Topic } from '@/types';

export const apiTopic: Topic = {
    id: 'api',
    title: 'API Design',
    shortTitle: 'API',
    description:
        'Best practices for designing APIs that are intuitive, consistent, and maintainable. Covers RESTful principles, error handling, and versioning.',
    icon: 'Network',
    color: 'green',
    principles: [
        {
            id: 'rest-resources',
            title: 'Resource-Oriented Design',
            shortTitle: 'Resources',
            description:
                'Design APIs around resources (nouns) rather than actions (verbs). Use HTTP methods to express operations on those resources.',
            keyPoints: [
                'URLs represent resources, not actions',
                'Use HTTP methods (GET, POST, PUT, DELETE) for operations',
                'Use plural nouns for collection endpoints',
                'Nest resources to show relationships',
            ],
            examples: [
                {
                    title: 'Action-oriented endpoints',
                    language: 'typescript',
                    isGood: false,
                    description: 'Verbs in URLs, inconsistent patterns',
                    code: `// Anti-pattern: Verbs in URLs
app.post('/createUser', createUser);
app.get('/getUser/:id', getUser);
app.post('/updateUser/:id', updateUser);
app.post('/deleteUser/:id', deleteUser);
app.get('/getUserOrders/:userId', getUserOrders);
app.post('/addOrderItem', addOrderItem);
app.get('/searchProducts', searchProducts);
app.post('/processPayment', processPayment);
app.get('/fetchAllCategories', fetchCategories);

// Problems:
// - Inconsistent naming (create vs add vs process)
// - Using POST for reads and deletes
// - No clear resource hierarchy
// - Hard to predict new endpoint names`,
                },
                {
                    title: 'Resource-oriented REST design',
                    language: 'typescript',
                    isGood: true,
                    description: 'Resources as nouns, HTTP methods as verbs',
                    code: `// Resource-oriented design
const router = express.Router();

// Users resource
router.get('/users', listUsers);              // GET /users
router.post('/users', createUser);            // POST /users
router.get('/users/:id', getUser);            // GET /users/123
router.put('/users/:id', updateUser);         // PUT /users/123
router.patch('/users/:id', patchUser);        // PATCH /users/123
router.delete('/users/:id', deleteUser);      // DELETE /users/123

// Nested resources for relationships
router.get('/users/:id/orders', getUserOrders);        // GET /users/123/orders
router.post('/users/:id/orders', createOrder);         // POST /users/123/orders
router.get('/users/:id/orders/:orderId', getOrder);    // GET /users/123/orders/456

// Order items as sub-resource
router.get('/orders/:id/items', getOrderItems);
router.post('/orders/:id/items', addOrderItem);
router.delete('/orders/:id/items/:itemId', removeOrderItem);

// Collections with query parameters
router.get('/products', listProducts);          // GET /products?category=electronics&sort=price
router.get('/products/search', searchProducts); // GET /products/search?q=laptop

// Actions that don't fit CRUD can use verbs as sub-resources
router.post('/orders/:id/cancel', cancelOrder);   // POST /orders/123/cancel
router.post('/users/:id/verify', verifyUser);     // POST /users/123/verify`,
                },
            ],
        },
        {
            id: 'error-handling',
            title: 'Consistent Error Responses',
            shortTitle: 'Error Handling',
            description:
                'Return consistent, informative error responses that help clients understand what went wrong and how to fix it.',
            keyPoints: [
                'Use appropriate HTTP status codes',
                'Provide machine-readable error codes',
                'Include human-readable messages',
                'Add details for validation errors',
            ],
            examples: [
                {
                    title: 'Inconsistent error responses',
                    language: 'typescript',
                    isGood: false,
                    description: 'Different formats, missing information, wrong status codes',
                    code: `// Inconsistent error handling across the API
app.post('/users', async (req, res) => {
  try {
    const user = await createUser(req.body);
    res.json(user);
  } catch (error) {
    // Generic 500 for everything
    res.status(500).json({ error: error.message });
  }
});

app.get('/orders/:id', async (req, res) => {
  const order = await getOrder(req.params.id);
  if (!order) {
    // Different format, 200 with error flag
    res.json({ success: false, error: 'Not found' });
  }
  res.json({ success: true, data: order });
});

app.post('/payments', async (req, res) => {
  if (!req.body.amount) {
    // Yet another format
    res.status(400).send('Amount is required');
  }
  // ...
});

// Problems:
// - Clients can't parse errors consistently
// - Status codes don't match the error type
// - No error codes for programmatic handling
// - Missing details on validation errors`,
                },
                {
                    title: 'Standardized error response format',
                    language: 'typescript',
                    isGood: true,
                    description: 'Consistent structure with proper status codes and details',
                    code: `// types/errors.ts
interface ApiError {
  code: string;           // Machine-readable: "USER_NOT_FOUND"
  message: string;        // Human-readable: "User not found"
  details?: ErrorDetail[];// Validation errors, field-specific info
  requestId?: string;     // For debugging/support
}

interface ErrorDetail {
  field?: string;
  code: string;
  message: string;
}

// Custom error classes
class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: ErrorDetail[]
  ) {
    super(message);
  }
}

class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(404, \`\${resource.toUpperCase()}_NOT_FOUND\`, \`\${resource} with id '\${id}' not found\`);
  }
}

class ValidationError extends AppError {
  constructor(details: ErrorDetail[]) {
    super(400, 'VALIDATION_ERROR', 'Request validation failed', details);
  }
}

// Global error handler middleware
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  const requestId = req.headers['x-request-id'] as string;

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      code: error.code,
      message: error.message,
      details: error.details,
      requestId,
    });
  }

  // Log unexpected errors
  logger.error('Unhandled error', { error, requestId });

  // Don't leak internal details
  res.status(500).json({
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
    requestId,
  });
});

// Usage in routes
app.get('/users/:id', async (req, res, next) => {
  try {
    const user = await userService.findById(req.params.id);
    if (!user) {
      throw new NotFoundError('User', req.params.id);
    }
    res.json({ data: user });
  } catch (error) {
    next(error);
  }
});

app.post('/users', async (req, res, next) => {
  try {
    const validation = validateCreateUser(req.body);
    if (!validation.valid) {
      throw new ValidationError(validation.errors.map(e => ({
        field: e.path,
        code: e.code,
        message: e.message,
      })));
    }
    const user = await userService.create(req.body);
    res.status(201).json({ data: user });
  } catch (error) {
    next(error);
  }
});

// Response examples:
// 404: { "code": "USER_NOT_FOUND", "message": "User with id '123' not found", "requestId": "abc-123" }
// 400: { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": [
//         { "field": "email", "code": "INVALID_FORMAT", "message": "Must be a valid email address" },
//         { "field": "age", "code": "MIN_VALUE", "message": "Must be at least 18" }
//       ], "requestId": "abc-123" }`,
                },
            ],
        },
        {
            id: 'pagination',
            title: 'Pagination and Filtering',
            shortTitle: 'Pagination',
            description:
                'Handle large collections efficiently with pagination, sorting, and filtering. Prevent performance issues and provide good UX.',
            keyPoints: [
                'Always paginate collection endpoints',
                'Use cursor-based pagination for large/changing data',
                'Return pagination metadata in response',
                'Support consistent filtering and sorting',
            ],
            examples: [
                {
                    title: 'No pagination or inconsistent pagination',
                    language: 'typescript',
                    isGood: false,
                    description: 'Returns all records or uses fragile offset pagination',
                    code: `// Returns ALL records - dangerous for large tables
app.get('/products', async (req, res) => {
  const products = await db.query('SELECT * FROM products');
  res.json(products); // Could return millions of rows
});

// Offset pagination - breaks with changing data
app.get('/orders', async (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = 20;
  const offset = (page - 1) * limit;

  const orders = await db.query(
    'SELECT * FROM orders ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  
  res.json(orders);
  // Problems:
  // - No total count for UI
  // - OFFSET is slow for large page numbers
  // - If new items are added, items shift between pages
  // - User might see duplicates or miss items
});`,
                },
                {
                    title: 'Cursor-based pagination with metadata',
                    language: 'typescript',
                    isGood: true,
                    description: 'Efficient, consistent pagination with full metadata',
                    code: `// types/pagination.ts
interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    cursor: string | null;
    hasMore: boolean;
    totalCount?: number;  // Optional - expensive for large tables
  };
}

interface PaginationParams {
  cursor?: string;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

// Cursor-based pagination implementation
async function paginateProducts(
  params: PaginationParams & { filters: ProductFilters }
): Promise<PaginatedResponse<Product>> {
  const { cursor, limit, sortBy, sortOrder, filters } = params;
  
  let query = db('products')
    .select('*')
    .where('status', 'active');

  // Apply filters
  if (filters.category) {
    query = query.where('category_id', filters.category);
  }
  if (filters.minPrice) {
    query = query.where('price', '>=', filters.minPrice);
  }
  if (filters.maxPrice) {
    query = query.where('price', '<=', filters.maxPrice);
  }

  // Cursor-based pagination
  if (cursor) {
    const decoded = decodeCursor(cursor);
    // Use keyset pagination - much faster than OFFSET
    if (sortOrder === 'asc') {
      query = query.where(sortBy, '>', decoded.value)
        .orWhere(function() {
          this.where(sortBy, decoded.value).andWhere('id', '>', decoded.id);
        });
    } else {
      query = query.where(sortBy, '<', decoded.value)
        .orWhere(function() {
          this.where(sortBy, decoded.value).andWhere('id', '<', decoded.id);
        });
    }
  }

  // Fetch one extra to determine hasMore
  const items = await query
    .orderBy(sortBy, sortOrder)
    .orderBy('id', sortOrder)
    .limit(limit + 1);

  const hasMore = items.length > limit;
  const data = items.slice(0, limit);
  
  const lastItem = data[data.length - 1];
  const nextCursor = lastItem 
    ? encodeCursor({ value: lastItem[sortBy], id: lastItem.id })
    : null;

  return {
    data,
    pagination: {
      cursor: nextCursor,
      hasMore,
    },
  };
}

// Router with query parameter handling
app.get('/products', async (req, res) => {
  const params = {
    cursor: req.query.cursor as string | undefined,
    limit: Math.min(parseInt(req.query.limit as string) || 20, 100),
    sortBy: req.query.sortBy as string || 'created_at',
    sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc',
    filters: {
      category: req.query.category as string | undefined,
      minPrice: req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined,
      maxPrice: req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined,
    },
  };

  const result = await paginateProducts(params);
  res.json(result);
});

// Example response:
// GET /products?limit=2&sortBy=price&sortOrder=asc&category=electronics
// {
//   "data": [
//     { "id": "p1", "name": "USB Cable", "price": 9.99, ... },
//     { "id": "p2", "name": "Mouse Pad", "price": 14.99, ... }
//   ],
//   "pagination": {
//     "cursor": "eyJ2YWx1ZSI6MTQuOTksImlkIjoicDIifQ==",
//     "hasMore": true
//   }
// }`,
                },
            ],
        },
        {
            id: 'versioning',
            title: 'API Versioning',
            shortTitle: 'Versioning',
            description:
                'Manage API evolution without breaking existing clients. Choose a versioning strategy and apply it consistently.',
            keyPoints: [
                'Version from day one',
                'Use URL path versioning for simplicity',
                'Document breaking vs non-breaking changes',
                'Maintain backward compatibility when possible',
            ],
            examples: [
                {
                    title: 'No versioning strategy',
                    language: 'typescript',
                    isGood: false,
                    description: 'Breaking changes affect all clients immediately',
                    code: `// No versioning - any change can break clients
app.get('/users/:id', async (req, res) => {
  const user = await getUser(req.params.id);
  // Original response
  res.json({
    id: user.id,
    name: user.fullName,      // Later renamed from 'name' to 'fullName'
    email: user.email,
    created: user.createdAt,  // Later changed to ISO string
  });
});

// "We need to change the response format"
// - Rename 'name' to 'firstName' + 'lastName'
// - Change 'created' to ISO 8601 format
// - Remove deprecated fields

// Breaking change! All clients break immediately.
// Mobile app v1.0 in app stores can't be updated.
// Partner integrations fail without warning.`,
                },
                {
                    title: 'URL-based versioning with migration path',
                    language: 'typescript',
                    isGood: true,
                    description: 'Clear versioning with coexisting versions',
                    code: `// Version in URL path - clearest approach
const v1Router = express.Router();
const v2Router = express.Router();

// V1 - Original API
v1Router.get('/users/:id', async (req, res) => {
  const user = await getUser(req.params.id);
  res.json({
    id: user.id,
    name: user.fullName,  // V1 format
    email: user.email,
    created: user.createdAt.getTime(), // Unix timestamp
  });
});

// V2 - New format with breaking changes
v2Router.get('/users/:id', async (req, res) => {
  const user = await getUser(req.params.id);
  res.json({
    id: user.id,
    firstName: user.firstName,      // Split name
    lastName: user.lastName,
    email: user.email,
    createdAt: user.createdAt.toISOString(), // ISO 8601
    // New fields
    avatarUrl: user.avatarUrl,
    preferences: user.preferences,
  });
});

// Mount versioned routers
app.use('/api/v1', v1Router);
app.use('/api/v2', v2Router);

// Add deprecation headers to old versions
app.use('/api/v1', (req, res, next) => {
  res.set('Deprecation', 'true');
  res.set('Sunset', 'Sat, 31 Dec 2025 23:59:59 GMT');
  res.set('Link', '</api/v2>; rel="successor-version"');
  next();
});

// Version negotiation for shared logic
function transformUserResponse(user: User, version: number) {
  const base = {
    id: user.id,
    email: user.email,
  };

  if (version === 1) {
    return {
      ...base,
      name: user.fullName,
      created: user.createdAt.getTime(),
    };
  }

  return {
    ...base,
    firstName: user.firstName,
    lastName: user.lastName,
    createdAt: user.createdAt.toISOString(),
    avatarUrl: user.avatarUrl,
    preferences: user.preferences,
  };
}

// Document the migration in CHANGELOG
/**
 * # API Changelog
 * 
 * ## v2.0.0 (2024-01-15)
 * 
 * ### Breaking Changes
 * - \`GET /users/:id\`: \`name\` split into \`firstName\` and \`lastName\`
 * - \`GET /users/:id\`: \`created\` renamed to \`createdAt\` (ISO 8601)
 * 
 * ### New Features
 * - \`GET /users/:id\`: Added \`avatarUrl\` and \`preferences\`
 * 
 * ### Migration Guide
 * - Update client to use \`firstName\` + \`lastName\` instead of \`name\`
 * - Parse \`createdAt\` as ISO 8601 string instead of Unix timestamp
 * 
 * ## v1 Deprecation
 * - v1 will be sunset on 2025-12-31
 * - Monitor \`Deprecation\` header in responses
 */`,
                },
            ],
        },
        {
            id: 'idempotency',
            title: 'Idempotent Operations',
            shortTitle: 'Idempotency',
            description:
                'Design operations that can be safely retried without unintended side effects. Critical for handling network failures and ensuring data consistency.',
            keyPoints: [
                'GET, PUT, DELETE should be naturally idempotent',
                'POST operations need idempotency keys',
                'Store and check idempotency keys server-side',
                'Return cached responses for duplicate requests',
            ],
            examples: [
                {
                    title: 'Non-idempotent payment endpoint',
                    language: 'typescript',
                    isGood: false,
                    description: 'Duplicate requests cause duplicate charges',
                    code: `app.post('/payments', async (req, res) => {
  const { amount, customerId, paymentMethodId } = req.body;

  // Create charge directly
  const charge = await stripe.charges.create({
    amount: amount * 100,
    currency: 'usd',
    customer: customerId,
    source: paymentMethodId,
  });

  // Save to database
  const payment = await db.payments.create({
    chargeId: charge.id,
    amount,
    customerId,
    status: 'completed',
  });

  res.json({ paymentId: payment.id });
});

// Problem scenario:
// 1. Client sends POST /payments
// 2. Server processes payment successfully
// 3. Response is lost due to network issue
// 4. Client retries the same request
// 5. Server charges the customer AGAIN
// 
// Customer is charged twice for the same order!`,
                },
                {
                    title: 'Idempotent payment with idempotency key',
                    language: 'typescript',
                    isGood: true,
                    description: 'Safe retries using client-provided idempotency key',
                    code: `// Idempotency key middleware
async function idempotencyMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const idempotencyKey = req.headers['idempotency-key'] as string;
  
  if (!idempotencyKey) {
    return res.status(400).json({
      code: 'MISSING_IDEMPOTENCY_KEY',
      message: 'Idempotency-Key header is required for POST requests',
    });
  }

  // Check for existing request with this key
  const existing = await redis.get(\`idempotency:\${idempotencyKey}\`);
  
  if (existing) {
    const cached = JSON.parse(existing);
    
    // Verify request body matches (prevent key reuse)
    const requestHash = hashRequest(req.body);
    if (cached.requestHash !== requestHash) {
      return res.status(422).json({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'Idempotency key already used with different request body',
      });
    }

    // Return cached response
    res.set('Idempotent-Replayed', 'true');
    return res.status(cached.statusCode).json(cached.body);
  }

  // Store key with "processing" status to handle concurrent requests
  const lockAcquired = await redis.set(
    \`idempotency:\${idempotencyKey}\`,
    JSON.stringify({ status: 'processing', requestHash: hashRequest(req.body) }),
    'NX', // Only set if not exists
    'EX', 300 // 5 minute TTL for processing
  );

  if (!lockAcquired) {
    return res.status(409).json({
      code: 'REQUEST_IN_PROGRESS',
      message: 'A request with this idempotency key is already being processed',
    });
  }

  // Capture the response
  const originalJson = res.json.bind(res);
  res.json = (body: any) => {
    // Store successful response for future retries
    redis.set(
      \`idempotency:\${idempotencyKey}\`,
      JSON.stringify({
        statusCode: res.statusCode,
        body,
        requestHash: hashRequest(req.body),
      }),
      'EX', 86400 // 24 hour TTL for completed requests
    );
    return originalJson(body);
  };

  next();
}

// Apply to POST/PATCH endpoints
app.post('/payments', idempotencyMiddleware, async (req, res) => {
  const { amount, customerId, paymentMethodId, orderId } = req.body;

  // Process payment knowing retries are safe
  const charge = await stripe.charges.create({
    amount: amount * 100,
    currency: 'usd',
    customer: customerId,
    source: paymentMethodId,
    idempotency_key: req.headers['idempotency-key'] as string, // Stripe also supports idempotency
  });

  const payment = await db.payments.create({
    chargeId: charge.id,
    amount,
    customerId,
    orderId,
    status: 'completed',
  });

  res.status(201).json({ paymentId: payment.id, chargeId: charge.id });
});

// Client usage:
// const idempotencyKey = \`order_\${orderId}_payment_\${Date.now()}\`;
// 
// const response = await fetch('/payments', {
//   method: 'POST',
//   headers: {
//     'Content-Type': 'application/json',
//     'Idempotency-Key': idempotencyKey,
//   },
//   body: JSON.stringify({ amount, customerId, paymentMethodId, orderId }),
// });
//
// Safe to retry with same idempotency key on failure!`,
                },
            ],
        },
    ],
};
