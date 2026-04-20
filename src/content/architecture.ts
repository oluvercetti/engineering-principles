import type { Topic } from '@/types';

export const architectureTopic: Topic = {
    id: 'architecture',
    title: 'Clean Architecture',
    shortTitle: 'Architecture',
    description:
        'Architectural patterns that create systems with clear boundaries, making them independent of frameworks, testable, and maintainable.',
    icon: 'Layers',
    color: 'indigo',
    principles: [
        {
            id: 'layers',
            title: 'Layered Architecture',
            shortTitle: 'Layers',
            description:
                'Organize code into horizontal layers with clear dependencies flowing inward. Inner layers contain business logic and are independent of outer layers.',
            keyPoints: [
                'Dependencies point inward toward domain',
                'Domain layer has no external dependencies',
                'Infrastructure depends on domain, not vice versa',
                'Each layer has a clear responsibility',
            ],
            examples: [
                {
                    title: 'No clear boundaries',
                    language: 'typescript',
                    isGood: false,
                    description: 'Everything mixed together in one service',
                    code: `// controllers/userController.ts
import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { sendEmail } from '../utils/email';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function registerUser(req: Request, res: Response) {
  const { email, password, name } = req.body;
  
  // Validation mixed with controller
  if (!email.includes('@')) {
    return res.status(400).json({ error: 'Invalid email' });
  }

  // Business logic mixed with infrastructure
  const hashedPassword = await bcrypt.hash(password, 10);
  
  // Raw SQL in controller
  const result = await pool.query(
    'INSERT INTO users (email, password, name) VALUES ($1, $2, $3) RETURNING *',
    [email, hashedPassword, name]
  );

  // More business logic
  const token = jwt.sign({ userId: result.rows[0].id }, process.env.JWT_SECRET!);
  
  // External service call
  await sendEmail(email, 'Welcome!', 'Thanks for registering');

  res.json({ user: result.rows[0], token });
}`,
                },
                {
                    title: 'Clean layered architecture',
                    language: 'typescript',
                    isGood: true,
                    description: 'Clear separation: Domain → Application → Infrastructure → Presentation',
                    code: `// domain/entities/User.ts - Pure domain logic, no dependencies
export class User {
  private constructor(
    public readonly id: string,
    public readonly email: Email,
    public readonly name: string,
    private passwordHash: string
  ) {}

  static create(email: Email, name: string, passwordHash: string): User {
    return new User(crypto.randomUUID(), email, name, passwordHash);
  }

  verifyPassword(hash: string): boolean {
    return this.passwordHash === hash;
  }
}

// domain/valueObjects/Email.ts
export class Email {
  private constructor(private readonly value: string) {}

  static create(email: string): Email {
    if (!email.includes('@')) throw new InvalidEmailError(email);
    return new Email(email.toLowerCase());
  }

  toString(): string { return this.value; }
}

// application/useCases/RegisterUser.ts - Orchestrates domain logic
export class RegisterUserUseCase {
  constructor(
    private userRepo: UserRepository,        // Interface
    private hasher: PasswordHasher,          // Interface
    private notifier: UserNotifier           // Interface
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    const email = Email.create(input.email);
    
    const existing = await this.userRepo.findByEmail(email);
    if (existing) throw new EmailAlreadyExistsError(email);

    const passwordHash = await this.hasher.hash(input.password);
    const user = User.create(email, input.name, passwordHash);
    
    await this.userRepo.save(user);
    await this.notifier.sendWelcome(user);

    return { userId: user.id };
  }
}

// infrastructure/repositories/PostgresUserRepository.ts
export class PostgresUserRepository implements UserRepository {
  constructor(private pool: Pool) {}

  async save(user: User): Promise<void> {
    await this.pool.query(
      'INSERT INTO users (id, email, name, password_hash) VALUES ($1, $2, $3, $4)',
      [user.id, user.email.toString(), user.name, user['passwordHash']]
    );
  }
}

// presentation/controllers/UserController.ts
export class UserController {
  constructor(private registerUser: RegisterUserUseCase) {}

  async register(req: Request, res: Response) {
    const result = await this.registerUser.execute(req.body);
    res.status(201).json(result);
  }
}`,
                },
            ],
        },
        {
            id: 'dependency-injection',
            title: 'Dependency Injection',
            shortTitle: 'DI',
            description:
                'A technique where objects receive their dependencies from external sources rather than creating them internally. Enables loose coupling and testability.',
            keyPoints: [
                'Classes declare dependencies, don\'t create them',
                'Dependencies injected via constructor or setter',
                'Enables easy mocking for tests',
                'Configuration centralized in composition root',
            ],
            examples: [
                {
                    title: 'Hard-coded dependencies',
                    language: 'typescript',
                    isGood: false,
                    description: 'Class creates its own dependencies, impossible to test in isolation',
                    code: `class OrderProcessor {
  private emailService: EmailService;
  private paymentGateway: PaymentGateway;
  private inventoryService: InventoryService;
  private auditLog: AuditLog;

  constructor() {
    // Hard-coded concrete implementations
    this.emailService = new SendGridEmailService(process.env.SENDGRID_KEY!);
    this.paymentGateway = new StripePaymentGateway(process.env.STRIPE_KEY!);
    this.inventoryService = new PostgresInventoryService();
    this.auditLog = new CloudWatchAuditLog();
  }

  async processOrder(order: Order): Promise<void> {
    // Cannot test without hitting real services
    // Cannot swap implementations
    // Hidden dependencies make code hard to understand
  }
}

// Testing requires mocking globals or using test env vars
// No way to use different implementations in different contexts`,
                },
                {
                    title: 'Constructor injection with interfaces',
                    language: 'typescript',
                    isGood: true,
                    description: 'Dependencies injected, easily swappable and testable',
                    code: `// Define interfaces for dependencies
interface EmailService {
  send(to: string, subject: string, body: string): Promise<void>;
}

interface PaymentGateway {
  charge(amount: Money, method: PaymentMethod): Promise<ChargeResult>;
}

// Class depends on abstractions, not concretions
class OrderProcessor {
  constructor(
    private readonly emailService: EmailService,
    private readonly paymentGateway: PaymentGateway,
    private readonly inventoryService: InventoryService,
    private readonly auditLog: AuditLog
  ) {}

  async processOrder(order: Order): Promise<ProcessResult> {
    await this.auditLog.log('order_started', { orderId: order.id });
    
    const chargeResult = await this.paymentGateway.charge(
      order.total,
      order.paymentMethod
    );
    
    if (!chargeResult.success) {
      return ProcessResult.failed(chargeResult.error);
    }

    await this.inventoryService.reserve(order.items);
    await this.emailService.send(
      order.customer.email,
      'Order Confirmed',
      this.buildConfirmationEmail(order)
    );

    return ProcessResult.success(chargeResult.transactionId);
  }
}

// Composition root - wire everything together
function createOrderProcessor(): OrderProcessor {
  const emailService = new SendGridEmailService(config.sendgridKey);
  const paymentGateway = new StripePaymentGateway(config.stripeKey);
  const inventoryService = new PostgresInventoryService(db);
  const auditLog = new CloudWatchAuditLog(config.awsRegion);

  return new OrderProcessor(
    emailService,
    paymentGateway,
    inventoryService,
    auditLog
  );
}

// Testing is trivial with mocks
describe('OrderProcessor', () => {
  it('sends confirmation email on successful charge', async () => {
    const mockEmail = { send: jest.fn() };
    const mockPayment = { charge: jest.fn().mockResolvedValue({ success: true }) };
    
    const processor = new OrderProcessor(
      mockEmail as any,
      mockPayment as any,
      mockInventory,
      mockAudit
    );

    await processor.processOrder(testOrder);
    
    expect(mockEmail.send).toHaveBeenCalledWith(
      testOrder.customer.email,
      'Order Confirmed',
      expect.any(String)
    );
  });
});`,
                },
            ],
        },
        {
            id: 'ports-adapters',
            title: 'Ports and Adapters (Hexagonal)',
            shortTitle: 'Hexagonal',
            description:
                'Isolates the application core from external concerns through ports (interfaces) and adapters (implementations). The application defines what it needs; adapters fulfill those needs.',
            keyPoints: [
                'Core application defines ports (interfaces)',
                'Adapters implement ports for specific technologies',
                'Application core has zero external dependencies',
                'Easy to swap any external system',
            ],
            examples: [
                {
                    title: 'Direct external dependencies',
                    language: 'typescript',
                    isGood: false,
                    description: 'Core business logic depends directly on external libraries',
                    code: `import { S3 } from 'aws-sdk';
import { Client as ElasticClient } from '@elastic/elasticsearch';
import Stripe from 'stripe';

class ProductCatalog {
  private s3 = new S3();
  private elastic = new ElasticClient({ node: 'http://localhost:9200' });
  private stripe = new Stripe(process.env.STRIPE_KEY!);

  async addProduct(product: Product): Promise<void> {
    // Directly coupled to AWS S3
    await this.s3.upload({
      Bucket: 'products',
      Key: \`\${product.id}/image.jpg\`,
      Body: product.image,
    }).promise();

    // Directly coupled to Elasticsearch
    await this.elastic.index({
      index: 'products',
      body: { name: product.name, description: product.description },
    });

    // Directly coupled to Stripe
    await this.stripe.products.create({
      name: product.name,
      default_price_data: { currency: 'usd', unit_amount: product.price },
    });
  }

  // Switching from S3 to GCS requires changing core business logic
  // Testing requires mocking specific SDKs
}`,
                },
                {
                    title: 'Hexagonal architecture with ports and adapters',
                    language: 'typescript',
                    isGood: true,
                    description: 'Core defines ports; infrastructure provides adapters',
                    code: `// ===== PORTS (defined by the application) =====

// ports/driven/FileStorage.ts - What the app needs
interface FileStorage {
  upload(key: string, content: Buffer): Promise<string>;
  download(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

// ports/driven/SearchIndex.ts
interface SearchIndex<T> {
  index(id: string, document: T): Promise<void>;
  search(query: string): Promise<SearchResult<T>[]>;
}

// ports/driven/PaymentProvider.ts
interface PaymentProvider {
  createProduct(product: ProductInfo): Promise<string>;
  createPrice(productId: string, amount: Money): Promise<string>;
}

// ===== APPLICATION CORE (no external dependencies) =====

// application/ProductCatalogService.ts
class ProductCatalogService {
  constructor(
    private storage: FileStorage,
    private searchIndex: SearchIndex<ProductDocument>,
    private payments: PaymentProvider
  ) {}

  async addProduct(product: Product): Promise<void> {
    // Business logic uses ports - doesn't know about AWS, Elastic, Stripe
    const imageUrl = await this.storage.upload(
      \`products/\${product.id}/image.jpg\`,
      product.image
    );

    await this.searchIndex.index(product.id, {
      name: product.name,
      description: product.description,
      imageUrl,
    });

    const stripeProductId = await this.payments.createProduct({
      name: product.name,
      description: product.description,
    });
    
    await this.payments.createPrice(stripeProductId, product.price);
  }
}

// ===== ADAPTERS (infrastructure implementations) =====

// adapters/storage/S3FileStorage.ts
class S3FileStorage implements FileStorage {
  constructor(private s3: S3, private bucket: string) {}

  async upload(key: string, content: Buffer): Promise<string> {
    await this.s3.upload({ Bucket: this.bucket, Key: key, Body: content }).promise();
    return \`https://\${this.bucket}.s3.amazonaws.com/\${key}\`;
  }
}

// adapters/storage/GCSFileStorage.ts - Easy to add alternatives
class GCSFileStorage implements FileStorage {
  constructor(private storage: Storage, private bucket: string) {}

  async upload(key: string, content: Buffer): Promise<string> {
    await this.storage.bucket(this.bucket).file(key).save(content);
    return \`https://storage.googleapis.com/\${this.bucket}/\${key}\`;
  }
}

// adapters/search/ElasticSearchIndex.ts
class ElasticSearchIndex<T> implements SearchIndex<T> {
  constructor(private client: ElasticClient, private indexName: string) {}

  async index(id: string, document: T): Promise<void> {
    await this.client.index({ index: this.indexName, id, body: document });
  }
}

// Composition root wires ports to adapters
const catalogService = new ProductCatalogService(
  new S3FileStorage(s3Client, 'my-bucket'),
  new ElasticSearchIndex(elasticClient, 'products'),
  new StripePaymentProvider(stripeClient)
);`,
                },
            ],
        },
        {
            id: 'bounded-contexts',
            title: 'Bounded Contexts',
            shortTitle: 'Bounded Contexts',
            description:
                'Define explicit boundaries around domain models where a particular model is consistent and applicable. Different contexts may have different meanings for the same concept.',
            keyPoints: [
                'Each context has its own ubiquitous language',
                'Same term can mean different things in different contexts',
                'Contexts communicate through well-defined interfaces',
                'Prevents model pollution and complexity',
            ],
            examples: [
                {
                    title: 'One model for everything',
                    language: 'typescript',
                    isGood: false,
                    description: 'A single User model trying to serve all purposes',
                    code: `// A "god" User class serving all contexts
class User {
  id: string;
  email: string;
  passwordHash: string;
  
  // Identity context
  mfaSecret?: string;
  lastLogin?: Date;
  loginAttempts: number;
  
  // Billing context
  stripeCustomerId?: string;
  subscriptionTier: 'free' | 'pro' | 'enterprise';
  billingAddress?: Address;
  taxId?: string;
  
  // Shopping context
  cart: CartItem[];
  wishlist: Product[];
  shippingAddresses: Address[];
  
  // Social context
  followers: User[];
  following: User[];
  posts: Post[];
  
  // Support context
  supportTickets: Ticket[];
  supportPriority: 'normal' | 'vip';
  
  // Marketing context
  emailPreferences: EmailPreferences;
  referralCode: string;
  referredBy?: User;
  
  // Every team touches this file
  // Merge conflicts constantly
  // Tests require setting up unrelated fields
  // Loading a User fetches tons of unneeded data
}`,
                },
                {
                    title: 'Separated bounded contexts',
                    language: 'typescript',
                    isGood: true,
                    description: 'Each context has its own focused model',
                    code: `// ===== Identity Context =====
// identity/domain/User.ts
class IdentityUser {
  constructor(
    public readonly id: UserId,
    public readonly email: Email,
    private credentials: Credentials,
    private mfaConfig: MfaConfig
  ) {}

  authenticate(password: string, mfaCode?: string): AuthResult {
    // Only authentication concerns
  }
}

// ===== Billing Context =====
// billing/domain/Customer.ts
class BillingCustomer {
  constructor(
    public readonly id: CustomerId,
    public readonly userId: UserId,  // Reference to identity
    private subscription: Subscription,
    private paymentMethods: PaymentMethod[]
  ) {}

  upgrade(plan: Plan): void {
    // Only billing concerns
  }
}

// ===== Shopping Context =====
// shopping/domain/Shopper.ts
class Shopper {
  constructor(
    public readonly id visconti: ShopperId,
    public readonly userId: UserId,
    private cart: Cart,
    private addresses: ShippingAddress[]
  ) {}

  addToCart(product: ProductId, quantity: number): void {
    // Only shopping concerns
  }
}

// ===== Context Communication =====
// When a new user registers in Identity context,
// publish an event for other contexts

// identity/application/RegisterUser.ts
class RegisterUserUseCase {
  async execute(input: RegisterInput): Promise<void> {
    const user = IdentityUser.create(input.email, input.password);
    await this.userRepo.save(user);
    
    // Publish domain event
    await this.eventBus.publish(new UserRegistered({
      userId: user.id,
      email: user.email.value,
      timestamp: new Date(),
    }));
  }
}

// billing/application/handlers/UserRegisteredHandler.ts
class UserRegisteredHandler {
  async handle(event: UserRegistered): Promise<void> {
    // Create customer in billing context
    const customer = BillingCustomer.create(
      event.userId,
      Subscription.freeTier()
    );
    await this.customerRepo.save(customer);
  }
}

// shopping/application/handlers/UserRegisteredHandler.ts
class ShoppingUserRegisteredHandler {
  async handle(event: UserRegistered): Promise<void> {
    // Create shopper in shopping context
    const shopper = Shopper.create(event.userId);
    await this.shopperRepo.save(shopper);
  }
}`,
                },
            ],
        },
        {
            id: 'cqrs',
            title: 'CQRS (Command Query Separation)',
            shortTitle: 'CQRS',
            description:
                'Separates read and write operations into different models. Commands change state, queries return data. Enables independent optimization of read and write paths.',
            keyPoints: [
                'Commands modify state, return nothing (or just ID)',
                'Queries return data, don\'t modify state',
                'Can use different data stores for reads vs writes',
                'Scales reads and writes independently',
            ],
            examples: [
                {
                    title: 'Mixed read/write operations',
                    language: 'typescript',
                    isGood: false,
                    description: 'Same service handles both commands and queries with same model',
                    code: `class OrderService {
  constructor(private orderRepo: OrderRepository) {}

  // This method does reads AND writes
  async createOrder(input: CreateOrderInput): Promise<OrderDTO> {
    const order = Order.create(input);
    await this.orderRepo.save(order);
    
    // Loading related data for response
    const customer = await this.customerRepo.findById(order.customerId);
    const items = await this.productRepo.findByIds(order.itemIds);
    
    // Complex mapping for response
    return {
      id: order.id,
      customerName: customer.name,
      items: items.map(i => ({ name: i.name, price: i.price })),
      total: order.total,
      // ... lots of joins and mappings
    };
  }

  // Query has to use write model
  async getOrderDetails(orderId: string): Promise<OrderDetailDTO> {
    const order = await this.orderRepo.findById(orderId);
    // Same complex loading and mapping
    // Write model not optimized for this read pattern
    // N+1 queries, slow joins
  }

  // Listing needs different data shape
  async listOrders(userId: string): Promise<OrderListDTO[]> {
    // Still using write-optimized model
    // Have to load full orders just to show summary
  }
}`,
                },
                {
                    title: 'CQRS with separate read/write models',
                    language: 'typescript',
                    isGood: true,
                    description: 'Commands and queries have distinct handlers and models',
                    code: `// ===== COMMANDS (Write Side) =====

// commands/CreateOrder.ts
class CreateOrderCommand {
  constructor(
    public readonly customerId: string,
    public readonly items: { productId: string; quantity: number }[]
  ) {}
}

// commandHandlers/CreateOrderHandler.ts
class CreateOrderHandler {
  constructor(
    private orderRepo: OrderRepository,
    private eventBus: EventBus
  ) {}

  async handle(command: CreateOrderCommand): Promise<string> {
    const order = Order.create(command.customerId, command.items);
    
    // Validate business rules
    order.validate();
    
    // Save aggregate
    await this.orderRepo.save(order);
    
    // Publish events for read model updates
    await this.eventBus.publish(new OrderCreated({
      orderId: order.id,
      customerId: command.customerId,
      items: command.items,
      total: order.total.amount,
      createdAt: new Date(),
    }));

    // Commands return just the ID (or void)
    return order.id;
  }
}

// ===== QUERIES (Read Side) =====

// queries/GetOrderDetails.ts
class GetOrderDetailsQuery {
  constructor(public readonly orderId: string) {}
}

// queryHandlers/GetOrderDetailsHandler.ts
class GetOrderDetailsHandler {
  constructor(private readDb: ReadDatabase) {}

  async handle(query: GetOrderDetailsQuery): Promise<OrderDetailView> {
    // Read from denormalized view optimized for this query
    // Single query, no joins, already in the right shape
    return this.readDb.query<OrderDetailView>(
      'SELECT * FROM order_details_view WHERE id = $1',
      [query.orderId]
    );
  }
}

// Read model updated by event handlers
class OrderCreatedProjection {
  constructor(private readDb: ReadDatabase) {}

  async handle(event: OrderCreated): Promise<void> {
    // Update denormalized read model
    await this.readDb.query(\`
      INSERT INTO order_details_view 
      (id, customer_id, customer_name, items_json, total, status, created_at)
      SELECT 
        $1, c.id, c.name, $2, $3, 'pending', $4
      FROM customers c WHERE c.id = $5
    \`, [event.orderId, JSON.stringify(event.items), event.total, event.createdAt, event.customerId]);

    // Update order list view
    await this.readDb.query(\`
      INSERT INTO order_list_view (id, customer_name, item_count, total, created_at)
      SELECT $1, c.name, $2, $3, $4
      FROM customers c WHERE c.id = $5
    \`, [event.orderId, event.items.length, event.total, event.createdAt, event.customerId]);
  }
}

// Usage through command/query bus
const orderId = await commandBus.execute(new CreateOrderCommand(customerId, items));
const details = await queryBus.execute(new GetOrderDetailsQuery(orderId));`,
                },
            ],
        },
    ],
};
