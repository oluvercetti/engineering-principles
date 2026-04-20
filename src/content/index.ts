import { solidTopic } from './solid';
import { securityTopic } from './security';
import { performanceTopic } from './performance';
import { patternsTopic } from './patterns';
import { architectureTopic } from './architecture';
import { apiTopic } from './api';
import { testingTopic } from './testing';
import { frontendTopic } from './frontend';
import { databaseTopic } from './database';
import { devopsTopic } from './devops';
import type { Topic } from '@/types';

export const topics: Topic[] = [
    solidTopic,
    patternsTopic,
    architectureTopic,
    apiTopic,
    securityTopic,
    performanceTopic,
    testingTopic,
    frontendTopic,
    databaseTopic,
    devopsTopic,
];

export function getTopicById(id: string): Topic | undefined {
    return topics.find((topic) => topic.id === id);
}

export function getPrincipleById(topicId: string, principleId: string) {
    const topic = getTopicById(topicId);
    return topic?.principles.find((p) => p.id === principleId);
}

export {
    solidTopic,
    securityTopic,
    performanceTopic,
    patternsTopic,
    architectureTopic,
    apiTopic,
    testingTopic,
    frontendTopic,
    databaseTopic,
    devopsTopic,
};
