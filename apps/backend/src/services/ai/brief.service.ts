import { openai } from '../../config/openai';
import { createAppError } from '../../middleware/errorHandler';
import { logger } from '../../utils/logger';

interface CampaignDraft {
  title: string;
  description: string;
  niche_targets: string[];
  deliverables?: string[];
  dos_and_donts?: string;
  target_audience?: string[];
}

export const aiBriefService = {
  /**
   * Generates a polished, professional PR-style campaign brief from rough drafter inputs.
   */
  async generateCampaignBrief(rawInput: CampaignDraft): Promise<string> {
    try {
      const systemPrompt = `You are an expert influencer marketing strategist and copywriter.
Write a compelling, clear campaign brief that will attract high-quality micro-influencers. 
Be specific about content expectations but leave creative freedom. Write in a friendly, professional tone.
Target length: 400-600 words.

Structure guidelines:
- Hook & Brand Story: A catchy opening and short intro to the product/brand
- What We're Looking For: Explain the specific ask, referencing the niche targets and audience
- Creative Direction: Detail the deliverables and do's/dont's clearly, but keep it inspiring
- Success Metrics: A brief sign-off about what success looks like

DO NOT USE MARKDOWN HEADINGS like # or ##. Use bolding for emphasis.`;

      const userContent = `Campaign Title: ${rawInput.title}
Rough Description: ${rawInput.description}
Niches: ${rawInput.niche_targets.join(', ')}
${rawInput.deliverables ? `Deliverables: ${rawInput.deliverables.join(', ')}` : ''}
${rawInput.dos_and_donts ? `Do's and Don'ts: ${rawInput.dos_and_donts}` : ''}
${rawInput.target_audience ? `Target Audience: ${rawInput.target_audience.join(', ')}` : ''}`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        temperature: 0.7,
      });

      const generatedText = response.choices[0]?.message?.content;
      if (!generatedText) {
        throw new Error('Empty AI response');
      }

      return generatedText;
    } catch (error) {
      logger.error('generateCampaignBrief error', { error });
      throw createAppError('Failed to generate AI campaign brief', 500);
    }
  }
};
