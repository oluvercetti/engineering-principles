import { NavLink, useLocation } from 'react-router-dom';
import {
  Blocks,
  Shield,
  Zap,
  Puzzle,
  Layers,
  TestTube,
  Globe,
  Monitor,
  Database,
  Server,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Topic } from '@/types';

const topicIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  solid: Blocks,
  security: Shield,
  performance: Zap,
  patterns: Puzzle,
  architecture: Layers,
  testing: TestTube,
  api: Globe,
  frontend: Monitor,
  database: Database,
  devops: Server,
};

const topicColors: Record<string, string> = {
  solid: 'text-blue-500',
  security: 'text-red-500',
  performance: 'text-green-500',
  patterns: 'text-purple-500',
  architecture: 'text-amber-500',
  testing: 'text-cyan-500',
  api: 'text-pink-500',
  frontend: 'text-indigo-500',
  database: 'text-orange-500',
  devops: 'text-teal-500',
};

interface SidebarProps {
  topics: Topic[];
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ topics, isOpen, onClose }: SidebarProps) {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-14 z-40 h-[calc(100vh-3.5rem)] w-72 border-r border-border bg-background',
          'transition-transform duration-200 ease-in-out lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <nav className="h-full overflow-y-auto p-4">
          <div className="space-y-6">
            {topics.map((topic) => {
              const Icon = topicIcons[topic.id] || Blocks;
              const colorClass = topicColors[topic.id] || 'text-foreground';
              const isTopicActive = location.pathname.startsWith(`/${topic.id}`);

              return (
                <div key={topic.id}>
                  {/* Topic header */}
                  <NavLink
                    to={`/${topic.id}`}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 px-2 py-1.5 rounded-md text-sm font-medium',
                        'hover:bg-muted transition-colors',
                        isActive && 'bg-muted'
                      )
                    }
                    onClick={onClose}
                  >
                    <Icon className={cn('h-4 w-4', colorClass)} />
                    <span>{topic.shortTitle}</span>
                  </NavLink>

                  {/* Principles list (expanded when topic is active) */}
                  {isTopicActive && topic.principles.length > 0 && (
                    <div className="mt-1 ml-4 pl-2 border-l border-border space-y-1">
                      {topic.principles.map((principle) => (
                        <NavLink
                          key={principle.id}
                          to={`/${topic.id}/${principle.id}`}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-1 px-2 py-1 rounded-md text-sm',
                              'hover:bg-muted transition-colors text-muted-foreground',
                              isActive && 'bg-muted text-foreground font-medium'
                            )
                          }
                          onClick={onClose}
                        >
                          <ChevronRight className="h-3 w-3" />
                          <span className="truncate">{principle.shortTitle}</span>
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>
      </aside>
    </>
  );
}
