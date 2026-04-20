import { useParams, Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getTopicById } from '@/content';

export function TopicPage() {
  const { topicId } = useParams<{ topicId: string }>();
  const topic = topicId ? getTopicById(topicId) : undefined;

  if (!topic) {
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold">Topic Not Found</h1>
        <p className="text-muted-foreground mt-2">
          The topic you're looking for doesn't exist.
        </p>
        <Link to="/" className="text-primary hover:underline mt-4 inline-block">
          Go back home
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <Link
        to="/"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4 mr-1" />
        Back to all topics
      </Link>

      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-sm">
            {topic.principles.length} principles
          </Badge>
        </div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{topic.title}</h1>
        <p className="text-lg text-muted-foreground">{topic.description}</p>
      </div>

      {/* Principles List */}
      <div className="space-y-4">
        {topic.principles.map((principle, index) => (
          <Link key={principle.id} to={`/${topic.id}/${principle.id}`}>
            <Card className="transition-colors hover:border-foreground/20">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-medium">
                      {index + 1}
                    </span>
                    <div>
                      <CardTitle className="text-lg">{principle.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {principle.description.slice(0, 120)}...
                      </CardDescription>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-1" />
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex flex-wrap gap-2">
                  {principle.keyPoints.slice(0, 3).map((point, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {point.length > 30 ? point.slice(0, 30) + '...' : point}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
