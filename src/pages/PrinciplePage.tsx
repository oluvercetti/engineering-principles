import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CodeBlock } from '@/components/code/CodeBlock';
import { getTopicById, getPrincipleById } from '@/content';

export function PrinciplePage() {
  const { topicId, principleId } = useParams<{ topicId: string; principleId: string }>();
  const topic = topicId ? getTopicById(topicId) : undefined;
  const principle = topicId && principleId ? getPrincipleById(topicId, principleId) : undefined;

  if (!topic || !principle) {
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold">Principle Not Found</h1>
        <p className="text-muted-foreground mt-2">
          The principle you're looking for doesn't exist.
        </p>
        <Link to="/" className="text-primary hover:underline mt-4 inline-block">
          Go back home
        </Link>
      </div>
    );
  }

  // Find prev/next principles for navigation
  const currentIndex = topic.principles.findIndex((p) => p.id === principleId);
  const prevPrinciple = currentIndex > 0 ? topic.principles[currentIndex - 1] : null;
  const nextPrinciple =
    currentIndex < topic.principles.length - 1 ? topic.principles[currentIndex + 1] : null;

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <Link
        to={`/${topicId}`}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4 mr-1" />
        Back to {topic.shortTitle}
      </Link>

      {/* Header */}
      <div className="space-y-4">
        <Badge variant="secondary">{topic.shortTitle}</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{principle.title}</h1>
        <p className="text-lg text-muted-foreground">{principle.description}</p>
      </div>

      {/* Key Points */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Lightbulb className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold mb-3">Key Points</h3>
              <ul className="space-y-2">
                {principle.keyPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-muted-foreground">•</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Code Examples */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold">Code Examples</h2>
        {principle.examples.map((example, i) => (
          <CodeBlock
            key={i}
            code={example.code}
            language={example.language}
            title={example.title}
            description={example.description}
            isGood={example.isGood}
          />
        ))}
      </div>

      {/* Related Principles */}
      {principle.relatedPrinciples && principle.relatedPrinciples.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Related Principles</h3>
          <div className="flex flex-wrap gap-2">
            {principle.relatedPrinciples.map((relatedId) => (
              <Link key={relatedId} to={`/${topicId}/${relatedId}`}>
                <Badge variant="outline" className="cursor-pointer hover:bg-muted">
                  {relatedId}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* References */}
      {principle.references && principle.references.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">References</h3>
          <ul className="space-y-2">
            {principle.references.map((ref, i) => (
              <li key={i}>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {ref.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-8 border-t border-border">
        {prevPrinciple ? (
          <Link
            to={`/${topicId}/${prevPrinciple.id}`}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            <div className="text-right">
              <div className="text-xs">Previous</div>
              <div className="font-medium">{prevPrinciple.shortTitle}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextPrinciple ? (
          <Link
            to={`/${topicId}/${nextPrinciple.id}`}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <div>
              <div className="text-xs">Next</div>
              <div className="font-medium">{nextPrinciple.shortTitle}</div>
            </div>
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
}
