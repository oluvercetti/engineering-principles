import type { Topic } from '@/types';

export const securityTopic: Topic = {
  id: 'security',
  title: 'Web Security',
  shortTitle: 'Security',
  description:
    'Essential security concepts and best practices to protect web applications from common vulnerabilities and attacks.',
  icon: 'Shield',
  color: 'red',
  principles: [
    {
      id: 'xss',
      title: 'Cross-Site Scripting (XSS) Prevention',
      shortTitle: 'XSS Prevention',
      description:
        'XSS attacks inject malicious scripts into web pages viewed by other users. Prevent by properly encoding output and validating input.',
      keyPoints: [
        'Never trust user input - always sanitize and validate',
        'Use framework auto-escaping (React, Vue, Angular do this by default)',
        'Avoid dangerouslySetInnerHTML or v-html unless absolutely necessary',
        'Implement Content Security Policy (CSP) headers',
        'Use HttpOnly cookies for session tokens',
      ],
      examples: [
        {
          title: 'Vulnerable to XSS',
          language: 'typescript',
          isGood: false,
          description: 'Directly inserting user input into the DOM',
          code: `// VULNERABLE: Direct DOM manipulation with user input
function displayComment(comment: string) {
  document.getElementById('comments')!.innerHTML += \`
    <div class="comment">\${comment}</div>
  \`;
}

// Attacker submits: <script>stealCookies()</script>
displayComment(userInput);

// Also vulnerable: Using dangerouslySetInnerHTML carelessly
function Comment({ text }: { text: string }) {
  // DANGEROUS: Renders raw HTML from user input
  return <div dangerouslySetInnerHTML={{ __html: text }} />;
}

// Backend vulnerability: String interpolation in HTML
app.get('/profile', (req, res) => {
  const name = req.query.name;
  // VULNERABLE: name could contain <script>...</script>
  res.send(\`<html><body>Hello \${name}</body></html>\`);
});`,
        },
        {
          title: 'Protected against XSS',
          language: 'typescript',
          isGood: true,
          description: 'Proper encoding and using framework protections',
          code: `// SAFE: Use textContent instead of innerHTML
function displayComment(comment: string) {
  const div = document.createElement('div');
  div.className = 'comment';
  div.textContent = comment; // Automatically escaped
  document.getElementById('comments')!.appendChild(div);
}

// SAFE: React auto-escapes by default
function Comment({ text }: { text: string }) {
  // React automatically escapes text - this is safe
  return <div className="comment">{text}</div>;
}

// SAFE: If you must render HTML, sanitize it first
import DOMPurify from 'dompurify';

function RichComment({ html }: { html: string }) {
  const sanitized = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a'],
    ALLOWED_ATTR: ['href'],
  });
  return <div dangerouslySetInnerHTML={{ __html: sanitized }} />;
}

// Backend: Use templating engines with auto-escaping
// Or encode explicitly
import { encode } from 'html-entities';

app.get('/profile', (req, res) => {
  const name = encode(req.query.name as string);
  res.send(\`<html><body>Hello \${name}</body></html>\`);
});`,
        },
      ],
    },
    {
      id: 'csrf',
      title: 'Cross-Site Request Forgery (CSRF) Protection',
      shortTitle: 'CSRF Protection',
      description:
        'CSRF attacks trick authenticated users into performing unwanted actions. Prevent with tokens and proper request validation.',
      keyPoints: [
        'Use CSRF tokens for state-changing operations',
        'Implement SameSite cookie attribute',
        'Verify Origin/Referer headers',
        'Use POST for state changes, not GET',
        'Consider double-submit cookie pattern',
      ],
      examples: [
        {
          title: 'Vulnerable to CSRF',
          language: 'typescript',
          isGood: false,
          description: 'No CSRF protection on state-changing endpoints',
          code: `// VULNERABLE: No CSRF token validation
app.post('/transfer-money', async (req, res) => {
  const { amount, toAccount } = req.body;
  const userId = req.session.userId;

  // Attacker can trick user into submitting this form from evil.com
  await transferMoney(userId, toAccount, amount);
  res.json({ success: true });
});

// Attacker's malicious page at evil.com
// <form action="https://bank.com/transfer-money" method="POST">
//   <input type="hidden" name="amount" value="10000" />
//   <input type="hidden" name="toAccount" value="attacker-account" />
// </form>
// <script>document.forms[0].submit();</script>

// Also vulnerable: Using GET for state changes
app.get('/delete-account', (req, res) => {
  // Can be triggered by <img src="https://site.com/delete-account" />
  deleteAccount(req.session.userId);
});`,
        },
        {
          title: 'Protected against CSRF',
          language: 'typescript',
          isGood: true,
          description: 'Proper CSRF token implementation and cookie settings',
          code: `import csrf from 'csurf';
import cookieParser from 'cookie-parser';

// Setup CSRF protection middleware
app.use(cookieParser());
app.use(csrf({ cookie: { sameSite: 'strict', httpOnly: true } }));

// Provide token to client
app.get('/csrf-token', (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

// Protected endpoint - automatically validates token
app.post('/transfer-money', async (req, res) => {
  // csurf middleware validates the _csrf token automatically
  const { amount, toAccount } = req.body;
  await transferMoney(req.session.userId, toAccount, amount);
  res.json({ success: true });
});

// Frontend: Include token in requests
async function transferMoney(amount: number, toAccount: string) {
  const tokenResponse = await fetch('/csrf-token');
  const { csrfToken } = await tokenResponse.json();

  await fetch('/transfer-money', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify({ amount, toAccount }),
    credentials: 'include',
  });
}

// Cookie configuration for session
app.use(session({
  cookie: {
    httpOnly: true,     // Not accessible via JavaScript
    secure: true,       // HTTPS only
    sameSite: 'strict', // Prevents CSRF
    maxAge: 3600000,    // 1 hour
  },
}));`,
        },
      ],
    },
    {
      id: 'sql-injection',
      title: 'SQL Injection Prevention',
      shortTitle: 'SQL Injection',
      description:
        'SQL injection attacks manipulate database queries through unsanitized user input. Always use parameterized queries.',
      keyPoints: [
        'Never concatenate user input into SQL strings',
        'Use parameterized queries or prepared statements',
        'Use ORM/query builders that handle escaping',
        'Apply principle of least privilege to database users',
        'Validate and sanitize all input server-side',
      ],
      examples: [
        {
          title: 'Vulnerable to SQL injection',
          language: 'typescript',
          isGood: false,
          description: 'String concatenation allows SQL injection',
          code: `// VULNERABLE: String concatenation
async function getUser(username: string) {
  const query = \`SELECT * FROM users WHERE username = '\${username}'\`;
  return db.query(query);
}

// Attacker input: ' OR '1'='1' --
// Resulting query: SELECT * FROM users WHERE username = '' OR '1'='1' --'
// Returns ALL users!

// Attacker input: '; DROP TABLE users; --
// Resulting query: SELECT * FROM users WHERE username = ''; DROP TABLE users; --'
// Deletes the entire table!

// Also vulnerable in ORMs when using raw queries
const users = await prisma.$queryRaw\`
  SELECT * FROM users WHERE name = '\${userInput}'
\`;`,
        },
        {
          title: 'Protected against SQL injection',
          language: 'typescript',
          isGood: true,
          description: 'Parameterized queries and ORM usage',
          code: `// SAFE: Parameterized query (node-postgres)
async function getUser(username: string) {
  const query = 'SELECT * FROM users WHERE username = $1';
  return db.query(query, [username]);
}

// SAFE: Using an ORM (Prisma)
async function getUserPrisma(username: string) {
  return prisma.user.findUnique({
    where: { username },
  });
}

// SAFE: Query builder (Knex)
async function getUserKnex(username: string) {
  return knex('users')
    .where('username', username)
    .first();
}

// SAFE: Raw query with proper parameterization (Prisma)
const users = await prisma.$queryRaw\`
  SELECT * FROM users WHERE name = \${userInput}
\`;
// Prisma's template literal automatically parameterizes

// SAFE: MySQL prepared statement
async function getUserMySQL(username: string) {
  const [rows] = await connection.execute(
    'SELECT * FROM users WHERE username = ?',
    [username]
  );
  return rows;
}

// Additional: Input validation layer
import { z } from 'zod';

const usernameSchema = z.string()
  .min(3)
  .max(50)
  .regex(/^[a-zA-Z0-9_]+$/);

async function getUserSafe(input: string) {
  const username = usernameSchema.parse(input);
  return prisma.user.findUnique({ where: { username } });
}`,
        },
      ],
    },
    {
      id: 'auth-patterns',
      title: 'Authentication Patterns',
      shortTitle: 'Authentication',
      description:
        'Secure authentication mechanisms to verify user identity. Understanding JWT, sessions, and OAuth.',
      keyPoints: [
        'Store passwords using strong hashing (bcrypt, Argon2)',
        'Use secure session management or JWT with proper validation',
        'Implement rate limiting on auth endpoints',
        'Use HTTPS everywhere',
        'Consider OAuth/OIDC for third-party auth',
      ],
      examples: [
        {
          title: 'Insecure authentication practices',
          language: 'typescript',
          isGood: false,
          description: 'Common authentication mistakes',
          code: `// INSECURE: Storing passwords in plain text
async function createUser(username: string, password: string) {
  await db.query(
    'INSERT INTO users (username, password) VALUES ($1, $2)',
    [username, password] // Plain text password!
  );
}

// INSECURE: Weak password comparison
async function login(username: string, password: string) {
  const user = await db.query('SELECT * FROM users WHERE username = $1', [username]);
  if (user.password === password) { // Timing attack vulnerable
    return { success: true };
  }
}

// INSECURE: JWT with no expiration or weak secret
const token = jwt.sign(
  { userId: user.id, isAdmin: true },
  'secret123', // Weak secret, easily guessable
  // No expiration!
);

// INSECURE: Storing JWT in localStorage
localStorage.setItem('token', token); // XSS can steal this`,
        },
        {
          title: 'Secure authentication implementation',
          language: 'typescript',
          isGood: true,
          description: 'Proper password hashing, JWT handling, and session management',
          code: `import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';

// SECURE: Hash passwords with bcrypt
const SALT_ROUNDS = 12;

async function createUser(username: string, password: string) {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  await db.query(
    'INSERT INTO users (username, password_hash) VALUES ($1, $2)',
    [username, hashedPassword]
  );
}

// SECURE: Constant-time password comparison
async function login(username: string, password: string) {
  const user = await db.query('SELECT * FROM users WHERE username = $1', [username]);
  if (!user) {
    // Still hash to prevent timing attacks
    await bcrypt.hash(password, SALT_ROUNDS);
    throw new Error('Invalid credentials');
  }

  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw new Error('Invalid credentials');
  }

  return generateTokens(user);
}

// SECURE: JWT with proper configuration
const JWT_SECRET = process.env.JWT_SECRET!; // Strong secret from env
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

function generateTokens(user: User) {
  const accessToken = jwt.sign(
    { userId: user.id, type: 'access' },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY, algorithm: 'HS256' }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, type: 'refresh', jti: randomBytes(16).toString('hex') },
    JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );

  return { accessToken, refreshToken };
}

// SECURE: Store tokens in httpOnly cookies
function setAuthCookies(res: Response, tokens: Tokens) {
  res.cookie('accessToken', tokens.accessToken, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000,
  });
}`,
        },
      ],
    },
    {
      id: 'csp',
      title: 'Content Security Policy',
      shortTitle: 'CSP Headers',
      description:
        'CSP is an HTTP header that helps prevent XSS, clickjacking, and other code injection attacks by specifying allowed content sources.',
      keyPoints: [
        'Restrict script sources to trusted domains',
        'Use nonces or hashes for inline scripts',
        'Report violations to monitor attacks',
        'Start with report-only mode to avoid breaking functionality',
        'Regularly audit and tighten policies',
      ],
      examples: [
        {
          title: 'Basic CSP implementation',
          language: 'typescript',
          isGood: true,
          description: 'Implementing Content Security Policy in Express',
          code: `import helmet from 'helmet';
import { randomBytes } from 'crypto';

// Generate nonce for each request
app.use((req, res, next) => {
  res.locals.nonce = randomBytes(16).toString('base64');
  next();
});

// Configure CSP with helmet
app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        (req, res) => \`'nonce-\${res.locals.nonce}'\`,
      ],
      styleSrc: ["'self'", "'unsafe-inline'"], // Consider using nonces for styles too
      imgSrc: ["'self'", 'data:', 'https:'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      connectSrc: ["'self'", 'https://api.example.com'],
      frameSrc: ["'none'"], // Prevent embedding in iframes
      objectSrc: ["'none'"], // Prevent Flash and other plugins
      upgradeInsecureRequests: [], // Upgrade HTTP to HTTPS
      reportUri: '/csp-violation-report',
    },
  })
);

// CSP violation reporting endpoint
app.post('/csp-violation-report', express.json({ type: 'application/csp-report' }), (req, res) => {
  console.warn('CSP Violation:', req.body);
  // Log to monitoring service
  res.status(204).end();
});

// In your HTML template, use the nonce
app.get('/', (req, res) => {
  res.send(\`
    <!DOCTYPE html>
    <html>
      <head>
        <script nonce="\${res.locals.nonce}">
          // This inline script is allowed because of the nonce
          console.log('Loaded securely');
        </script>
      </head>
      <body>...</body>
    </html>
  \`);
});`,
        },
      ],
    },
  ],
};
