/**
 * Unit tests for matching.service.ts — 6-factor AI match score calculation
 * Factors: niche (30%), audience (25%), platform (20%), follower (15%), budget (7%), historical (3%)
 */

const mockSupabaseFrom = jest.fn();
jest.mock('../../../src/config/supabase', () => ({ supabaseAdmin: { from: mockSupabaseFrom } }));
jest.mock('../../../src/config/openai', () => ({ openai: { embeddings: { create: jest.fn() } } }));
jest.mock('../../../src/config/redis', () => ({
  redis: { get: jest.fn().mockResolvedValue(null), setex: jest.fn().mockResolvedValue('OK') },
}));

import { matchingService, FactorScores } from '../../../src/services/ai/matching.service';

describe('matchingService', () => {
  afterEach(() => jest.clearAllMocks());

  describe('cosineSimilarity', () => {
    it('should return 1.0 for identical vectors', () => {
      const v = [1, 0, 0, 1];
      expect(matchingService.cosineSimilarity(v, v)).toBeCloseTo(1.0, 3);
    });

    it('should return 0.0 for orthogonal vectors', () => {
      expect(matchingService.cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0.0, 3);
    });

    it('should return a value between 0 and 1 for partial overlap', () => {
      const sim = matchingService.cosineSimilarity([1, 1, 0], [1, 0, 1]);
      expect(sim).toBeGreaterThan(0);
      expect(sim).toBeLessThan(1);
    });
  });

  describe('calculateMatchScore — factor calculations', () => {
    const baseInfluencer = {
      id: 'inf-1',
      niche: ['fashion', 'lifestyle'],
      target_countries: ['US', 'UK'],
      instagram_handle: '@fashion_test',
      tiktok_handle: null,
      content_types: ['reels', 'stories'],
      follower_count: 50000,
      engagement_rate: 4.2,
      price_range_min: 2000,
      price_range_max: 5000,
      avg_rating: 4.5,
    };

    const baseCampaign = {
      id: 'camp-1',
      niche_targets: ['fashion'],
      target_audience: ['US'],
      platform: 'instagram',
      deliverables: ['reels'],
      influencer_size: 'micro',
      budget_max: 5000,
    };

    it('should calculate a high score for a perfect match', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: baseInfluencer,
        campaign: baseCampaign,
      });

      expect(result.score).toBeGreaterThan(0.6);
      expect(result.breakdown.niche).toBeGreaterThan(0);
      expect(result.breakdown.audience).toBeGreaterThan(0);
      expect(result.breakdown.platform).toBeGreaterThan(0);
      expect(result.breakdown.follower).toBeGreaterThan(0);
      expect(result.breakdown.budget).toBeGreaterThan(0);
      expect(result.breakdown.historical).toBeGreaterThan(0);
    });

    it('niche factor: should score 0.30 (max) when niche fully overlaps', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, niche: ['fashion'] },
        campaign: { ...baseCampaign, niche_targets: ['fashion'] },
      });
      expect(result.breakdown.niche).toBeCloseTo(0.30, 1);
    });

    it('niche factor: should score low when no niche overlap', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, niche: ['gaming'] },
        campaign: { ...baseCampaign, niche_targets: ['fashion', 'beauty'] },
      });
      expect(result.breakdown.niche).toBeLessThanOrEqual(0.15);
    });

    it('audience factor: should score max 0.25 when countries fully overlap', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, target_countries: ['US', 'UK'] },
        campaign: { ...baseCampaign, target_audience: ['US', 'UK'] },
      });
      expect(result.breakdown.audience).toBeCloseTo(0.25, 1);
    });

    it('audience factor: should score half when only 1 of 2 countries matches', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, target_countries: ['US'] },
        campaign: { ...baseCampaign, target_audience: ['US', 'UK'] },
      });
      expect(result.breakdown.audience).toBeCloseTo(0.125, 1);
    });

    it('platform factor: should score 0 when influencer lacks required platform', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, instagram_handle: null, tiktok_handle: null },
        campaign: { ...baseCampaign, platform: 'instagram' },
      });
      expect(result.breakdown.platform).toBe(0);
    });

    it('follower factor: should score high for micro influencer matching micro campaign', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, follower_count: 50000, engagement_rate: 5.0 },
        campaign: { ...baseCampaign, influencer_size: 'micro' },
      });
      expect(result.breakdown.follower).toBeCloseTo(0.15, 1);
    });

    it('follower factor: should score low for nano when macro is requested', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, follower_count: 2000, engagement_rate: 1 },
        campaign: { ...baseCampaign, influencer_size: 'macro' },
      });
      expect(result.breakdown.follower).toBeLessThan(0.05);
    });

    it('budget factor: should score max 0.07 when influencer fits budget', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, price_range_min: 1000, price_range_max: 3000 },
        campaign: { ...baseCampaign, budget_max: 5000 },
      });
      expect(result.breakdown.budget).toBeCloseTo(0.07, 2);
    });

    it('budget factor: should score 0 when influencer is way over budget', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, price_range_min: 50000, price_range_max: 100000 },
        campaign: { ...baseCampaign, budget_max: 5000 },
      });
      expect(result.breakdown.budget).toBe(0);
    });

    it('historical factor: should score close to 0.03 for 5-star rating', async () => {
      const result = await matchingService.calculateMatchScore('inf-1', 'camp-1', {
        influencer: { ...baseInfluencer, avg_rating: 5.0 },
        campaign: baseCampaign,
      });
      expect(result.breakdown.historical).toBeCloseTo(0.03, 2);
    });

    it('should throw 404 when influencer or campaign is null', async () => {
      await expect(
        matchingService.calculateMatchScore('inf-1', 'camp-1', {
          influencer: null,
          campaign: baseCampaign,
        })
      ).rejects.toThrow('not found');
    });
  });
});
