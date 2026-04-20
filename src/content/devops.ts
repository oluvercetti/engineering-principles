import type { Topic } from '@/types';

export const devopsTopic: Topic = {
    id: 'devops',
    title: 'DevOps Essentials',
    shortTitle: 'DevOps',
    description:
        'Build reliable, observable, and deployable systems. Covers CI/CD, containerization, logging, monitoring, and infrastructure patterns.',
    icon: 'Container',
    color: 'slate',
    principles: [
        {
            id: 'ci-cd',
            title: 'Continuous Integration & Deployment',
            shortTitle: 'CI/CD',
            description:
                'Automate building, testing, and deploying code. Catch issues early, deploy frequently, and reduce manual error.',
            keyPoints: [
                'Automate all tests to run on every commit',
                'Keep builds fast (< 10 minutes ideal)',
                'Deploy to staging automatically, production with approval',
                'Use feature flags for gradual rollouts',
            ],
            examples: [
                {
                    title: 'Manual deployment process',
                    language: 'bash',
                    isGood: false,
                    description: 'Error-prone manual steps that vary between deployments',
                    code: `# "Deployment checklist" - run manually, hope nothing is missed

# 1. SSH to server
ssh deploy@production-server

# 2. Pull latest code
cd /var/www/app
git pull origin main

# 3. Install dependencies (maybe?)
npm install --production

# 4. Run migrations (did someone remember?)
npm run migrate

# 5. Build assets
npm run build

# 6. Restart server
pm2 restart all

# 7. Check if it works (manually visit the site)
curl http://localhost:3000/health

# Problems:
# - Different people do it differently
# - Steps get skipped under pressure
# - No rollback plan if something breaks
# - No record of what was deployed when
# - Downtime during deployment`,
                },
                {
                    title: 'Automated CI/CD pipeline',
                    language: 'bash',
                    isGood: true,
                    description: 'Consistent, automated pipeline with quality gates',
                    code: `# .github/workflows/deploy.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Type check
        run: npm run typecheck
      
      - name: Lint
        run: npm run lint
      
      - name: Unit tests
        run: npm run test:unit -- --coverage
      
      - name: Integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgres://test:test@localhost/test
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Build Docker image
        run: |
          docker build -t app:\${{ github.sha }} .
          docker tag app:\${{ github.sha }} app:latest
      
      - name: Push to registry
        run: |
          docker push registry.example.com/app:\${{ github.sha }}
          docker push registry.example.com/app:latest

  deploy-staging:
    needs: build
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - name: Deploy to staging
        run: |
          kubectl set image deployment/app \\
            app=registry.example.com/app:\${{ github.sha }}
          kubectl rollout status deployment/app --timeout=5m
      
      - name: Run smoke tests
        run: npm run test:smoke -- --url=https://staging.example.com
      
      - name: Notify Slack
        if: success()
        run: |
          curl -X POST $SLACK_WEBHOOK -d '{
            "text": "Deployed to staging: \${{ github.sha }}"
          }'

  deploy-production:
    needs: deploy-staging
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production  # Requires manual approval
    steps:
      - name: Deploy to production
        run: |
          kubectl set image deployment/app \\
            app=registry.example.com/app:\${{ github.sha }} \\
            --record  # Record for rollback
          kubectl rollout status deployment/app --timeout=10m
      
      - name: Verify deployment
        run: |
          # Health check
          curl -f https://api.example.com/health
          
          # Smoke tests
          npm run test:smoke -- --url=https://api.example.com
      
      - name: Rollback on failure
        if: failure()
        run: kubectl rollout undo deployment/app`,
                },
            ],
        },
        {
            id: 'containerization',
            title: 'Containerization Best Practices',
            shortTitle: 'Containers',
            description:
                'Build efficient, secure container images. Optimize for size, security, and build speed.',
            keyPoints: [
                'Use multi-stage builds for smaller images',
                'Don\'t run as root in containers',
                'Pin dependency versions explicitly',
                'Use .dockerignore to exclude unnecessary files',
            ],
            examples: [
                {
                    title: 'Bloated, insecure Dockerfile',
                    language: 'bash',
                    isGood: false,
                    description: 'Large image with security issues',
                    code: `# Bad Dockerfile - 1.2GB image, runs as root
FROM node:20

WORKDIR /app

# Copies everything including node_modules, .git, etc.
COPY . .

# Installs ALL dependencies including devDependencies
RUN npm install

# Runs as root (default)
# No health check
# Exposes unnecessary port

EXPOSE 3000

CMD ["npm", "start"]

# Problems:
# - Image is huge (includes dev deps, build tools)
# - Running as root is a security risk
# - node_modules from host might have wrong binaries
# - No layer caching - full rebuild on any change
# - No health check for orchestrator`,
                },
                {
                    title: 'Optimized, secure Dockerfile',
                    language: 'bash',
                    isGood: true,
                    description: 'Multi-stage build with security hardening',
                    code: `# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files first for better caching
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# Prune dev dependencies
RUN npm prune --production

# Stage 2: Production
FROM node:20-alpine AS production

# Security: Don't run as root
RUN addgroup -g 1001 -S appgroup && \\
    adduser -u 1001 -S appuser -G appgroup

WORKDIR /app

# Copy only production artifacts
COPY --from=builder --chown=appuser:appgroup /app/dist ./dist
COPY --from=builder --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --from=builder --chown=appuser:appgroup /app/package.json ./

# Security: Read-only filesystem where possible
RUN chmod -R 555 /app/dist

# Switch to non-root user
USER appuser

# Health check for orchestrator
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

EXPOSE 3000

# Use exec form, not shell form
CMD ["node", "dist/server.js"]

# Result: ~150MB image (vs 1.2GB), non-root, minimal attack surface

# .dockerignore
# node_modules
# .git
# .env*
# *.md
# tests/
# coverage/
# .github/
# Dockerfile
# docker-compose*.yml`,
                },
            ],
        },
        {
            id: 'logging',
            title: 'Structured Logging',
            shortTitle: 'Logging',
            description:
                'Write logs that are searchable, parseable, and useful for debugging. Use structured formats and appropriate log levels.',
            keyPoints: [
                'Use JSON format for machine parsing',
                'Include correlation IDs for request tracing',
                'Log at appropriate levels (error, warn, info, debug)',
                'Don\'t log sensitive data (passwords, tokens)',
            ],
            examples: [
                {
                    title: 'Unstructured console logs',
                    language: 'typescript',
                    isGood: false,
                    description: 'Inconsistent logs that are hard to search or parse',
                    code: `// Scattered console.log throughout codebase
async function processOrder(orderId: string) {
  console.log('Processing order: ' + orderId);
  
  try {
    const order = await getOrder(orderId);
    console.log('Got order', order);  // Logs entire object
    
    await chargeCustomer(order.customerId, order.total);
    console.log('Charged customer');
    
    await sendConfirmation(order);
    console.log('Done!');
    
  } catch (error) {
    console.log('Error:', error);  // Just "Error: [object Object]"
    // Or worse:
    console.log(error.message);  // Loses stack trace
  }
}

// In another file:
console.log(\`User \${userId} logged in at \${new Date()}\`);

// Problems:
// - Can't filter by severity
// - No consistent format for parsing
// - No correlation between related logs
// - Sensitive data might be logged
// - Stack traces lost on errors`,
                },
                {
                    title: 'Structured logging with context',
                    language: 'typescript',
                    isGood: true,
                    description: 'Parseable JSON logs with request tracing',
                    code: `import pino from 'pino';

// Configure structured logger
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  formatters: {
    level: (label) => ({ level: label }),
  },
  redact: ['password', 'token', 'authorization', 'creditCard'],
});

// Request-scoped logger with correlation ID
function createRequestLogger(req: Request) {
  const correlationId = req.headers['x-correlation-id'] || crypto.randomUUID();
  
  return logger.child({
    correlationId,
    path: req.path,
    method: req.method,
    userAgent: req.headers['user-agent'],
  });
}

// Usage in request handler
async function processOrder(req: Request, res: Response) {
  const log = createRequestLogger(req);
  const { orderId } = req.params;

  log.info({ orderId }, 'Starting order processing');

  try {
    const order = await getOrder(orderId);
    log.debug({ orderStatus: order.status, itemCount: order.items.length }, 'Order retrieved');

    await chargeCustomer(order.customerId, order.total);
    log.info({ customerId: order.customerId, amount: order.total }, 'Payment processed');

    await sendConfirmation(order);
    log.info({ orderId }, 'Order processing complete');

    res.json({ success: true });

  } catch (error) {
    // Log full error with stack trace
    log.error({
      err: error,
      orderId,
      errorCode: error.code,
    }, 'Order processing failed');

    res.status(500).json({ error: 'Processing failed' });
  }
}

// Output (JSON, one per line):
// {"level":"info","time":1699876543210,"correlationId":"abc-123","path":"/orders/456","method":"POST","orderId":"456","msg":"Starting order processing"}
// {"level":"debug","time":1699876543215,"correlationId":"abc-123","orderStatus":"pending","itemCount":3,"msg":"Order retrieved"}
// {"level":"info","time":1699876543500,"correlationId":"abc-123","customerId":"cust-789","amount":99.99,"msg":"Payment processed"}

// Easy to search in log aggregator:
// correlationId:"abc-123"  -> All logs for one request
// level:error -> All errors
// orderId:456 -> All logs for order 456

// Middleware to log all requests
app.use((req, res, next) => {
  const log = createRequestLogger(req);
  const start = Date.now();

  res.on('finish', () => {
    log.info({
      statusCode: res.statusCode,
      duration: Date.now() - start,
    }, 'Request completed');
  });

  // Attach logger to request for use in handlers
  req.log = log;
  next();
});`,
                },
            ],
        },
        {
            id: 'monitoring',
            title: 'Monitoring and Alerting',
            shortTitle: 'Monitoring',
            description:
                'Instrument applications to track health, performance, and business metrics. Set up alerts to catch issues before users do.',
            keyPoints: [
                'Monitor the four golden signals: latency, traffic, errors, saturation',
                'Use percentiles (p50, p95, p99), not averages',
                'Alert on symptoms, not causes',
                'Include runbooks with alerts',
            ],
            examples: [
                {
                    title: 'No monitoring or metrics',
                    language: 'typescript',
                    isGood: false,
                    description: 'Flying blind - issues discovered by users',
                    code: `// No instrumentation - we find out about problems from users
async function handleRequest(req: Request, res: Response) {
  try {
    const result = await processRequest(req);
    res.json(result);
  } catch (error) {
    // Maybe it logged somewhere?
    res.status(500).json({ error: 'Something went wrong' });
  }
}

// No health check endpoint
// No metrics collection
// No performance tracking

// "How many requests are we handling?" - No idea
// "What's our error rate?" - Check the logs... somewhere
// "Is the database slow?" - Users will tell us
// "Are we about to run out of memory?" - We'll find out when it crashes`,
                },
                {
                    title: 'Comprehensive observability',
                    language: 'typescript',
                    isGood: true,
                    description: 'Metrics, health checks, and SLO-based alerting',
                    code: `import { Registry, Counter, Histogram, Gauge } from 'prom-client';

const register = new Registry();

// Request metrics
const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  registers: [register],
});

const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

// Business metrics
const ordersProcessed = new Counter({
  name: 'orders_processed_total',
  help: 'Total orders processed',
  labelNames: ['status'],
  registers: [register],
});

const orderValue = new Histogram({
  name: 'order_value_dollars',
  help: 'Order values in dollars',
  buckets: [10, 50, 100, 500, 1000, 5000],
  registers: [register],
});

// System metrics
const activeConnections = new Gauge({
  name: 'db_connections_active',
  help: 'Number of active database connections',
  registers: [register],
});

// Middleware to track request metrics
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const labels = {
      method: req.method,
      route: req.route?.path || 'unknown',
      status_code: res.statusCode,
    };
    
    httpRequestDuration.observe(labels, duration);
    httpRequestTotal.inc(labels);
  });
  
  next();
});

// Health check endpoint
app.get('/health', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    checks: {
      database: await checkDatabase(),
      redis: await checkRedis(),
      memory: checkMemory(),
    },
  };

  const isHealthy = Object.values(health.checks).every(c => c.status === 'ok');
  
  res.status(isHealthy ? 200 : 503).json(health);
});

async function checkDatabase(): Promise<HealthCheck> {
  try {
    const start = Date.now();
    await db.query('SELECT 1');
    return { status: 'ok', latencyMs: Date.now() - start };
  } catch (error) {
    return { status: 'error', error: error.message };
  }
}

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Prometheus alerting rules (prometheus/alerts.yml):
/*
groups:
  - name: SLOs
    rules:
      # Error rate SLO: 99.9% success
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status_code=~"5.."}[5m]))
          /
          sum(rate(http_requests_total[5m]))
          > 0.001
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "Error rate exceeds 0.1%"
          runbook: "https://wiki.example.com/runbooks/high-error-rate"

      # Latency SLO: p99 < 500ms
      - alert: HighLatency
        expr: |
          histogram_quantile(0.99, 
            rate(http_request_duration_seconds_bucket[5m])
          ) > 0.5
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "p99 latency exceeds 500ms"
          runbook: "https://wiki.example.com/runbooks/high-latency"

      # Saturation: DB connections near limit
      - alert: DatabaseConnectionsSaturated
        expr: db_connections_active / db_connections_max > 0.8
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Database connections at {{ $value | humanizePercentage }}"
*/`,
                },
            ],
        },
        {
            id: 'infrastructure-as-code',
            title: 'Infrastructure as Code',
            shortTitle: 'IaC',
            description:
                'Define infrastructure in version-controlled code. Enable reproducible environments, review changes, and track history.',
            keyPoints: [
                'All infrastructure defined in code, not click-ops',
                'Use modules for reusable components',
                'Implement state locking for team collaboration',
                'Plan before apply, review changes carefully',
            ],
            examples: [
                {
                    title: 'Manual infrastructure management',
                    language: 'bash',
                    isGood: false,
                    description: 'Click-ops and untracked changes',
                    code: `# "Documentation" for setting up a server:

# 1. Go to AWS Console
# 2. Click EC2 > Launch Instance
# 3. Select Ubuntu 22.04
# 4. Choose t3.medium (or was it t3.large?)
# 5. Configure security group... somehow
# 6. SSH in and install stuff:

ssh ubuntu@ec2-xxx.compute.amazonaws.com
sudo apt update
sudo apt install nginx postgresql
# ... more manual commands

# Problems:
# - No record of what was done
# - Can't reproduce the environment
# - Different team members do it differently
# - No way to review changes
# - "It works on the production server" (because someone tweaked it)
# - Disaster recovery = rebuild from scratch manually`,
                },
                {
                    title: 'Terraform infrastructure as code',
                    language: 'bash',
                    isGood: true,
                    description: 'Version-controlled, reproducible infrastructure',
                    code: `# infrastructure/main.tf

terraform {
  required_version = ">= 1.5"
  
  backend "s3" {
    bucket         = "mycompany-terraform-state"
    key            = "prod/infrastructure.tfstate"
    region         = "us-east-1"
    dynamodb_table = "terraform-locks"  # State locking
    encrypt        = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# Variables for environment configuration
variable "environment" {
  type        = string
  description = "Environment name (dev, staging, prod)"
}

variable "instance_type" {
  type        = string
  default     = "t3.medium"
}

# Reusable module for web server
module "web_server" {
  source = "./modules/web-server"

  environment   = var.environment
  instance_type = var.instance_type
  min_instances = var.environment == "prod" ? 3 : 1
  max_instances = var.environment == "prod" ? 10 : 2
  
  vpc_id            = module.vpc.vpc_id
  subnet_ids        = module.vpc.private_subnet_ids
  security_group_id = aws_security_group.web.id
  
  tags = local.common_tags
}

# Database with proper configuration
module "database" {
  source = "./modules/rds"

  environment     = var.environment
  instance_class  = var.environment == "prod" ? "db.r6g.large" : "db.t3.medium"
  multi_az        = var.environment == "prod"
  
  vpc_id     = module.vpc.vpc_id
  subnet_ids = module.vpc.database_subnet_ids
  
  # Secrets from AWS Secrets Manager
  master_username = data.aws_secretsmanager_secret_version.db_creds.username
  master_password = data.aws_secretsmanager_secret_version.db_creds.password
}

# Security group with explicit rules
resource "aws_security_group" "web" {
  name        = "\${var.environment}-web-sg"
  description = "Security group for web servers"
  vpc_id      = module.vpc.vpc_id

  ingress {
    description     = "HTTPS from load balancer"
    from_port       = 443
    to_port         = 443
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    description = "Allow all outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(local.common_tags, {
    Name = "\${var.environment}-web-sg"
  })
}

# Outputs for other systems
output "web_server_endpoint" {
  value = module.web_server.endpoint
}

output "database_endpoint" {
  value     = module.database.endpoint
  sensitive = true
}

# Workflow:
# 1. terraform init - Initialize providers
# 2. terraform plan - Preview changes
# 3. Code review the plan output
# 4. terraform apply - Apply changes
# 5. Changes tracked in git history`,
                },
            ],
        },
    ],
};
