import type { Topic } from '@/types';

export const performanceTopic: Topic = {
  id: 'performance',
  title: 'Web Performance Optimization',
  shortTitle: 'Performance',
  description:
    'Techniques and patterns to optimize web application performance, improve Core Web Vitals, and deliver fast user experiences.',
  icon: 'Zap',
  color: 'green',
  principles: [
    {
      id: 'core-web-vitals',
      title: 'Core Web Vitals',
      shortTitle: 'Core Web Vitals',
      description:
        'Google\'s metrics for measuring user experience: Largest Contentful Paint (LCP), Interaction to Next Paint (INP), and Cumulative Layout Shift (CLS).',
      keyPoints: [
        'LCP (Largest Contentful Paint): < 2.5s - How fast main content loads',
        'INP (Interaction to Next Paint): < 200ms - How responsive the page is',
        'CLS (Cumulative Layout Shift): < 0.1 - Visual stability',
        'These metrics directly impact SEO rankings',
        'Measure in field data (real users), not just lab data',
      ],
      examples: [
        {
          title: 'Measuring Core Web Vitals',
          language: 'typescript',
          isGood: true,
          description: 'Using web-vitals library to track performance',
          code: `import { onLCP, onINP, onCLS, onFCP, onTTFB } from 'web-vitals';

// Send metrics to your analytics
function sendToAnalytics(metric: { name: string; value: number; id: string }) {
  const body = JSON.stringify({
    name: metric.name,
    value: metric.value,
    id: metric.id,
    page: window.location.pathname,
  });

  // Use sendBeacon for reliability
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/analytics', body);
  } else {
    fetch('/analytics', { body, method: 'POST', keepalive: true });
  }
}

// Track all Core Web Vitals
onLCP(sendToAnalytics);   // Largest Contentful Paint
onINP(sendToAnalytics);   // Interaction to Next Paint
onCLS(sendToAnalytics);   // Cumulative Layout Shift
onFCP(sendToAnalytics);   // First Contentful Paint
onTTFB(sendToAnalytics);  // Time to First Byte

// Performance budget thresholds
const THRESHOLDS = {
  LCP: 2500,   // 2.5 seconds
  INP: 200,    // 200 milliseconds
  CLS: 0.1,    // 0.1 score
  FCP: 1800,   // 1.8 seconds
  TTFB: 800,   // 800 milliseconds
};

function checkThreshold(metric: { name: string; value: number }) {
  const threshold = THRESHOLDS[metric.name as keyof typeof THRESHOLDS];
  if (metric.value > threshold) {
    console.warn(\`\${metric.name} exceeded threshold: \${metric.value} > \${threshold}\`);
  }
}`,
        },
        {
          title: 'Improving LCP',
          language: 'typescript',
          isGood: true,
          description: 'Techniques to optimize Largest Contentful Paint',
          code: `// Preload critical resources in HTML
// <link rel="preload" href="/hero-image.webp" as="image" fetchpriority="high">
// <link rel="preload" href="/critical.css" as="style">

// Optimize images with Next.js Image component
import Image from 'next/image';

function HeroSection() {
  return (
    <Image
      src="/hero-image.webp"
      alt="Hero"
      width={1200}
      height={600}
      priority // Preloads and disables lazy loading
      fetchPriority="high"
      sizes="100vw"
    />
  );
}

// Server-side: Optimize TTFB with caching
app.get('/api/data', async (req, res) => {
  // Check cache first
  const cached = await redis.get('data-cache');
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.json(JSON.parse(cached));
  }

  const data = await expensiveOperation();
  await redis.setex('data-cache', 300, JSON.stringify(data));
  res.json(data);
});

// Inline critical CSS to avoid render-blocking
// In your build process, extract and inline above-the-fold CSS
const criticalCSS = \`
  .hero { ... }
  .header { ... }
\`;

// <style>{criticalCSS}</style>
// <link rel="preload" href="/main.css" as="style" onload="this.rel='stylesheet'">`,
        },
      ],
    },
    {
      id: 'code-splitting',
      title: 'Code Splitting & Lazy Loading',
      shortTitle: 'Code Splitting',
      description:
        'Split your JavaScript bundle into smaller chunks that load on demand, reducing initial bundle size and improving load times.',
      keyPoints: [
        'Split code by route/page for SPAs',
        'Lazy load components that aren\'t immediately visible',
        'Prefetch likely next navigations',
        'Use dynamic imports for heavy libraries',
        'Monitor bundle size with bundle analyzers',
      ],
      examples: [
        {
          title: 'Inefficient - Loading everything upfront',
          language: 'typescript',
          isGood: false,
          description: 'Importing heavy components directly increases initial bundle',
          code: `// BAD: All components loaded in main bundle
import { HeavyChartLibrary } from 'chart-library'; // 500KB
import { PDFGenerator } from 'pdf-lib';            // 300KB
import { VideoPlayer } from 'video-player';        // 400KB
import { AdminDashboard } from './AdminDashboard'; // Only for admins

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/charts" element={<HeavyChartLibrary />} />
      <Route path="/reports" element={<PDFGenerator />} />
      <Route path="/videos" element={<VideoPlayer />} />
      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  );
}

// Result: 1.2MB+ initial bundle
// User visiting homepage downloads everything`,
        },
        {
          title: 'Efficient - Lazy loading and code splitting',
          language: 'typescript',
          isGood: true,
          description: 'Load components only when needed',
          code: `import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';

// Lazy load heavy components
const Charts = lazy(() => import('./pages/Charts'));
const Reports = lazy(() => import('./pages/Reports'));
const Videos = lazy(() => import('./pages/Videos'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

// Loading fallback component
function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  );
}

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/charts" element={<Charts />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/videos" element={<Videos />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </Suspense>
  );
}

// Prefetch on hover for instant navigation
function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  const prefetch = () => {
    // Trigger the lazy import
    if (to === '/charts') import('./pages/Charts');
    if (to === '/reports') import('./pages/Reports');
  };

  return (
    <Link to={to} onMouseEnter={prefetch}>
      {children}
    </Link>
  );
}

// Dynamic import for libraries used conditionally
async function generatePDF(data: ReportData) {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  // ... generate PDF
}`,
        },
      ],
    },
    {
      id: 'image-optimization',
      title: 'Image Optimization',
      shortTitle: 'Image Optimization',
      description:
        'Images often account for most downloaded bytes. Optimize formats, sizes, and loading strategies to dramatically improve performance.',
      keyPoints: [
        'Use modern formats: WebP, AVIF (with fallbacks)',
        'Serve responsive images with srcset',
        'Lazy load images below the fold',
        'Use width/height attributes to prevent CLS',
        'Consider CDN with automatic optimization',
      ],
      examples: [
        {
          title: 'Unoptimized images',
          language: 'html',
          isGood: false,
          description: 'Common image performance mistakes',
          code: `<!-- BAD: No dimensions, no lazy loading, wrong format -->
<img src="/photo.png" alt="Photo">
<!-- Problems:
  - PNG is 2MB, could be 200KB as WebP
  - No dimensions causes layout shift (CLS)
  - Loads immediately even if below the fold
  - Same large image on mobile and desktop
-->

<!-- BAD: Inline base64 for large images -->
<img src="data:image/png;base64,..." alt="Large image">
<!-- Increases HTML size, not cacheable -->

<!-- BAD: No srcset for responsive images -->
<img src="/hero-2000px.jpg" alt="Hero">
<!-- Mobile users download 2000px image unnecessarily -->`,
        },
        {
          title: 'Optimized images',
          language: 'tsx',
          isGood: true,
          description: 'Proper image optimization techniques',
          code: `// React component with optimized images
function OptimizedImage({
  src,
  alt,
  width,
  height,
  priority = false,
}: ImageProps) {
  return (
    <picture>
      {/* Modern format with fallback */}
      <source
        type="image/avif"
        srcSet={\`
          \${src}?w=400&format=avif 400w,
          \${src}?w=800&format=avif 800w,
          \${src}?w=1200&format=avif 1200w
        \`}
        sizes="(max-width: 600px) 400px, (max-width: 1200px) 800px, 1200px"
      />
      <source
        type="image/webp"
        srcSet={\`
          \${src}?w=400&format=webp 400w,
          \${src}?w=800&format=webp 800w,
          \${src}?w=1200&format=webp 1200w
        \`}
        sizes="(max-width: 600px) 400px, (max-width: 1200px) 800px, 1200px"
      />
      <img
        src={\`\${src}?w=800\`}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        style={{ aspectRatio: \`\${width}/\${height}\` }}
      />
    </picture>
  );
}

// Usage
<OptimizedImage
  src="/images/hero.jpg"
  alt="Hero image"
  width={1200}
  height={600}
  priority // For above-the-fold images
/>

// For background images, use CSS with image-set
const styles = {
  hero: {
    backgroundImage: \`
      image-set(
        url('/hero.avif') type('image/avif'),
        url('/hero.webp') type('image/webp'),
        url('/hero.jpg') type('image/jpeg')
      )
    \`,
  },
};`,
        },
      ],
    },
    {
      id: 'caching',
      title: 'Caching Strategies',
      shortTitle: 'Caching',
      description:
        'Effective caching reduces server load and dramatically improves repeat visit performance. Understand browser cache, CDN, and application-level caching.',
      keyPoints: [
        'Static assets: Long cache + content hash in filename',
        'API responses: Cache-Control with appropriate max-age',
        'Use stale-while-revalidate for balance of freshness and speed',
        'Service workers for offline-first and runtime caching',
        'CDN caching for global distribution',
      ],
      examples: [
        {
          title: 'Comprehensive caching strategy',
          language: 'typescript',
          isGood: true,
          description: 'HTTP caching headers for different resource types',
          code: `import express from 'express';

const app = express();

// Static assets with content hash - cache forever
app.use('/assets', express.static('dist/assets', {
  maxAge: '1y',
  immutable: true,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  },
}));

// HTML - no cache, always fetch fresh
app.get('*.html', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  next();
});

// API responses - short cache with revalidation
app.get('/api/products', async (req, res) => {
  const products = await getProducts();
  
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.setHeader('ETag', generateETag(products));
  res.json(products);
});

// Private data - cache only for the user
app.get('/api/profile', auth, async (req, res) => {
  const profile = await getProfile(req.userId);
  
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.json(profile);
});

// Vite config for content-hashed assets
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        // Content hash in filename
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});`,
        },
        {
          title: 'Service Worker caching',
          language: 'typescript',
          isGood: true,
          description: 'Runtime caching with service workers',
          code: `// service-worker.ts
import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { 
  CacheFirst, 
  NetworkFirst, 
  StaleWhileRevalidate 
} from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

// Precache app shell (build-time)
precacheAndRoute(self.__WB_MANIFEST);

// Images: Cache-first (fast, update in background)
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'images',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
      }),
    ],
  })
);

// API calls: Network-first (fresh data preferred)
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkFirst({
    cacheName: 'api-cache',
    networkTimeoutSeconds: 3,
    plugins: [
      new ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 5 * 60, // 5 minutes
      }),
    ],
  })
);

// Fonts: Cache-first (rarely change)
registerRoute(
  ({ request }) => request.destination === 'font',
  new CacheFirst({
    cacheName: 'fonts',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
      }),
    ],
  })
);`,
        },
      ],
    },
    {
      id: 'bundle-optimization',
      title: 'Bundle Size Optimization',
      shortTitle: 'Bundle Size',
      description:
        'Minimize JavaScript bundle size through tree shaking, avoiding bloated dependencies, and strategic code organization.',
      keyPoints: [
        'Analyze bundle with tools like webpack-bundle-analyzer',
        'Tree shake unused code (use ES modules)',
        'Replace heavy libraries with lighter alternatives',
        'Use dynamic imports for conditional features',
        'Set and enforce bundle size budgets',
      ],
      examples: [
        {
          title: 'Bloated bundle practices',
          language: 'typescript',
          isGood: false,
          description: 'Common mistakes that inflate bundle size',
          code: `// BAD: Importing entire library
import _ from 'lodash';           // 70KB
const result = _.get(obj, 'path');

import moment from 'moment';      // 67KB
const date = moment().format();

import * as Icons from 'lucide-react'; // All icons!
<Icons.Home />

// BAD: Not tree-shakeable barrel exports
// utils/index.ts
export * from './dateUtils';      // All functions included
export * from './stringUtils';
export * from './arrayUtils';

// BAD: Development dependencies in production
import { inspect } from 'util';   // Node.js util in browser

// BAD: Duplicate dependencies
// package.json has both moment and dayjs
// Different versions of the same library`,
        },
        {
          title: 'Optimized bundle practices',
          language: 'typescript',
          isGood: true,
          description: 'Techniques to minimize bundle size',
          code: `// GOOD: Import only what you need
import get from 'lodash/get';     // 2KB instead of 70KB

// GOOD: Use lighter alternatives
import { format } from 'date-fns'; // 2KB vs moment's 67KB
const date = format(new Date(), 'yyyy-MM-dd');

// GOOD: Named imports for tree shaking
import { Home, Settings } from 'lucide-react';

// GOOD: Specific imports in barrel files
// utils/index.ts
export { formatDate } from './dateUtils';
export { capitalize } from './stringUtils';

// Or use direct imports
import { formatDate } from '@/utils/dateUtils';

// vite.config.ts - Bundle analysis
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    visualizer({
      filename: 'dist/stats.html',
      gzipSize: true,
      brotliSize: true,
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Split vendor chunks strategically
          'react-vendor': ['react', 'react-dom'],
          'router': ['react-router-dom'],
        },
      },
    },
  },
});

// package.json - Size budgets
{
  "bundlesize": [
    {
      "path": "./dist/assets/*.js",
      "maxSize": "150 kB"
    },
    {
      "path": "./dist/assets/*.css",
      "maxSize": "20 kB"
    }
  ]
}`,
        },
      ],
    },
  ],
};
