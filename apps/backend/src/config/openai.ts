/**
 * OpenAI client initialization.
 * Used for AI-powered influencer matching and media kit generation.
 */

import OpenAI from 'openai';
import { env } from './env';

export const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

export const AI_MODEL = env.OPENAI_MODEL;
