import { supabaseAdmin } from '../../config/supabase';
import { openai } from '../../config/openai';
import { redis } from '../../config/redis';
import { createAppError } from '../../middleware/errorHandler';
import { logger } from '../../utils/logger';

export interface FactorScores {
  niche: number;      // 30%
  audience: number;   // 25%
  platform: number;   // 20%
  follower: number;   // 15%
  budget: number;     // 7%
  historical: number; // 3%
}

export interface MatchResult {
  influencerId: string;
  campaignId: string;
  score: number;
  breakdown: FactorScores;
  explanation?: string;
}

export interface RankedInfluencer {
  influencer: any;
  matchScore: number;
}

export interface RankedCampaign {
  campaign: any;
  matchScore: number;
}

const CACHE_TTL = 3600; // 1 hour

export const matchingService = {
  
  /**
   * Generates a 1536-dimensional embedding using text-embedding-ada-002
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      // Clean and truncate text to prevent token limit issues
      const cleanText = text.replace(/\\n/g, ' ').slice(0, 8000);
      const response = await openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: cleanText,
      });
      return response.data[0]?.embedding || [];
    } catch (error) {
      logger.error('generateEmbedding error', { error });
      throw createAppError('Failed to generate embeddings', 500);
    }
  },

  /**
   * Recomputes an influencer's embedding and stores it in pgvector
   */
  async updateInfluencerEmbedding(influencerId: string): Promise<void> {
    const { data: profile } = await supabaseAdmin
      .from('influencer_profiles')
      .select('bio, niche, content_types, target_countries')
      .eq('id', influencerId)
      .single();

    if (!profile) return;

    const components = [
      profile.bio || '',
      ...(profile.niche || []),
      ...(profile.content_types || []),
      ...(profile.target_countries || []),
    ];
    
    // Minimal valid text check
    const rawText = components.filter(Boolean).join(' ');
    if (rawText.length < 10) return;

    const embedding = await this.generateEmbedding(rawText);

    await supabaseAdmin
      .from('influencer_profiles')
      .update({ ai_embedding: embedding })
      .eq('id', influencerId);
  },

  /**
   * Recomputes a campaign's embedding and stores it in pgvector
   */
  async updateCampaignEmbedding(campaignId: string): Promise<void> {
    const { data: campaign } = await supabaseAdmin
      .from('campaigns')
      .select('title, description, niche_targets, deliverables')
      .eq('id', campaignId)
      .single();

    if (!campaign) return;

    const components = [
      campaign.title,
      campaign.description,
      ...(campaign.niche_targets || []),
      ...(campaign.deliverables || []),
    ];

    const rawText = components.filter(Boolean).join(' ');
    if (rawText.length < 10) return;

    const embedding = await this.generateEmbedding(rawText);

    await supabaseAdmin
      .from('campaigns')
      .update({ ai_embedding: embedding })
      .eq('id', campaignId);
  },

  /**
   * Calculates a 1.0 to 0.0 fit score using the 6-factor model.
   * If pre-fetched profiles are passed, it avoids DB calls.
   */
  async calculateMatchScore(
    influencerId: string, 
    campaignId: string,
    prefetchedData?: { influencer?: any; campaign?: any }
  ): Promise<MatchResult> {
    
    let influencer = prefetchedData?.influencer;
    let campaign = prefetchedData?.campaign;

    if (!influencer) {
      const { data } = await supabaseAdmin.from('influencer_profiles').select('*').eq('id', influencerId).single();
      influencer = data;
    }
    if (!campaign) {
      const { data } = await supabaseAdmin.from('campaigns').select('*').eq('id', campaignId).single();
      campaign = data;
    }

    if (!influencer || !campaign) {
      throw createAppError('Profile or Campaign not found for matching', 404);
    }

    const scores: FactorScores = { niche: 0, audience: 0, platform: 0, follower: 0, budget: 0, historical: 0 };

    // 1. Niche Alignment (30%)
    // Uses vector cosine similarity if embeddings exist, fallback to exact array intersection
    let semanticSimilarity = 0.5; // neutral fallback
    if (influencer.ai_embedding && campaign.ai_embedding) {
      // In PG cosine distance: 1 - cosine_distance = cosine similarity
      // We parse vectors as arrays, but in a real robust setup we'd use pg function 'match_influencers'
      // To simulate purely in Node if vector math is complex, we just compute vector dot product / magnitudes:
      semanticSimilarity = matchingService.cosineSimilarity(
        typeof influencer.ai_embedding === 'string' ? JSON.parse(influencer.ai_embedding) : influencer.ai_embedding,
        typeof campaign.ai_embedding === 'string' ? JSON.parse(campaign.ai_embedding) : campaign.ai_embedding
      );
    } else {
      // Fallback exact match logic
      const infNiche = influencer.niche || [];
      const camNiche = campaign.niche_targets || [];
      if (infNiche.length && camNiche.length) {
        const overlap = infNiche.filter((n: string) => camNiche.includes(n)).length;
        semanticSimilarity = Math.min(overlap / camNiche.length, 1.0);
      }
    }
    scores.niche = Math.max(0, Math.min(semanticSimilarity, 1)) * 0.30;

    // 2. Audience Fit (25%)
    let audienceScore = 0.5; // Neutral
    const infCountries = influencer.target_countries || [];
    const camCountries = campaign.target_audience || [];
    if (infCountries.length && camCountries.length) {
      const overlap = infCountries.filter((c: string) => camCountries.includes(c)).length;
      audienceScore = Math.min(overlap / camCountries.length, 1.0);
    }
    scores.audience = audienceScore * 0.25;

    // 3. Platform & Content Type (20%)
    let platformScore = 0;
    const reqPlatform = campaign.platform?.toLowerCase();
    if (reqPlatform) {
      const hasPlatform = reqPlatform === 'instagram' && influencer.instagram_handle 
                       || reqPlatform === 'tiktok' && influencer.tiktok_handle
                       || reqPlatform === 'youtube' && influencer.youtube_handle;
      
      const reqContentTypes = campaign.deliverables || [];
      const infContentTypes = influencer.content_types || [];
      let contentMatch = 1.0;
      
      if (reqContentTypes.length && infContentTypes.length) {
        const cMatch = reqContentTypes.filter((c: string) => 
          infContentTypes.some((i: string) => c.toLowerCase().includes(i.toLowerCase()) || i.toLowerCase().includes(c.toLowerCase()))
        ).length;
        contentMatch = Math.min(cMatch / reqContentTypes.length, 1.0);
      }
      
      if (hasPlatform) {
        platformScore = 0.6 + (0.4 * contentMatch); // Base 60% for having platform, up to 40% for matching content type
      }
    } else {
      platformScore = 1.0; // Unspecified platform = full points
    }
    scores.platform = platformScore * 0.20;

    // 4. Follower Size & Engagement (15%)
    let sizeEngScore = 0.5;
    const sizeMap: Record<string, [number, number]> = {
      'nano': [1000, 10000],
      'micro': [10000, 100000],
      'mid': [100000, 500000],
      'macro': [500000, 99999999]
    };
    const reqSizeStr = campaign.influencer_size || 'micro';
    const reqSize = sizeMap[reqSizeStr.toLowerCase()] || [10000, 100000];
    const infCount = influencer.follower_count || 0;
    
    // Size match is binary basically
    const sizeMatch = (infCount >= reqSize[0] && infCount <= reqSize[1]) ? 1.0 : 0.2;
    
    // Engagement bonus: >3.5% is excellent, caps at 10%
    const er = influencer.engagement_rate || 1.5;
    const erScore = Math.min(er / 5.0, 1.0); // 5% ER gives max points here

    sizeEngScore = (0.5 * sizeMatch) + (0.5 * erScore);
    scores.follower = sizeEngScore * 0.15;

    // 5. Budget Alignment (7%)
    let budgetScore = 0.0;
    const infMin = influencer.price_range_min || 0;
    const infMax = influencer.price_range_max || 0;
    const infAvg = (infMin + infMax) / 2;
    
    const camMax = campaign.budget_max || 1000;
    
    if (infAvg <= camMax) {
      budgetScore = 1.0; // Fit
    } else if (infAvg <= camMax * 1.5) {
      budgetScore = 0.5; // Stretch but possible negotiation
    } else {
      budgetScore = 0.0; // Too expensive
    }
    scores.budget = budgetScore * 0.07;

    // 6. Historical Performance (3%)
    let histScore = 0.5; // Neutral baseline
    if (influencer.avg_rating) {
      histScore = Math.min(influencer.avg_rating / 5.0, 1.0);
    }
    scores.historical = histScore * 0.03;

    // Aggregate
    const totalScore = scores.niche + scores.audience + scores.platform + scores.follower + scores.budget + scores.historical;

    return {
      influencerId,
      campaignId,
      score: Number(totalScore.toFixed(3)),
      breakdown: {
        niche: Number(scores.niche.toFixed(3)),
        audience: Number(scores.audience.toFixed(3)),
        platform: Number(scores.platform.toFixed(3)),
        follower: Number(scores.follower.toFixed(3)),
        budget: Number(scores.budget.toFixed(3)),
        historical: Number(scores.historical.toFixed(3))
      }
    };
  },

  /**
   * Explains the match using AI
   */
  async generateMatchExplanation(breakdown: FactorScores, influencer: any, campaign: any): Promise<string> {
    const prompt = `You are a matchmaker for brands and influencers. Explain why this is a good match in EXACTLY two concise, human-readable sentences.
Influencer: ${influencer.first_name} (Followers: ${influencer.follower_count}, ER: ${influencer.engagement_rate}%)
Campaign: ${campaign.title} (Platform: ${campaign.platform})

Factor Breakdown (closer to target weights means better match):
- Niche (target 0.30): ${breakdown.niche}
- Audience (target 0.25): ${breakdown.audience} 
- Platform (target 0.20): ${breakdown.platform}
- Engagement Size (target 0.15): ${breakdown.follower}
- Budget (target 0.07): ${breakdown.budget}`;

    const res = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
    });

    return res.choices[0]?.message?.content || "This is a strong match based on aligned niche and audience demographics.";
  },

  /**
   * Ranks all active campaigns for a specific influencer
   */
  async rankCampaignsForInfluencer(influencerId: string, limit: number = 20, forceRefresh: boolean = false): Promise<RankedCampaign[]> {
    const cacheKey = `campaigns_for:${influencerId}`;
    if (!forceRefresh) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const { data: influencer } = await supabaseAdmin.from('influencer_profiles').select('*').eq('id', influencerId).single();
    if (!influencer) throw createAppError('Influencer not found', 404);

    const { data: campaigns } = await supabaseAdmin.from('campaigns').select('*').eq('status', 'active');
    if (!campaigns || campaigns.length === 0) return [];

    const scored = await Promise.all(
      campaigns.map(async (camp) => {
        const { score } = await this.calculateMatchScore(influencerId, camp.id, { influencer, campaign: camp });
        return { campaign: camp, matchScore: score };
      })
    );

    const ranked = scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(ranked));

    return ranked;
  },

  /**
   * Ranks influencers for a specific campaign (Discovery)
   */
  async rankInfluencersForCampaign(campaignId: string, limit: number = 20, forceRefresh: boolean = false): Promise<RankedInfluencer[]> {
    const cacheKey = `influencers_for:${campaignId}`;
    if (!forceRefresh) {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    }

    const { data: campaign } = await supabaseAdmin.from('campaigns').select('*').eq('id', campaignId).single();
    if (!campaign) throw createAppError('Campaign not found', 404);

    // Naive fetch for all profiles (in prod, use pgvector order by similarity limit 200 first)
    const { data: influencers } = await supabaseAdmin.from('influencer_profiles').select('*');
    if (!influencers || influencers.length === 0) return [];

    // Parallel processing with theoretical concurrency (Promise.all natively executes aggressively)
    const scored = await Promise.all(
      influencers.map(async (inf) => {
        const { score } = await this.calculateMatchScore(inf.id, campaignId, { influencer: inf, campaign });
        return { influencer: inf, matchScore: score };
      })
    );

    const ranked = scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
    await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(ranked));

    return ranked;
  },

  /**
   * Utility for local cosine similarity calculation if purely working with stringified arrays
   */
  cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        const a = vecA[i] || 0;
        const b = vecB[i] || 0;
        dotProduct += a * b;
        normA += a * a;
        normB += b * b;
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
};
