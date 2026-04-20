import { useEffect, useState } from 'react';
import { codeToHtml } from 'shiki';
import { Check, Copy, ThumbsUp, ThumbsDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  description?: string;
  isGood?: boolean; // true = good practice, false = bad practice
  showLineNumbers?: boolean;
  className?: string;
}

export function CodeBlock({
  code,
  language = 'typescript',
  title,
  description,
  isGood,
  showLineNumbers = true,
  className,
}: CodeBlockProps) {
  const [html, setHtml] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const highlight = async () => {
      try {
        const highlighted = await codeToHtml(code.trim(), {
          lang: language,
          theme: 'github-dark',
        });
        setHtml(highlighted);
      } catch {
        // Fallback for unsupported languages
        setHtml(`<pre><code>${code}</code></pre>`);
      } finally {
        setIsLoading(false);
      }
    };
    highlight();
  }, [code, language]);

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(code.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        'rounded-lg border overflow-hidden',
        isGood === true && 'border-green-500/50',
        isGood === false && 'border-red-500/50',
        isGood === undefined && 'border-border',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b border-border">
        <div className="flex items-center gap-2">
          {isGood !== undefined && (
            <span
              className={cn(
                'flex items-center gap-1 text-xs font-medium',
                isGood ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              )}
            >
              {isGood ? <ThumbsUp className="h-3 w-3" /> : <ThumbsDown className="h-3 w-3" />}
              {isGood ? 'Good' : 'Bad'}
            </span>
          )}
          {title && <span className="text-sm font-medium text-foreground">{title}</span>}
          <Badge variant="secondary" className="text-xs">
            {language}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={copyToClipboard}
          title="Copy code"
        >
          {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>

      {/* Description */}
      {description && (
        <div className="px-4 py-2 bg-muted/30 border-b border-border">
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      )}

      {/* Code */}
      <div
        className={cn(
          'overflow-x-auto text-sm',
          '[&_pre]:p-4 [&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:whitespace-pre',
          '[&_pre]:bg-[#0d1117]',
          '[&_code]:font-mono [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit',
          '[&_.shiki]:bg-[#0d1117]'
        )}
      >
        {isLoading ? (
          <div className="p-4 text-muted-foreground">Loading...</div>
        ) : (
          <div dangerouslySetInnerHTML={{ __html: html }} />
        )}
      </div>
    </div>
  );
}
