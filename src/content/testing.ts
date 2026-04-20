import type { Topic } from '@/types';

export const testingTopic: Topic = {
    id: 'testing',
    title: 'Testing Strategies',
    shortTitle: 'Testing',
    description:
        'Write effective tests that provide confidence without becoming a maintenance burden. Covers unit, integration, and end-to-end testing patterns.',
    icon: 'TestTube',
    color: 'amber',
    principles: [
        {
            id: 'test-pyramid',
            title: 'Testing Pyramid',
            shortTitle: 'Test Pyramid',
            description:
                'Balance different types of tests for optimal coverage and speed. Many fast unit tests, fewer integration tests, and even fewer E2E tests.',
            keyPoints: [
                'Unit tests: fast, isolated, test business logic',
                'Integration tests: verify component interactions',
                'E2E tests: critical user flows only',
                'Avoid inverted pyramid (too many slow E2E tests)',
            ],
            examples: [
                {
                    title: 'Inverted pyramid - too many E2E tests',
                    language: 'typescript',
                    isGood: false,
                    description: 'Over-reliance on slow, flaky E2E tests',
                    code: `// Every feature tested via E2E - slow and flaky
// tests/e2e/user-registration.spec.ts
test('user can register', async ({ page }) => {
  await page.goto('/register');
  await page.fill('[name=email]', 'test@example.com');
  await page.fill('[name=password]', 'password123');
  await page.click('button[type=submit]');
  await expect(page).toHaveURL('/dashboard');
});

// tests/e2e/email-validation.spec.ts
test('shows error for invalid email', async ({ page }) => {
  await page.goto('/register');
  await page.fill('[name=email]', 'not-an-email');
  await page.fill('[name=password]', 'password123');
  await page.click('button[type=submit]');
  await expect(page.locator('.error')).toContainText('Invalid email');
});

// tests/e2e/password-validation.spec.ts
test('shows error for short password', async ({ page }) => {
  // Another full browser test for simple validation...
});

// tests/e2e/password-match.spec.ts
// tests/e2e/existing-email.spec.ts
// tests/e2e/... (50 more E2E tests)

// Problems:
// - CI takes 30+ minutes
// - Tests flaky due to timing, network
// - Simple logic changes require browser tests
// - Developers skip tests because they're slow`,
                },
                {
                    title: 'Balanced testing pyramid',
                    language: 'typescript',
                    isGood: true,
                    description: 'Unit tests for logic, integration for boundaries, E2E for critical paths',
                    code: `// ===== UNIT TESTS (Many, fast, isolated) =====
// tests/unit/validation.test.ts
describe('validateEmail', () => {
  it('accepts valid email formats', () => {
    expect(validateEmail('user@example.com')).toBe(true);
    expect(validateEmail('user+tag@example.co.uk')).toBe(true);
  });

  it('rejects invalid email formats', () => {
    expect(validateEmail('not-an-email')).toBe(false);
    expect(validateEmail('@example.com')).toBe(false);
    expect(validateEmail('user@')).toBe(false);
  });
});

describe('validatePassword', () => {
  it('requires minimum length', () => {
    expect(validatePassword('short').valid).toBe(false);
    expect(validatePassword('short').errors).toContain('MIN_LENGTH');
  });

  it('requires uppercase letter', () => {
    expect(validatePassword('lowercase123').valid).toBe(false);
  });
});

// tests/unit/UserService.test.ts
describe('UserService', () => {
  it('hashes password before saving', async () => {
    const mockRepo = { save: jest.fn() };
    const mockHasher = { hash: jest.fn().mockResolvedValue('hashed') };
    const service = new UserService(mockRepo, mockHasher);

    await service.register({ email: 'test@example.com', password: 'Password123!' });

    expect(mockHasher.hash).toHaveBeenCalledWith('Password123!');
    expect(mockRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ passwordHash: 'hashed' })
    );
  });
});

// ===== INTEGRATION TESTS (Some, test boundaries) =====
// tests/integration/UserRepository.test.ts
describe('UserRepository', () => {
  beforeEach(async () => {
    await db.migrate.latest();
    await db('users').truncate();
  });

  it('persists and retrieves users', async () => {
    const repo = new PostgresUserRepository(db);
    const user = User.create('test@example.com', 'hashedpw');

    await repo.save(user);
    const found = await repo.findByEmail('test@example.com');

    expect(found?.email).toBe('test@example.com');
  });

  it('returns null for non-existent user', async () => {
    const repo = new PostgresUserRepository(db);
    const found = await repo.findByEmail('nonexistent@example.com');
    expect(found).toBeNull();
  });
});

// ===== E2E TESTS (Few, critical paths only) =====
// tests/e2e/critical-flows.spec.ts
test('complete purchase flow', async ({ page }) => {
  // Only test critical user journeys
  await page.goto('/');
  await page.click('[data-testid=login-link]');
  // ... login
  await page.click('[data-testid=product-1]');
  await page.click('[data-testid=add-to-cart]');
  await page.click('[data-testid=checkout]');
  // ... complete purchase
  await expect(page.locator('[data-testid=confirmation]')).toBeVisible();
});`,
                },
            ],
        },
        {
            id: 'test-isolation',
            title: 'Test Isolation',
            shortTitle: 'Isolation',
            description:
                'Each test should be independent and not affect other tests. Isolated tests are reliable, can run in parallel, and fail for clear reasons.',
            keyPoints: [
                'Tests should not depend on execution order',
                'Clean up state before/after each test',
                'Avoid shared mutable state',
                'Each test sets up its own preconditions',
            ],
            examples: [
                {
                    title: 'Tests with shared state',
                    language: 'typescript',
                    isGood: false,
                    description: 'Tests depend on each other and fail randomly',
                    code: `// Shared state between tests - causes flaky failures
let testUser: User;
let testOrder: Order;

describe('OrderService', () => {
  // This test creates state others depend on
  it('creates a user', async () => {
    testUser = await userService.create({
      email: 'test@example.com',
      name: 'Test User',
    });
    expect(testUser.id).toBeDefined();
  });

  // Depends on previous test
  it('creates an order for user', async () => {
    testOrder = await orderService.create({
      userId: testUser.id,  // Fails if first test didn't run
      items: [{ productId: 'p1', quantity: 1 }],
    });
    expect(testOrder.id).toBeDefined();
  });

  // Depends on both previous tests
  it('cancels the order', async () => {
    await orderService.cancel(testOrder.id);
    const updated = await orderService.findById(testOrder.id);
    expect(updated.status).toBe('cancelled');
  });

  // Modifies shared state
  it('deletes the user', async () => {
    await userService.delete(testUser.id);
    // Now testUser is invalid for any test that runs after
  });
});

// Problems:
// - Run tests in random order = failures
// - Can't run tests in parallel
// - One failure cascades to others
// - Hard to run single test in isolation`,
                },
                {
                    title: 'Isolated tests with proper setup',
                    language: 'typescript',
                    isGood: true,
                    description: 'Each test is independent with its own setup and teardown',
                    code: `describe('OrderService', () => {
  let orderService: OrderService;
  let userRepo: UserRepository;
  let orderRepo: OrderRepository;

  beforeEach(async () => {
    // Fresh database state for each test
    await db.migrate.latest();
    await db('orders').truncate();
    await db('users').truncate();
    
    // Fresh instances
    userRepo = new UserRepository(db);
    orderRepo = new OrderRepository(db);
    orderService = new OrderService(userRepo, orderRepo);
  });

  afterEach(async () => {
    // Clean up any resources
    await db.destroy();
  });

  it('creates an order for existing user', async () => {
    // Arrange - each test sets up its own data
    const user = await userRepo.save(
      User.create({ email: 'test@example.com', name: 'Test' })
    );

    // Act
    const order = await orderService.create({
      userId: user.id,
      items: [{ productId: 'p1', quantity: 1 }],
    });

    // Assert
    expect(order.status).toBe('pending');
    expect(order.userId).toBe(user.id);
  });

  it('throws when user does not exist', async () => {
    // No dependency on other tests
    await expect(
      orderService.create({
        userId: 'non-existent-id',
        items: [{ productId: 'p1', quantity: 1 }],
      })
    ).rejects.toThrow(UserNotFoundError);
  });

  it('cancels an order', async () => {
    // Complete setup within this test
    const user = await userRepo.save(
      User.create({ email: 'cancel-test@example.com', name: 'Test' })
    );
    const order = await orderRepo.save(
      Order.create({ userId: user.id, items: [] })
    );

    // Act
    await orderService.cancel(order.id);

    // Assert
    const updated = await orderRepo.findById(order.id);
    expect(updated?.status).toBe('cancelled');
  });
});

// Use factories for reusable test data setup
const createTestUser = (overrides = {}) =>
  User.create({
    email: \`test-\${Date.now()}@example.com\`,
    name: 'Test User',
    ...overrides,
  });

const createTestOrder = (userId: string, overrides = {}) =>
  Order.create({
    userId,
    items: [{ productId: 'p1', quantity: 1, price: 10 }],
    ...overrides,
  });`,
                },
            ],
        },
        {
            id: 'test-readability',
            title: 'Test Readability',
            shortTitle: 'Readability',
            description:
                'Tests serve as documentation. Write tests that clearly express intent using descriptive names, the AAA pattern, and clear assertions.',
            keyPoints: [
                'Test names describe the scenario and expected outcome',
                'Use Arrange-Act-Assert pattern',
                'One logical assertion per test',
                'Tests should be readable without comments',
            ],
            examples: [
                {
                    title: 'Unclear test names and structure',
                    language: 'typescript',
                    isGood: false,
                    description: 'Tests that are hard to understand and maintain',
                    code: `describe('ShoppingCart', () => {
  it('test1', () => {
    const c = new ShoppingCart();
    c.add({ id: '1', p: 10, q: 2 });
    c.add({ id: '2', p: 5, q: 1 });
    expect(c.total()).toBe(25);
    expect(c.items.length).toBe(2);
    c.remove('1');
    expect(c.total()).toBe(5);
    expect(c.items.length).toBe(1);
  });

  it('works', () => {
    const cart = new ShoppingCart();
    cart.add({ id: '1', price: 10, quantity: 1 });
    cart.applyDiscount('SAVE10');
    expect(cart.total()).toBe(9);
  });

  it('should work correctly', async () => {
    // What does "work correctly" mean?
    const cart = new ShoppingCart();
    const user = await createUser();
    cart.setUser(user);
    cart.add(item1);
    cart.add(item2);
    // Testing multiple unrelated things
    expect(cart.isEmpty()).toBe(false);
    expect(cart.user.id).toBe(user.id);
    expect(cart.canCheckout()).toBe(true);
  });
});`,
                },
                {
                    title: 'Clear, well-structured tests',
                    language: 'typescript',
                    isGood: true,
                    description: 'Self-documenting tests with clear intent',
                    code: `describe('ShoppingCart', () => {
  describe('adding items', () => {
    it('calculates total from item prices and quantities', () => {
      // Arrange
      const cart = new ShoppingCart();
      const expensiveItem = createItem({ price: 100, quantity: 2 });
      const cheapItem = createItem({ price: 25, quantity: 1 });

      // Act
      cart.add(expensiveItem);
      cart.add(cheapItem);

      // Assert
      expect(cart.total()).toBe(225); // (100 * 2) + (25 * 1)
    });

    it('increases quantity when adding existing item', () => {
      // Arrange
      const cart = new ShoppingCart();
      const item = createItem({ id: 'item-1', quantity: 1 });

      // Act
      cart.add(item);
      cart.add({ ...item, quantity: 2 });

      // Assert
      expect(cart.getItem('item-1')?.quantity).toBe(3);
    });

    it('throws when adding item with zero quantity', () => {
      const cart = new ShoppingCart();
      const invalidItem = createItem({ quantity: 0 });

      expect(() => cart.add(invalidItem)).toThrow(InvalidQuantityError);
    });
  });

  describe('applying discounts', () => {
    it('applies percentage discount to total', () => {
      // Arrange
      const cart = new ShoppingCart();
      cart.add(createItem({ price: 100, quantity: 1 }));
      const discount = new PercentageDiscount(10); // 10% off

      // Act
      cart.applyDiscount(discount);

      // Assert
      expect(cart.total()).toBe(90);
      expect(cart.discountAmount()).toBe(10);
    });

    it('does not allow discount below minimum order value', () => {
      // Arrange
      const cart = new ShoppingCart();
      cart.add(createItem({ price: 20, quantity: 1 }));
      const discount = new PercentageDiscount(10, { minimumOrder: 50 });

      // Act & Assert
      expect(() => cart.applyDiscount(discount)).toThrow(MinimumOrderNotMetError);
    });

    it('applies only the best discount when multiple provided', () => {
      // Arrange
      const cart = new ShoppingCart();
      cart.add(createItem({ price: 100, quantity: 1 }));

      // Act
      cart.applyDiscount(new PercentageDiscount(10));  // $10 off
      cart.applyDiscount(new FixedDiscount(15));       // $15 off

      // Assert - uses better discount
      expect(cart.discountAmount()).toBe(15);
      expect(cart.total()).toBe(85);
    });
  });

  describe('checkout eligibility', () => {
    it('prevents checkout with empty cart', () => {
      const cart = new ShoppingCart();
      
      expect(cart.canCheckout()).toBe(false);
      expect(cart.checkoutBlockers()).toContain('EMPTY_CART');
    });

    it('prevents checkout without shipping address', () => {
      const cart = new ShoppingCart();
      cart.add(createItem());
      // No shipping address set

      expect(cart.canCheckout()).toBe(false);
      expect(cart.checkoutBlockers()).toContain('NO_SHIPPING_ADDRESS');
    });
  });
});

// Test helper factory
function createItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: \`item-\${Date.now()}\`,
    name: 'Test Product',
    price: 10,
    quantity: 1,
    ...overrides,
  };
}`,
                },
            ],
        },
        {
            id: 'mocking-strategy',
            title: 'Strategic Mocking',
            shortTitle: 'Mocking',
            description:
                'Mock external dependencies, not internal implementation. Over-mocking leads to tests that pass but production fails.',
            keyPoints: [
                'Mock at architectural boundaries (HTTP, DB, filesystem)',
                'Prefer fakes over mocks for complex dependencies',
                'Don\'t mock what you don\'t own - wrap it first',
                'Verify interactions, not implementation details',
            ],
            examples: [
                {
                    title: 'Over-mocking implementation details',
                    language: 'typescript',
                    isGood: false,
                    description: 'Tests coupled to internal implementation, break on refactoring',
                    code: `describe('UserService', () => {
  it('registers user', async () => {
    // Mocking every internal detail
    const mockValidator = {
      validateEmail: jest.fn().mockReturnValue(true),
      validatePassword: jest.fn().mockReturnValue({ valid: true }),
    };
    const mockHasher = {
      hash: jest.fn().mockResolvedValue('hashed-pw'),
      genSalt: jest.fn().mockResolvedValue('salt'),  // Internal detail
    };
    const mockRepo = {
      findByEmail: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockResolvedValue({ id: '123' }),
      beginTransaction: jest.fn(),  // Internal detail
      commit: jest.fn(),
    };
    const mockEmailer = {
      send: jest.fn(),
      buildTemplate: jest.fn().mockReturnValue('<html>'),  // Internal
    };

    const service = new UserService(
      mockValidator,
      mockHasher,
      mockRepo,
      mockEmailer
    );

    await service.register({ email: 'test@example.com', password: 'Pass123!' });

    // Testing implementation, not behavior
    expect(mockValidator.validateEmail).toHaveBeenCalledWith('test@example.com');
    expect(mockHasher.genSalt).toHaveBeenCalled();  // Who cares?
    expect(mockRepo.beginTransaction).toHaveBeenCalled();  // Who cares?
    expect(mockEmailer.buildTemplate).toHaveBeenCalledWith('welcome', expect.any(Object));

    // If we refactor how hashing works internally, test breaks
    // If we change transaction handling, test breaks
    // Test provides false confidence
  });
});`,
                },
                {
                    title: 'Mock at boundaries, test behavior',
                    language: 'typescript',
                    isGood: true,
                    description: 'Mock only external systems, test observable behavior',
                    code: `describe('UserService', () => {
  // Use real implementations for internal logic
  const validator = new UserValidator();  // Real validator
  const hasher = new BcryptHasher();      // Real hasher
  
  // Mock only external boundaries
  let mockUserRepo: jest.Mocked<UserRepository>;
  let mockEmailService: jest.Mocked<EmailService>;
  let service: UserService;

  beforeEach(() => {
    mockUserRepo = {
      findByEmail: jest.fn(),
      save: jest.fn(),
      findById: jest.fn(),
    };
    mockEmailService = {
      sendWelcomeEmail: jest.fn(),
    };
    
    service = new UserService(
      validator,
      hasher,
      mockUserRepo,
      mockEmailService
    );
  });

  it('saves user with hashed password', async () => {
    // Arrange
    mockUserRepo.findByEmail.mockResolvedValue(null);
    mockUserRepo.save.mockImplementation(async (user) => ({ ...user, id: '123' }));

    // Act
    const result = await service.register({
      email: 'test@example.com',
      password: 'SecurePass123!',
    });

    // Assert - test observable behavior, not internals
    expect(result.id).toBe('123');
    
    // Verify password was hashed (not the specific algorithm)
    const savedUser = mockUserRepo.save.mock.calls[0][0];
    expect(savedUser.passwordHash).not.toBe('SecurePass123!');
    expect(savedUser.passwordHash).toMatch(/^\$2[aby]\$/);  // bcrypt format
  });

  it('sends welcome email after successful registration', async () => {
    mockUserRepo.findByEmail.mockResolvedValue(null);
    mockUserRepo.save.mockResolvedValue({ id: '123', email: 'test@example.com' });

    await service.register({
      email: 'test@example.com',
      password: 'SecurePass123!',
    });

    expect(mockEmailService.sendWelcomeEmail).toHaveBeenCalledWith('test@example.com');
  });

  it('rejects registration when email already exists', async () => {
    mockUserRepo.findByEmail.mockResolvedValue({ id: 'existing', email: 'test@example.com' });

    await expect(
      service.register({ email: 'test@example.com', password: 'SecurePass123!' })
    ).rejects.toThrow(EmailAlreadyExistsError);

    // User was never saved
    expect(mockUserRepo.save).not.toHaveBeenCalled();
    // No welcome email sent
    expect(mockEmailService.sendWelcomeEmail).not.toHaveBeenCalled();
  });
});

// For complex external services, use fakes instead of mocks
class InMemoryUserRepository implements UserRepository {
  private users = new Map<string, User>();

  async findByEmail(email: string): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.email === email) return user;
    }
    return null;
  }

  async save(user: User): Promise<User> {
    const id = user.id || crypto.randomUUID();
    const saved = { ...user, id };
    this.users.set(id, saved);
    return saved;
  }

  // Useful for test assertions
  getAll(): User[] {
    return Array.from(this.users.values());
  }
}`,
                },
            ],
        },
        {
            id: 'testing-async',
            title: 'Testing Async Code',
            shortTitle: 'Async Testing',
            description:
                'Properly test asynchronous operations, timers, and event-driven code without flaky timeouts or race conditions.',
            keyPoints: [
                'Always await async operations',
                'Use fake timers instead of real delays',
                'Test loading and error states',
                'Handle promise rejections explicitly',
            ],
            examples: [
                {
                    title: 'Flaky async tests',
                    language: 'typescript',
                    isGood: false,
                    description: 'Race conditions and arbitrary delays cause intermittent failures',
                    code: `describe('DataFetcher', () => {
  it('retries on failure', (done) => {
    const fetcher = new DataFetcher();
    let attempts = 0;
    
    // Mock that fails twice then succeeds
    jest.spyOn(global, 'fetch').mockImplementation(() => {
      attempts++;
      if (attempts < 3) {
        return Promise.reject(new Error('Network error'));
      }
      return Promise.resolve({ ok: true, json: () => ({ data: 'success' }) });
    });

    fetcher.fetchWithRetry('/api/data');

    // Arbitrary delay - might not be enough, might be too much
    setTimeout(() => {
      expect(attempts).toBe(3);
      done();
    }, 5000);
  });

  it('debounces search', () => {
    const onSearch = jest.fn();
    const search = new DebouncedSearch(onSearch, 300);

    search.query('h');
    search.query('he');
    search.query('hel');
    search.query('hell');
    search.query('hello');

    // Real time delay in tests - slow and flaky
    setTimeout(() => {
      expect(onSearch).toHaveBeenCalledTimes(1);
      expect(onSearch).toHaveBeenCalledWith('hello');
    }, 400);
    
    // No assertion actually runs - test passes vacuously!
  });
});`,
                },
                {
                    title: 'Reliable async testing',
                    language: 'typescript',
                    isGood: true,
                    description: 'Proper async/await, fake timers, and explicit assertions',
                    code: `describe('DataFetcher', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('retries on failure with exponential backoff', async () => {
    const fetcher = new DataFetcher({ maxRetries: 3, initialDelay: 1000 });
    let attempts = 0;

    jest.spyOn(global, 'fetch').mockImplementation(async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error('Network error');
      }
      return new Response(JSON.stringify({ data: 'success' }));
    });

    // Start the fetch (don't await yet)
    const fetchPromise = fetcher.fetchWithRetry('/api/data');

    // First attempt fails immediately
    await jest.advanceTimersByTimeAsync(0);
    expect(attempts).toBe(1);

    // Second attempt after 1000ms delay
    await jest.advanceTimersByTimeAsync(1000);
    expect(attempts).toBe(2);

    // Third attempt after 2000ms delay (exponential backoff)
    await jest.advanceTimersByTimeAsync(2000);
    expect(attempts).toBe(3);

    // Now await the result
    const result = await fetchPromise;
    expect(result.data).toBe('success');
  });

  it('throws after max retries exceeded', async () => {
    const fetcher = new DataFetcher({ maxRetries: 2 });
    
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Network error'));

    const fetchPromise = fetcher.fetchWithRetry('/api/data');

    // Advance through all retry delays
    await jest.runAllTimersAsync();

    await expect(fetchPromise).rejects.toThrow('Network error');
  });
});

describe('DebouncedSearch', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('only calls handler once after typing stops', async () => {
    const onSearch = jest.fn();
    const search = new DebouncedSearch(onSearch, 300);

    // Simulate rapid typing
    search.query('h');
    jest.advanceTimersByTime(100);
    search.query('he');
    jest.advanceTimersByTime(100);
    search.query('hel');
    jest.advanceTimersByTime(100);
    search.query('hello');

    // Not called yet - still within debounce window
    expect(onSearch).not.toHaveBeenCalled();

    // Advance past debounce delay
    jest.advanceTimersByTime(300);

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('hello');
  });

  it('cancels pending search on new query', async () => {
    const onSearch = jest.fn();
    const search = new DebouncedSearch(onSearch, 300);

    search.query('first');
    jest.advanceTimersByTime(200); // Almost there...
    search.query('second');        // New query, resets timer
    jest.advanceTimersByTime(200); // Still waiting...

    expect(onSearch).not.toHaveBeenCalled();

    jest.advanceTimersByTime(100); // Now 300ms since 'second'

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('second');
  });
});

// Testing React component async states
describe('UserProfile', () => {
  it('shows loading state while fetching', async () => {
    const mockFetch = jest.fn().mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 1000))
    );

    render(<UserProfile userId="123" fetchUser={mockFetch} />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
  });

  it('shows error state on fetch failure', async () => {
    const mockFetch = jest.fn().mockRejectedValue(new Error('Not found'));

    render(<UserProfile userId="123" fetchUser={mockFetch} />);

    await waitFor(() => {
      expect(screen.getByText(/error loading user/i)).toBeInTheDocument();
    });
  });

  it('renders user data on success', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      id: '123',
      name: 'John Doe',
      email: 'john@example.com',
    });

    render(<UserProfile userId="123" fetchUser={mockFetch} />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
    });
  });
});`,
                },
            ],
        },
    ],
};
