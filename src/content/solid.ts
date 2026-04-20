import type { Topic } from '@/types';

export const solidTopic: Topic = {
  id: 'solid',
  title: 'SOLID Principles',
  shortTitle: 'SOLID',
  description:
    'Five design principles intended to make object-oriented designs more understandable, flexible, and maintainable.',
  icon: 'Blocks',
  color: 'blue',
  principles: [
    {
      id: 'srp',
      title: 'Single Responsibility Principle',
      shortTitle: 'Single Responsibility',
      description:
        'A class should have only one reason to change. Each module or class should be responsible for a single part of the functionality.',
      keyPoints: [
        'One class = one job',
        'Easier to test, maintain, and understand',
        'Changes to one responsibility don\'t affect others',
        'Leads to smaller, more focused classes',
      ],
      examples: [
        {
          title: 'User class doing too much',
          language: 'typescript',
          isGood: false,
          description: 'This class handles user data, validation, persistence, AND email sending',
          code: `class User {
  constructor(
    public name: string,
    public email: string
  ) {}

  // Validation logic
  validate(): boolean {
    return this.email.includes('@') && this.name.length > 0;
  }

  // Persistence logic
  save(): void {
    db.query(\`INSERT INTO users (name, email) VALUES ('\${this.name}', '\${this.email}')\`);
  }

  // Email logic
  sendWelcomeEmail(): void {
    emailService.send({
      to: this.email,
      subject: 'Welcome!',
      body: \`Hello \${this.name}\`,
    });
  }
}`,
        },
        {
          title: 'Separated responsibilities',
          language: 'typescript',
          isGood: true,
          description: 'Each class has a single, focused responsibility',
          code: `// Domain entity - only holds user data
class User {
  constructor(
    public readonly id: string,
    public name: string,
    public email: string
  ) {}
}

// Validation is separate
class UserValidator {
  validate(user: User): ValidationResult {
    const errors: string[] = [];
    if (!user.email.includes('@')) {
      errors.push('Invalid email format');
    }
    if (user.name.length === 0) {
      errors.push('Name is required');
    }
    return { isValid: errors.length === 0, errors };
  }
}

// Persistence is separate
class UserRepository {
  async save(user: User): Promise<void> {
    await db.users.insert({
      id: user.id,
      name: user.name,
      email: user.email,
    });
  }

  async findById(id: string): Promise<User | null> {
    const row = await db.users.findOne({ id });
    return row ? new User(row.id, row.name, row.email) : null;
  }
}

// Email notification is separate
class WelcomeEmailSender {
  constructor(private emailService: EmailService) {}

  async send(user: User): Promise<void> {
    await this.emailService.send({
      to: user.email,
      subject: 'Welcome!',
      body: \`Hello \${user.name}\`,
    });
  }
}`,
        },
      ],
    },
    {
      id: 'ocp',
      title: 'Open/Closed Principle',
      shortTitle: 'Open/Closed',
      description:
        'Software entities should be open for extension but closed for modification. You should be able to add new functionality without changing existing code.',
      keyPoints: [
        'Add new features by adding new code, not changing existing code',
        'Use abstractions (interfaces, abstract classes) to allow extension',
        'Reduces risk of breaking existing functionality',
        'Enables plugin architectures and strategy patterns',
      ],
      examples: [
        {
          title: 'Violating OCP with conditionals',
          language: 'typescript',
          isGood: false,
          description: 'Adding a new shape requires modifying the existing function',
          code: `// Every new shape requires modifying this function
function calculateArea(shape: { type: string; width?: number; height?: number; radius?: number }) {
  switch (shape.type) {
    case 'rectangle':
      return shape.width! * shape.height!;
    case 'circle':
      return Math.PI * shape.radius! ** 2;
    case 'triangle':
      return (shape.width! * shape.height!) / 2;
    // Adding a new shape? You have to modify this function
    default:
      throw new Error('Unknown shape');
  }
}`,
        },
        {
          title: 'Following OCP with polymorphism',
          language: 'typescript',
          isGood: true,
          description: 'New shapes can be added without modifying existing code',
          code: `// Define the contract
interface Shape {
  area(): number;
}

// Each shape implements the interface
class Rectangle implements Shape {
  constructor(private width: number, private height: number) {}
  
  area(): number {
    return this.width * this.height;
  }
}

class Circle implements Shape {
  constructor(private radius: number) {}
  
  area(): number {
    return Math.PI * this.radius ** 2;
  }
}

// Adding a new shape? Just create a new class!
class Pentagon implements Shape {
  constructor(private side: number) {}
  
  area(): number {
    return (Math.sqrt(25 + 10 * Math.sqrt(5)) / 4) * this.side ** 2;
  }
}

// This function never needs to change
function calculateTotalArea(shapes: Shape[]): number {
  return shapes.reduce((sum, shape) => sum + shape.area(), 0);
}`,
        },
      ],
    },
    {
      id: 'lsp',
      title: 'Liskov Substitution Principle',
      shortTitle: 'Liskov Substitution',
      description:
        'Objects of a superclass should be replaceable with objects of a subclass without affecting the correctness of the program.',
      keyPoints: [
        'Subclasses must be substitutable for their base classes',
        'Don\'t override methods in ways that break expectations',
        'Preconditions cannot be strengthened in a subtype',
        'Postconditions cannot be weakened in a subtype',
      ],
      examples: [
        {
          title: 'Classic Rectangle/Square violation',
          language: 'typescript',
          isGood: false,
          description: 'Square cannot properly substitute Rectangle because setting width/height independently breaks',
          code: `class Rectangle {
  constructor(protected _width: number, protected _height: number) {}

  get width() { return this._width; }
  set width(value: number) { this._width = value; }

  get height() { return this._height; }
  set height(value: number) { this._height = value; }

  area(): number {
    return this._width * this._height;
  }
}

// Violates LSP: Square can't properly be a Rectangle
class Square extends Rectangle {
  constructor(size: number) {
    super(size, size);
  }

  // Setting width also sets height - breaks Rectangle expectations!
  set width(value: number) {
    this._width = value;
    this._height = value;
  }

  set height(value: number) {
    this._width = value;
    this._height = value;
  }
}

// This function breaks with Square
function resize(rect: Rectangle) {
  rect.width = 5;
  rect.height = 10;
  // Expected area: 50
  // With Square: 100 (because height=10 also set width=10)
  console.log(rect.area());
}`,
        },
        {
          title: 'Proper abstraction respecting LSP',
          language: 'typescript',
          isGood: true,
          description: 'Use composition or separate interfaces instead of problematic inheritance',
          code: `// Define what shapes can do, not what they are
interface Shape {
  area(): number;
}

interface Resizable {
  resize(factor: number): void;
}

// Rectangle is a shape that can be resized
class Rectangle implements Shape, Resizable {
  constructor(private width: number, private height: number) {}

  area(): number {
    return this.width * this.height;
  }

  resize(factor: number): void {
    this.width *= factor;
    this.height *= factor;
  }

  setDimensions(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }
}

// Square is its own thing, not a Rectangle
class Square implements Shape, Resizable {
  constructor(private side: number) {}

  area(): number {
    return this.side ** 2;
  }

  resize(factor: number): void {
    this.side *= factor;
  }

  setSide(side: number): void {
    this.side = side;
  }
}

// Functions work with any Shape
function printArea(shape: Shape): void {
  console.log(\`Area: \${shape.area()}\`);
}`,
        },
      ],
    },
    {
      id: 'isp',
      title: 'Interface Segregation Principle',
      shortTitle: 'Interface Segregation',
      description:
        'No client should be forced to depend on methods it does not use. Prefer many specific interfaces over one general-purpose interface.',
      keyPoints: [
        'Split large interfaces into smaller, focused ones',
        'Clients only depend on methods they actually use',
        'Reduces coupling and makes testing easier',
        'Enables more flexible implementations',
      ],
      examples: [
        {
          title: 'Fat interface forcing unnecessary implementations',
          language: 'typescript',
          isGood: false,
          description: 'Classes are forced to implement methods they don\'t need',
          code: `// Fat interface - forces all implementers to handle everything
interface Worker {
  work(): void;
  eat(): void;
  sleep(): void;
  attendMeeting(): void;
  writeReport(): void;
}

// Robot can't eat or sleep, but is forced to implement them
class Robot implements Worker {
  work(): void {
    console.log('Working...');
  }

  eat(): void {
    throw new Error('Robots do not eat'); // Forced to implement
  }

  sleep(): void {
    throw new Error('Robots do not sleep'); // Forced to implement
  }

  attendMeeting(): void {
    console.log('Attending meeting...');
  }

  writeReport(): void {
    console.log('Writing report...');
  }
}`,
        },
        {
          title: 'Segregated interfaces',
          language: 'typescript',
          isGood: true,
          description: 'Small, focused interfaces allow flexible implementations',
          code: `// Segregated interfaces
interface Workable {
  work(): void;
}

interface Feedable {
  eat(): void;
}

interface Sleepable {
  sleep(): void;
}

interface MeetingAttendee {
  attendMeeting(): void;
}

interface ReportWriter {
  writeReport(): void;
}

// Human implements what makes sense
class Human implements Workable, Feedable, Sleepable, MeetingAttendee {
  work(): void { console.log('Working...'); }
  eat(): void { console.log('Eating lunch...'); }
  sleep(): void { console.log('Sleeping...'); }
  attendMeeting(): void { console.log('In meeting...'); }
}

// Robot only implements what it can do
class Robot implements Workable, MeetingAttendee, ReportWriter {
  work(): void { console.log('Working...'); }
  attendMeeting(): void { console.log('Recording meeting...'); }
  writeReport(): void { console.log('Generating report...'); }
}

// Functions accept only what they need
function doWork(worker: Workable): void {
  worker.work();
}

function scheduleLunch(employee: Feedable): void {
  employee.eat();
}`,
        },
      ],
    },
    {
      id: 'dip',
      title: 'Dependency Inversion Principle',
      shortTitle: 'Dependency Inversion',
      description:
        'High-level modules should not depend on low-level modules. Both should depend on abstractions. Abstractions should not depend on details.',
      keyPoints: [
        'Depend on abstractions, not concrete implementations',
        'Enables dependency injection and easier testing',
        'Decouples components, making them interchangeable',
        'High-level policy doesn\'t change when low-level details change',
      ],
      examples: [
        {
          title: 'Direct dependency on concrete implementation',
          language: 'typescript',
          isGood: false,
          description: 'High-level module directly depends on low-level database implementation',
          code: `// Low-level module
class MySQLDatabase {
  save(data: string): void {
    console.log(\`Saving to MySQL: \${data}\`);
  }

  query(sql: string): string[] {
    console.log(\`Querying MySQL: \${sql}\`);
    return [];
  }
}

// High-level module directly depends on MySQL
class UserService {
  private database: MySQLDatabase;

  constructor() {
    // Tightly coupled to MySQL!
    this.database = new MySQLDatabase();
  }

  createUser(name: string): void {
    this.database.save(name);
  }
}

// Problems:
// - Can't easily switch to PostgreSQL, MongoDB, etc.
// - Can't mock database in tests
// - UserService has to change if MySQL implementation changes`,
        },
        {
          title: 'Depending on abstractions',
          language: 'typescript',
          isGood: true,
          description: 'Both high-level and low-level modules depend on abstraction',
          code: `// Abstraction - the contract
interface Database {
  save(data: string): Promise<void>;
  query(sql: string): Promise<string[]>;
}

// Low-level module implements the abstraction
class MySQLDatabase implements Database {
  async save(data: string): Promise<void> {
    console.log(\`Saving to MySQL: \${data}\`);
  }

  async query(sql: string): Promise<string[]> {
    console.log(\`Querying MySQL: \${sql}\`);
    return [];
  }
}

class PostgreSQLDatabase implements Database {
  async save(data: string): Promise<void> {
    console.log(\`Saving to PostgreSQL: \${data}\`);
  }

  async query(sql: string): Promise<string[]> {
    console.log(\`Querying PostgreSQL: \${sql}\`);
    return [];
  }
}

// High-level module depends on abstraction
class UserService {
  constructor(private database: Database) {}

  async createUser(name: string): Promise<void> {
    await this.database.save(name);
  }
}

// Usage - inject the dependency
const mysqlDb = new MySQLDatabase();
const userService = new UserService(mysqlDb);

// Easy to switch implementations
const postgresDb = new PostgreSQLDatabase();
const anotherService = new UserService(postgresDb);

// Easy to test with a mock
class MockDatabase implements Database {
  savedData: string[] = [];
  async save(data: string): Promise<void> {
    this.savedData.push(data);
  }
  async query(): Promise<string[]> {
    return this.savedData;
  }
}`,
        },
      ],
    },
  ],
};
