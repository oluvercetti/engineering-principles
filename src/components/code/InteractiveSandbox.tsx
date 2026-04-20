import {
  Sandpack,
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
} from '@codesandbox/sandpack-react';
import { cn } from '@/lib/utils';

interface InteractiveSandboxProps {
  files: Record<string, string>;
  activeFile?: string;
  template?: 'react' | 'react-ts' | 'vanilla' | 'vanilla-ts';
  title?: string;
  description?: string;
  className?: string;
  showPreview?: boolean;
}

export function InteractiveSandbox({
  files,
  activeFile,
  template = 'react-ts',
  title,
  description,
  className,
  showPreview = true,
}: InteractiveSandboxProps) {
  return (
    <div className={cn('rounded-lg border border-border overflow-hidden', className)}>
      {/* Header */}
      {(title || description) && (
        <div className="px-4 py-3 bg-muted/50 border-b border-border">
          {title && <h4 className="font-medium text-foreground">{title}</h4>}
          {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
        </div>
      )}

      {/* Sandpack */}
      <div className="sandpack-wrapper">
        {showPreview ? (
          <Sandpack
            template={template}
            files={files}
            options={{
              activeFile,
              showLineNumbers: true,
              showTabs: true,
              editorHeight: 400,
            }}
            theme="dark"
          />
        ) : (
          <SandpackProvider template={template} files={files} theme="dark">
            <SandpackLayout>
              <SandpackCodeEditor
                showLineNumbers
                showTabs
                style={{ height: '400px' }}
              />
            </SandpackLayout>
          </SandpackProvider>
        )}
      </div>
    </div>
  );
}

// Simple wrapper for when you just want code editing without preview
export function CodeEditor({
  files,
  template = 'react-ts',
  className,
}: Omit<InteractiveSandboxProps, 'showPreview' | 'title' | 'description' | 'activeFile'>) {
  return (
    <div className={cn('rounded-lg border border-border overflow-hidden', className)}>
      <SandpackProvider template={template} files={files} theme="dark">
        <SandpackLayout>
          <SandpackCodeEditor
            showLineNumbers
            showTabs
            style={{ height: '350px' }}
          />
          <SandpackPreview style={{ height: '350px' }} />
        </SandpackLayout>
      </SandpackProvider>
    </div>
  );
}
