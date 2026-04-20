import { Link } from 'react-router-dom';
import {
  Blocks,
  Shield,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { topics } from '@/content';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  solid: Blocks,
  security: Shield,
  performance: Zap,
};

const colorMap: Record<string, string> = {
  solid: 'text-blue-500 bg-blue-500/10',
  security: 'text-red-500 bg-red-500/10',
  performance: 'text-green-500 bg-green-500/10',
};

export function HomePage() {
  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Engineering Principles
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          A comprehensive reference for frontend and backend engineering best practices.
          Learn SOLID principles, web security, performance optimization, and more with
          practical code examples.
        </p>
      </div>

      {/* Topic Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => {
          const Icon = iconMap[topic.id] || Blocks;
          const colorClass = colorMap[topic.id] || 'text-foreground bg-muted';

          return (
            <Link key={topic.id} to={`/${topic.id}`}>
              <Card className="h-full transition-colors hover:border-foreground/20">
                <CardHeader>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colorClass}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <CardTitle className="mt-4">{topic.title}</CardTitle>
                  <CardDescription>{topic.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {topic.principles.length} principles
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Coming Soon */}
      <div className="border border-dashed border-border rounded-lg p-6 text-center">
        <h2 className="text-lg font-semibold mb-2">More Topics Coming Soon</h2>
        <p className="text-sm text-muted-foreground">
          Design Patterns, Clean Architecture, API Design, Testing Strategies,
          Frontend Patterns, Database Fundamentals, DevOps Essentials
        </p>
      </div>
    </div>
  );
}
