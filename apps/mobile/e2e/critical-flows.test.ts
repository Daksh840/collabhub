/**
 * Detox E2E Tests — Critical Flows
 * 1. Influencer signup + onboarding
 * 2. Brand creates campaign + views applications
 * 3. Message sent and received in real-time
 */
import { device, element, by, expect as detoxExpect } from 'detox';

describe('E2E: Influencer Signup + Onboarding', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should show the welcome/signup screen', async () => {
    await detoxExpect(element(by.id('welcome-screen'))).toBeVisible();
  });

  it('should type email and request OTP', async () => {
    await element(by.id('email-input')).typeText('e2e-test@collabhub.app');
    await element(by.id('continue-btn')).tap();
    await detoxExpect(element(by.id('otp-screen'))).toBeVisible();
  });

  it('should enter OTP and proceed to onboarding', async () => {
    // In E2E test mode, use a test OTP bypass (000000)
    await element(by.id('otp-input')).typeText('000000');
    await element(by.id('verify-btn')).tap();
    await detoxExpect(element(by.id('onboarding-screen'))).toBeVisible();
  });

  it('should complete onboarding and reach home screen', async () => {
    await element(by.id('role-influencer')).tap();
    await element(by.id('niche-fashion')).tap();
    await element(by.id('complete-onboarding-btn')).tap();
    await detoxExpect(element(by.id('home-screen'))).toBeVisible();
  });
});

describe('E2E: Brand Creates Campaign + Views Applications', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
    // Assume brand is logged in via test fixtures
  });

  it('should navigate to create campaign', async () => {
    await element(by.id('tab-campaigns')).tap();
    await element(by.id('create-campaign-btn')).tap();
    await detoxExpect(element(by.id('campaign-form'))).toBeVisible();
  });

  it('should fill campaign details and submit', async () => {
    await element(by.id('campaign-title-input')).typeText('E2E Test Campaign');
    await element(by.id('campaign-budget-input')).typeText('5000');
    await element(by.id('campaign-submit-btn')).tap();
    await detoxExpect(element(by.id('campaign-success'))).toBeVisible();
  });

  it('should view applications tab for the campaign', async () => {
    await element(by.id('view-applications-btn')).tap();
    await detoxExpect(element(by.id('applications-list'))).toBeVisible();
  });
});

describe('E2E: Real-time Messaging', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to messages tab', async () => {
    await element(by.id('tab-messages')).tap();
    await detoxExpect(element(by.id('messages-screen'))).toBeVisible();
  });

  it('should open a conversation and send a message', async () => {
    await element(by.id('conversation-0')).tap();
    await element(by.id('message-input')).typeText('Hello from E2E test!');
    await element(by.id('send-btn')).tap();
    await detoxExpect(element(by.text('Hello from E2E test!'))).toBeVisible();
  });
});
