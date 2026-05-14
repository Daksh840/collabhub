/**
 * AI service — OpenAI integration for influencer matching, media kit generation,
 * and campaign template suggestions. Uses gpt-3.5-turbo by default for cost control.
 */

import { openai, AI_MODEL } from '../config/openai';
import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

export const aiService = {
  /**
   * Helper to ensure brand user is calling and get their campaign
   */
  async _getBrandCampaign(campaignId: string, userId: string) {
    const { data: brand } = await supabaseAdmin.from('brands').select('id').eq('user_id', userId).single();
    if (!brand) throw createAppError('Only brands can perform this action', 403);

    const { data: campaign, error } = await supabaseAdmin
      .from('campaigns')
      .select('*')
      .eq('id', campaignId)
      .eq('brand_id', brand.id)
      .single();

    if (error || !campaign) throw createAppError('Campaign not found', 404);
    return campaign;
  },

  /**
   * Helper to ensure influencer user is calling
   */
  async _getInfluencerProfile(userId: string) {
    const { data: influencer, error } = await supabaseAdmin
      .from('influencers')
      .select('*, user:users(first_name, last_name)')
      .eq('user_id', userId)
      .single();

    if (error || !influencer) throw createAppError('Only influencers can perform this action', 403);
    return influencer;
  },

  /**
   * Match an active campaign to potential influencers using embeddings or GPT-4o analysis
   */
  async matchInfluencersToCampaign(campaignId: string, userId: string, limit: number = 10) {
    const campaign = await this._getBrandCampaign(campaignId, userId);

    // 1. Fetch available influencers (in real prod, use pgvector for similarity search)
    // For this MVP, we fetch a batch and score them via GPT
    const { data: influencers } = await supabaseAdmin
      .from('influencers')
      .select('id, bio, categories, follower_count, platforms, user:users(first_name, last_name, avatar_url)')
      .limit(50); // Fetch top 50 to score

    if (!influencers || influencers.length === 0) return [];

    // 2. Format data for the prompt
    const campaignDetails = `
      Title: ${campaign.title}
      Description: ${campaign.description}
      Requirements: ${campaign.requirements.join(', ')}
      Target Platforms: ${campaign.platforms.join(', ')}
      Budget: $${campaign.budget}
    `;

    const influencerList = influencers.map((inf: any) => 
      `ID: ${inf.id}
       Name: ${inf.user.first_name} ${inf.user.last_name}
       Bio: ${inf.bio}
       Followers: ${inf.follower_count}
       Categories: ${inf.categories?.join(', ')}
       Platforms: ${inf.platforms?.join(', ')}`
    ).join('\n\n');

    // 3. Score using GPT-4o JSON mode
    const response = await openai.chat.completions.create({
      model: AI_MODEL,
      messages: [
        {
          role: "system",
          content: "You are an expert influencer marketing AI. Score the provided influencers against the campaign from 0-100 based on relevance, platform match, and category alignment. Return ONLY a JSON array of objects with 'id', 'score', and 'reasoning' keys. Sort by highest score."
        },
        {
          role: "user",
          content: `Campaign:\n${campaignDetails}\n\nInfluencers to score:\n${influencerList}`
        }
      ],
      response_format: { type: "json_object" }, // Ensures valid JSON parsing
    });

    try {
      // The prompt asks for an array but JSON mode requires an object wrapper
      // Assuming GPT returns { "matches": [ { id, score, reasoning } ] }
      const content = JSON.parse(response.choices?.[0]?.message?.content || '{"matches":[]}');
      const scoredMatches = content.matches || content;

      // Filter, sort, map back to DB objects, and limit
      const topMatches = scoredMatches
        .filter((sm: any) => sm.score > 60) // Only relevant ones
        .sort((a: any, b: any) => b.score - a.score)
        .slice(0, limit)
        .map((sm: any) => {
          const dbData = influencers.find((i: any) => i.id === sm.id);
          return {
            ...dbData,
            matchScore: sm.score,
            matchReason: sm.reasoning
          };
        });

      return topMatches;

    } catch (err) {
      logger.error('Failed to parse GPT response', { error: err });
      // Fallback: return unscored list
      return influencers.slice(0, limit);
    }
  },

  /**
   * Generate a professional media kit summary for an influencer
   */
  async generateMediaKit(userId: string) {
    const influencer = await this._getInfluencerProfile(userId);

    const profileData = `
      Name: ${influencer.user.first_name} ${influencer.user.last_name}
      Bio: ${influencer.bio || 'Not provided'}
      Followers: ${influencer.follower_count || 0}
      Platforms: ${influencer.platforms?.join(', ') || 'Various'}
      Categories: ${influencer.categories?.join(', ') || 'Lifestyle'}
      Tier: ${influencer.tier}
    `;

    const response = await openai.chat.completions.create({
      model: AI_MODEL,
      messages: [
        {
          role: "system",
          content: "You are a professional PR agent creating a short, punchy 3-paragraph media kit pitch for a creator. Highlight their strengths and value to brands. Use Markdown formatting. Return a JSON object with a 'pitch' string."
        },
        { role: "user", content: profileData }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices?.[0]?.message?.content || '{"pitch": ""}');
    
    // Save generated pitch to profile
    if (result.pitch) {
       await supabaseAdmin.from('influencers').update({ ai_media_kit: result.pitch }).eq('id', influencer.id);
    }

    return result.pitch;
  },

  /**
   * Suggest a campaign template for a brand based on product description
   */
  async suggestCampaignTemplate(userId: string, productDescription: string, budget: number, goals?: string) {
    const { data: brand } = await supabaseAdmin.from('brands').select('id, industry').eq('user_id', userId).single();
    if (!brand) throw createAppError('Only brands can perform this action', 403);

    const promptStr = `
      Product: ${productDescription}
      Industry: ${brand.industry || 'General'}
      Budget: $${budget}
      Goals: ${goals || 'Brand awareness and sales'}
    `;

    const response = await openai.chat.completions.create({
      model: AI_MODEL,
      messages: [
        {
          role: "system",
          content: "You are an expert campaign manager. Based on the product and budget, suggest a highly effective micro-influencer campaign. Output JSON: { title: string, description: string, deliverables: string[], recommendedPlatforms: string[], targetAudiences: string[] }"
        },
        { role: "user", content: promptStr }
      ],
      response_format: { type: "json_object" },
    });

    return JSON.parse(response.choices?.[0]?.message?.content || '{}');
  }
};
