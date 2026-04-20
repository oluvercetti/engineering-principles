export type TopicId = 'solid' | 'security' | 'performance' | 'patterns' | 'architecture' | 'testing' | 'api' | 'frontend' | 'database' | 'devops';

export interface CodeExample {
    title: string;
    language: 'typescript' | 'javascript' | 'tsx' | 'jsx' | 'css' | 'html' | 'sql' | 'bash';
    code: string;
    description?: string;
    isGood?: boolean; // true = good practice, false = bad practice, undefined = neutral
}

export interface Principle {
    id: string;
    title: string;
    shortTitle: string;
    description: string;
    keyPoints: string[];
    examples: CodeExample[];
    interactiveExample?: {
        files: Record<string, string>;
        activeFile?: string;
    };
    relatedPrinciples?: string[];
    references?: { title: string; url: string }[];
}

export interface Topic {
    id: TopicId;
    title: string;
    shortTitle: string;
    description: string;
    icon: string;
    color: string;
    principles: Principle[];
}

export interface ContentSection {
    topics: Topic[];
}
