import type { Topic } from '@/types';

export const patternsTopic: Topic = {
    id: 'patterns',
    title: 'Design Patterns',
    shortTitle: 'Patterns',
    description:
        'Reusable solutions to common software design problems that have been proven effective across many projects.',
    icon: 'Puzzle',
    color: 'purple',
    principles: [
        {
            id: 'factory',
            title: 'Factory Pattern',
            shortTitle: 'Factory',
            description:
                'Encapsulates object creation logic, allowing you to create objects without specifying their exact class. Useful when the creation process is complex or when you need to decide at runtime which class to instantiate.',
            keyPoints: [
                'Encapsulates object creation complexity',
                'Enables loose coupling between creator and products',
                'Supports the Open/Closed Principle',
                'Makes adding new types easier without modifying existing code',
            ],
            examples: [
                {
                    title: 'Direct instantiation with conditionals',
                    language: 'typescript',
                    isGood: false,
                    description: 'Hard-coded switch statements spread throughout the codebase',
                    code: `// Scattered throughout codebase - hard to maintain
function createNotification(type: string, message: string) {
  if (type === 'email') {
    const email = new EmailNotification();
    email.setRecipient(config.adminEmail);
    email.setSubject('Alert');
    email.setBody(message);
    return email;
  } else if (type === 'sms') {
    const sms = new SMSNotification();
    sms.setPhoneNumber(config.adminPhone);
    sms.setText(message);
    return sms;
  } else if (type === 'push') {
    const push = new PushNotification();
    push.setToken(config.pushToken);
    push.setPayload({ message });
    return push;
  }
  throw new Error('Unknown notification type');
}

// Adding a new type requires modifying this function
// and hunting down all similar switches in the codebase`,
                },
                {
                    title: 'Factory pattern with registry',
                    language: 'typescript',
                    isGood: true,
                    description: 'Centralized creation logic with easy extensibility',
                    code: `interface Notification {
  send(message: string): Promise<void>;
}

interface NotificationFactory {
  create(config: NotificationConfig): Notification;
}

// Registry pattern for factories
class NotificationFactoryRegistry {
  private factories = new Map<string, NotificationFactory>();

  register(type: string, factory: NotificationFactory): void {
    this.factories.set(type, factory);
  }

  create(type: string, config: NotificationConfig): Notification {
    const factory = this.factories.get(type);
    if (!factory) {
      throw new Error(\`Unknown notification type: \${type}\`);
    }
    return factory.create(config);
  }
}

// Individual factories - easy to add new ones
class EmailNotificationFactory implements NotificationFactory {
  create(config: NotificationConfig): Notification {
    return new EmailNotification(config.email!, config.smtpSettings);
  }
}

class SlackNotificationFactory implements NotificationFactory {
  create(config: NotificationConfig): Notification {
    return new SlackNotification(config.webhookUrl!, config.channel);
  }
}

// Usage - adding new types requires no changes to existing code
const registry = new NotificationFactoryRegistry();
registry.register('email', new EmailNotificationFactory());
registry.register('slack', new SlackNotificationFactory());

const notification = registry.create('slack', config);
await notification.send('Server is down!');`,
                },
            ],
        },
        {
            id: 'strategy',
            title: 'Strategy Pattern',
            shortTitle: 'Strategy',
            description:
                'Defines a family of algorithms, encapsulates each one, and makes them interchangeable. Strategy lets the algorithm vary independently from clients that use it.',
            keyPoints: [
                'Enables runtime algorithm selection',
                'Eliminates complex conditionals',
                'Each strategy is independently testable',
                'Easy to add new strategies without modifying context',
            ],
            examples: [
                {
                    title: 'Conditionals for different behaviors',
                    language: 'typescript',
                    isGood: false,
                    description: 'Growing switch statements that violate Open/Closed Principle',
                    code: `class PaymentProcessor {
  processPayment(amount: number, method: string, details: any) {
    if (method === 'credit_card') {
      // Credit card processing logic
      const card = details as CreditCard;
      this.validateCard(card);
      this.chargeCard(card, amount);
      this.sendReceipt(card.email);
    } else if (method === 'paypal') {
      // PayPal processing logic
      const paypal = details as PayPalDetails;
      this.redirectToPayPal(paypal.email, amount);
      this.waitForCallback();
    } else if (method === 'crypto') {
      // Crypto processing logic
      const crypto = details as CryptoDetails;
      this.generateWalletAddress();
      this.waitForConfirmation(crypto.txHash);
    }
    // This grows endlessly...
  }
  
  // Dozens of method-specific helper functions...
}`,
                },
                {
                    title: 'Strategy pattern implementation',
                    language: 'typescript',
                    isGood: true,
                    description: 'Clean separation with interchangeable payment strategies',
                    code: `interface PaymentStrategy {
  validate(amount: number): ValidationResult;
  process(amount: number): Promise<PaymentResult>;
  getReceiptData(): ReceiptData;
}

class CreditCardStrategy implements PaymentStrategy {
  constructor(private card: CreditCard) {}

  validate(amount: number): ValidationResult {
    if (this.card.isExpired()) {
      return { valid: false, error: 'Card expired' };
    }
    if (amount > this.card.limit) {
      return { valid: false, error: 'Exceeds credit limit' };
    }
    return { valid: true };
  }

  async process(amount: number): Promise<PaymentResult> {
    const charge = await stripeClient.charges.create({
      amount: amount * 100,
      currency: 'usd',
      source: this.card.token,
    });
    return { success: true, transactionId: charge.id };
  }

  getReceiptData(): ReceiptData {
    return { last4: this.card.last4, type: 'credit_card' };
  }
}

class PaymentProcessor {
  async processPayment(
    strategy: PaymentStrategy,
    amount: number
  ): Promise<PaymentResult> {
    const validation = strategy.validate(amount);
    if (!validation.valid) {
      throw new PaymentValidationError(validation.error!);
    }
    
    const result = await strategy.process(amount);
    await this.sendReceipt(strategy.getReceiptData());
    return result;
  }
}

// Usage - context doesn't know which strategy it's using
const strategy = paymentStrategyFactory.create(method, details);
await processor.processPayment(strategy, amount);`,
                },
            ],
        },
        {
            id: 'observer',
            title: 'Observer Pattern',
            shortTitle: 'Observer',
            description:
                'Defines a one-to-many dependency between objects so that when one object changes state, all its dependents are notified and updated automatically.',
            keyPoints: [
                'Loose coupling between subject and observers',
                'Supports broadcast communication',
                'Foundation of reactive programming',
                'Observers can be added/removed at runtime',
            ],
            examples: [
                {
                    title: 'Tight coupling with direct calls',
                    language: 'typescript',
                    isGood: false,
                    description: 'ShoppingCart directly calls every dependent system',
                    code: `class ShoppingCart {
  private analytics: AnalyticsService;
  private inventory: InventoryService;
  private recommendations: RecommendationEngine;
  private notifications: NotificationService;
  private pricing: DynamicPricingService;

  constructor(/* inject all dependencies */) {
    // Cart now depends on 5+ services
  }

  addItem(item: CartItem): void {
    this.items.push(item);
    
    // Cart has to know about all these systems
    this.analytics.trackAddToCart(item);
    this.inventory.reserveItem(item.id);
    this.recommendations.updateProfile(item.category);
    this.notifications.checkLowStockAlert(item.id);
    this.pricing.recalculateDiscounts(this.items);
    
    // Adding new behavior requires modifying Cart
  }
}`,
                },
                {
                    title: 'Event-driven observer pattern',
                    language: 'typescript',
                    isGood: true,
                    description: 'Cart emits events, observers handle their own logic',
                    code: `// Type-safe event system
type CartEvents = {
  itemAdded: { item: CartItem; cart: ShoppingCart };
  itemRemoved: { item: CartItem; cart: ShoppingCart };
  cartCleared: { cart: ShoppingCart };
  checkoutStarted: { cart: ShoppingCart };
};

class EventEmitter<T extends Record<string, any>> {
  private listeners = new Map<keyof T, Set<Function>>();

  on<K extends keyof T>(event: K, handler: (data: T[K]) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    
    // Return unsubscribe function
    return () => this.listeners.get(event)?.delete(handler);
  }

  emit<K extends keyof T>(event: K, data: T[K]): void {
    this.listeners.get(event)?.forEach(handler => handler(data));
  }
}

class ShoppingCart extends EventEmitter<CartEvents> {
  addItem(item: CartItem): void {
    this.items.push(item);
    this.emit('itemAdded', { item, cart: this });
  }
}

// Observers handle their own concerns
class AnalyticsObserver {
  constructor(cart: ShoppingCart) {
    cart.on('itemAdded', ({ item }) => {
      analytics.track('add_to_cart', { itemId: item.id });
    });
  }
}

class InventoryObserver {
  constructor(cart: ShoppingCart) {
    cart.on('itemAdded', ({ item }) => inventory.reserve(item.id));
    cart.on('itemRemoved', ({ item }) => inventory.release(item.id));
  }
}

// Easy to add new observers without touching Cart
class ABTestObserver {
  constructor(cart: ShoppingCart) {
    cart.on('itemAdded', ({ item }) => abTest.recordConversion(item));
  }
}`,
                },
            ],
        },
        {
            id: 'decorator',
            title: 'Decorator Pattern',
            shortTitle: 'Decorator',
            description:
                'Attaches additional responsibilities to an object dynamically. Decorators provide a flexible alternative to subclassing for extending functionality.',
            keyPoints: [
                'Add behavior without modifying original class',
                'Responsibilities can be combined flexibly',
                'Avoids class explosion from inheritance',
                'Follows Single Responsibility Principle',
            ],
            examples: [
                {
                    title: 'Inheritance-based feature additions',
                    language: 'typescript',
                    isGood: false,
                    description: 'Class explosion from trying to combine features via inheritance',
                    code: `// Base class
class DataFetcher {
  async fetch(url: string): Promise<Response> {
    return fetch(url);
  }
}

// Adding features through inheritance leads to explosion
class CachedDataFetcher extends DataFetcher { /* ... */ }
class LoggingDataFetcher extends DataFetcher { /* ... */ }
class RetryingDataFetcher extends DataFetcher { /* ... */ }
class AuthenticatedDataFetcher extends DataFetcher { /* ... */ }

// What if we want caching + logging + retry?
class CachedLoggingRetryingDataFetcher extends DataFetcher { /* ... */ }

// Combinations explode exponentially:
// - CachedLoggingDataFetcher
// - CachedRetryingDataFetcher
// - LoggingRetryingDataFetcher
// - AuthenticatedCachedLoggingRetryingDataFetcher
// ... and so on`,
                },
                {
                    title: 'Composable decorators',
                    language: 'typescript',
                    isGood: true,
                    description: 'Stack behaviors dynamically through composition',
                    code: `interface HttpClient {
  fetch(url: string, options?: RequestInit): Promise<Response>;
}

class BaseHttpClient implements HttpClient {
  async fetch(url: string, options?: RequestInit): Promise<Response> {
    return fetch(url, options);
  }
}

// Each decorator adds one responsibility
class LoggingDecorator implements HttpClient {
  constructor(private client: HttpClient, private logger: Logger) {}

  async fetch(url: string, options?: RequestInit): Promise<Response> {
    this.logger.info(\`Fetching: \${url}\`);
    const start = performance.now();
    const response = await this.client.fetch(url, options);
    this.logger.info(\`Completed in \${performance.now() - start}ms\`);
    return response;
  }
}

class RetryDecorator implements HttpClient {
  constructor(private client: HttpClient, private maxRetries = 3) {}

  async fetch(url: string, options?: RequestInit): Promise<Response> {
    let lastError: Error | undefined;
    for (let i = 0; i < this.maxRetries; i++) {
      try {
        return await this.client.fetch(url, options);
      } catch (error) {
        lastError = error as Error;
        await this.delay(Math.pow(2, i) * 1000);
      }
    }
    throw lastError;
  }

  private delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

class CacheDecorator implements HttpClient {
  private cache = new Map<string, { response: Response; expiry: number }>();

  constructor(private client: HttpClient, private ttlMs = 60000) {}

  async fetch(url: string, options?: RequestInit): Promise<Response> {
    if (options?.method && options.method !== 'GET') {
      return this.client.fetch(url, options);
    }

    const cached = this.cache.get(url);
    if (cached && cached.expiry > Date.now()) {
      return cached.response.clone();
    }

    const response = await this.client.fetch(url, options);
    this.cache.set(url, { response: response.clone(), expiry: Date.now() + this.ttlMs });
    return response;
  }
}

// Compose decorators in any combination needed
const client = new CacheDecorator(
  new RetryDecorator(
    new LoggingDecorator(
      new BaseHttpClient(),
      logger
    ),
    3
  ),
  60000
);

// Or build dynamically based on config
function createHttpClient(config: ClientConfig): HttpClient {
  let client: HttpClient = new BaseHttpClient();
  if (config.logging) client = new LoggingDecorator(client, logger);
  if (config.retry) client = new RetryDecorator(client, config.maxRetries);
  if (config.cache) client = new CacheDecorator(client, config.cacheTtl);
  return client;
}`,
                },
            ],
        },
        {
            id: 'repository',
            title: 'Repository Pattern',
            shortTitle: 'Repository',
            description:
                'Mediates between the domain and data mapping layers using a collection-like interface for accessing domain objects. Abstracts data persistence details.',
            keyPoints: [
                'Decouples business logic from data access',
                'Makes testing with mocks/stubs easy',
                'Centralizes data access logic',
                'Enables swapping data sources without affecting business code',
            ],
            examples: [
                {
                    title: 'Data access mixed with business logic',
                    language: 'typescript',
                    isGood: false,
                    description: 'SQL queries scattered throughout business logic',
                    code: `class OrderService {
  async createOrder(userId: string, items: OrderItem[]): Promise<Order> {
    // Business logic mixed with raw SQL
    const userResult = await db.query(
      'SELECT * FROM users WHERE id = $1 AND status = $2',
      [userId, 'active']
    );
    
    if (userResult.rows.length === 0) {
      throw new Error('User not found or inactive');
    }

    const user = userResult.rows[0];

    // More SQL mixed in
    const inventoryResult = await db.query(
      'SELECT * FROM inventory WHERE product_id = ANY($1)',
      [items.map(i => i.productId)]
    );
    
    // Check inventory...
    
    const orderResult = await db.query(
      \`INSERT INTO orders (user_id, total, status, created_at)
       VALUES ($1, $2, $3, NOW()) RETURNING *\`,
      [userId, total, 'pending']
    );

    // What if we want to switch from PostgreSQL to MongoDB?
    // Every service file needs to change
  }
}`,
                },
                {
                    title: 'Repository pattern implementation',
                    language: 'typescript',
                    isGood: true,
                    description: 'Clean separation between domain logic and data access',
                    code: `// Domain-focused repository interface
interface UserRepository {
  findById(id: string): Promise<User | null>;
  findActiveById(id: string): Promise<User | null>;
  save(user: User): Promise<User>;
  delete(id: string): Promise<void>;
}

interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  findByUserId(userId: string): Promise<Order[]>;
  save(order: Order): Promise<Order>;
  findPendingOlderThan(date: Date): Promise<Order[]>;
}

// PostgreSQL implementation
class PostgresUserRepository implements UserRepository {
  constructor(private pool: Pool) {}

  async findActiveById(id: string): Promise<User | null> {
    const result = await this.pool.query(
      'SELECT * FROM users WHERE id = $1 AND status = $2',
      [id, 'active']
    );
    return result.rows[0] ? this.mapToUser(result.rows[0]) : null;
  }

  private mapToUser(row: any): User {
    return new User(row.id, row.email, row.name, row.status);
  }
  
  // ... other methods
}

// Service is now database-agnostic
class OrderService {
  constructor(
    private userRepo: UserRepository,
    private orderRepo: OrderRepository,
    private inventoryRepo: InventoryRepository
  ) {}

  async createOrder(userId: string, items: OrderItem[]): Promise<Order> {
    const user = await this.userRepo.findActiveById(userId);
    if (!user) {
      throw new UserNotFoundError(userId);
    }

    const inventory = await this.inventoryRepo.checkAvailability(
      items.map(i => i.productId)
    );
    
    // Pure business logic - no SQL knowledge
    const order = Order.create(user, items);
    order.validate(inventory);
    
    return this.orderRepo.save(order);
  }
}

// Easy to swap implementations for testing
const mockUserRepo: UserRepository = {
  findById: jest.fn(),
  findActiveById: jest.fn().mockResolvedValue(testUser),
  save: jest.fn(),
  delete: jest.fn(),
};`,
                },
            ],
        },
    ],
};
