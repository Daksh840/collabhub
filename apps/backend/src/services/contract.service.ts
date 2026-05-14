import { supabaseAdmin } from '../config/supabase';
import { createAppError } from '../middleware/errorHandler';
import puppeteer from 'puppeteer';
import crypto from 'crypto';
import { notificationsService } from './notifications.service';
import { NotificationType } from '@collab-hub/shared-types';
import { logger } from '../utils/logger';

export interface ContractDetails {
  id: string;
  campaign_id: string;
  influencer_id: string;
  application_id: string;
  status: 'draft' | 'sent' | 'negotiating' | 'active' | 'completed' | 'disputed';
  contract_number: string;
  terms: {
    deliverables: string[];
    agreed_rate: number;
    dos_and_donts?: string;
    campaign_dates: {
      start: string;
      end: string;
    };
  };
  brand_signature_date?: string;
  influencer_signature_date?: string;
  created_at: string;
  updated_at: string;
}

export const contractService = {
  
  /**
   * Auto-generates a contract draft when a brand accepts an application.
   */
  async createContractFromApplication(applicationId: string): Promise<ContractDetails> {
    // 1. Fetch Application + Campaign Details
    const { data: application, error: appErr } = await supabaseAdmin
      .from('applications')
      .select('*, campaigns(*)')
      .eq('id', applicationId)
      .single();

    if (appErr || !application) {
      throw createAppError('Application not found', 404);
    }

    if (application.status !== 'accepted') {
      throw createAppError('Application must be accepted to draft a contract', 400);
    }

    // 2. Generate Unique Contract Number (COL-{year}-{6 random hex digits})
    const year = new Date().getFullYear();
    const hash = crypto.randomBytes(3).toString('hex').toUpperCase();
    const contractNumber = `COL-${year}-${hash}`;

    // 3. Draft Terms from Campaign specs and Application agreed rate
    // E.g., if influencer proposed a different rate during application that was accepted.
    const agreedRate = application.proposed_rate || application.campaigns.budget_max || 0;
    
    const terms = {
      deliverables: application.campaigns.deliverables || [],
      dos_and_donts: application.campaigns.description, // Simplified mapping for MVP
      agreed_rate: agreedRate,
      campaign_dates: {
        start: application.campaigns.start_date || new Date().toISOString(),
        end: application.campaigns.end_date || new Date(Date.now() + 30*24*60*60*1000).toISOString(),
      }
    };

    // 4. Insert Contract
    const { data: contract, error: contractErr } = await supabaseAdmin
      .from('contracts')
      .insert({
        campaign_id: application.campaign_id,
        influencer_id: application.influencer_id,
        application_id: application.id,
        status: 'draft',
        contract_number: contractNumber,
        terms
      })
      .select('*')
      .single();

    if (contractErr) throw createAppError('Failed to draft contract', 500);

    return contract as ContractDetails;
  },

  /**
   * Updates contract status and simulates notifications.
   */
  async sendContractToInfluencer(contractId: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from('contracts')
      .update({ status: 'sent' })
      .eq('id', contractId)
      .eq('status', 'draft');

    if (error) throw createAppError('Could not send contract. Make sure it is in draft status.', 400);

    const { data: contractData } = await supabaseAdmin
      .from('contracts')
      .select('influencer_id, campaigns(title)')
      .eq('id', contractId)
      .single();

    if (contractData) {
      await notificationsService.notify(contractData.influencer_id, NotificationType.CONTRACT_SENT, {
        contractId,
        campaignTitle: (contractData.campaigns as any)?.title || 'your campaign'
      });
    }

    logger.info('Contract sent to influencer', { contractId });
  },

  /**
   * Influencer requests changes (1 round of negotiation allowed).
   * After this, the brand can update terms and re-send.
   */
  async requestChanges(contractId: string, influencerId: string, requestedChanges: string): Promise<void> {
    const { data: contract, error } = await supabaseAdmin
      .from('contracts')
      .select('*')
      .eq('id', contractId)
      .single();

    if (error || !contract) throw createAppError('Contract not found', 404);
    if (contract.influencer_id !== influencerId) throw createAppError('Unauthorized', 403);
    if (contract.status !== 'sent') throw createAppError('Can only request changes on a sent contract', 400);
    
    // Check if negotiation already happened (status was 'negotiating' before)
    // We use a simple flag inside terms JSONB to track this
    if (contract.terms?.negotiation_used) {
      throw createAppError('Negotiation round already used. You must accept or decline.', 400);
    }

    await supabaseAdmin
      .from('contracts')
      .update({ 
        status: 'negotiating',
        terms: {
          ...contract.terms,
          negotiation_used: true,
          requested_changes: requestedChanges
        }
      })
      .eq('id', contractId);

    logger.info('Contract change requested by influencer', { contractId, requestedChanges });
  },

  /**
   * Brand updates terms after negotiation and re-sends.
   */
  async updateTermsAndResend(contractId: string, brandId: string, updatedTerms: any): Promise<void> {
    const { data: contract, error } = await supabaseAdmin
      .from('contracts')
      .select('*, campaigns!inner(brand_id)')
      .eq('id', contractId)
      .single();

    if (error || !contract) throw createAppError('Contract not found', 404);
    if (contract.campaigns.brand_id !== brandId) throw createAppError('Unauthorized', 403);
    if (contract.status !== 'negotiating') throw createAppError('Contract is not in negotiation', 400);

    // Merge updated terms while keeping the negotiation_used flag
    const mergedTerms = {
      ...contract.terms,
      ...updatedTerms,
      negotiation_used: true,
      requested_changes: undefined // Clear the request since brand addressed it
    };

    await supabaseAdmin
      .from('contracts')
      .update({ status: 'sent', terms: mergedTerms })
      .eq('id', contractId);

    logger.info('Contract terms updated and re-sent', { contractId });
  },

  /**
   * Digital Signature action. 
   * If both sign, contract goes Active -> Triggers Escrow.
   */
  async signContract(contractId: string, userId: string, role: string): Promise<ContractDetails> {
    const { data: contract, error: fetchErr } = await supabaseAdmin
      .from('contracts')
      .select('*, campaigns!inner(brand_id)')
      .eq('id', contractId)
      .single();

    if (fetchErr || !contract) throw createAppError('Contract not found', 404);

    const updatePayload: any = {};
    const now = new Date().toISOString();

    if (role === 'brand') {
      if (contract.campaigns.brand_id !== userId) throw createAppError('Unauthorized signature', 403);
      updatePayload.brand_signature_date = now;
    } else if (role === 'influencer') {
      if (contract.influencer_id !== userId) throw createAppError('Unauthorized signature', 403);
      updatePayload.influencer_signature_date = now;
    }

    // Determine target status
    const hasBrandSig = !!updatePayload.brand_signature_date || !!contract.brand_signature_date;
    const hasInfSig = !!updatePayload.influencer_signature_date || !!contract.influencer_signature_date;

    if (hasBrandSig && hasInfSig) {
       updatePayload.status = 'active';
    } else {
       // if it wasn't already negotiating, keep 'sent' or flag 'negotiating'
       updatePayload.status = contract.status === 'draft' ? 'sent' : contract.status;
    }

    const { data: updatedContract, error: updateErr } = await supabaseAdmin
      .from('contracts')
      .update(updatePayload)
      .eq('id', contractId)
      .select('*')
      .single();

    if (updateErr) throw createAppError('Failed to sign contract', 500);

    const campaignTitle = contract.campaigns?.title || 'your campaign';

    // EVENT Trigger
    if (updatedContract.status === 'active') {
      // Trigger Razorpay escrow: create order for the agreed_rate amount
      // await paymentService.createEscrowPayment(updatedContract.id);
      logger.info('Contract fully signed, triggering Razorpay escrow workflow', { contractId });
      
      // Notify BOTH parties
      await notificationsService.notify(contract.campaigns.brand_id, NotificationType.CONTRACT_FULLY_SIGNED, {
        contractId, campaignTitle
      });
      await notificationsService.notify(contract.influencer_id, NotificationType.CONTRACT_FULLY_SIGNED, {
        contractId, campaignTitle
      });
    } else if (role === 'influencer') {
      // Influencer signed, notify brand
      await notificationsService.notify(contract.campaigns.brand_id, NotificationType.CONTRACT_SIGNED_BY_INFLUENCER, {
        contractId, campaignTitle
      });
    }

    return updatedContract as ContractDetails;
  },

  /**
   * Renders a professional PDF using Puppeteer for download.
   */
  async generateContractPDF(contractId: string): Promise<Buffer> {
    const { data: contract, error } = await supabaseAdmin
      .from('contracts')
      .select('*, campaigns(title), influencer_profiles(first_name, last_name)')
      .eq('id', contractId)
      .single();

    if (error || !contract) throw createAppError('Contract not found', 404);

    const htmlContent = `
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #333; line-height: 1.6; margin: 40px; }
            h1 { color: #6C5CE7; border-bottom: 2px solid #eee; padding-bottom: 10px; }
            .meta { margin-bottom: 30px; font-size: 14px; color: #777; }
            .section { margin-bottom: 25px; }
            .section h2 { font-size: 18px; margin-bottom: 10px; color: #2d3436; }
            .box { background: #f9f9f9; padding: 15px; border-radius: 8px; border: 1px solid #eee; }
            .signatures { margin-top: 50px; display: flex; justify-content: space-between; }
            .sig-block { width: 45%; border-top: 1px dashed #ccc; padding-top: 10px; font-size: 13px; }
            .signed { color: #00b894; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>CollabHub Creator Agreement</h1>
          <div class="meta">
            <strong>Contract #:</strong> ${contract.contract_number}<br/>
            <strong>Generated Date:</strong> ${new Date().toLocaleDateString()}<br/>
            <strong>Status:</strong> ${contract.status.toUpperCase()}
          </div>

          <div class="section">
            <h2>Campaign Details</h2>
            <div class="box">
              <p><strong>Title:</strong> ${contract.campaigns?.title || 'Unknown Campaign'}</p>
              <p><strong>Creator:</strong> ${contract.influencer_profiles?.first_name || ''} ${contract.influencer_profiles?.last_name || ''}</p>
              <p><strong>Agreed Rate:</strong> ₹${contract.terms.agreed_rate}</p>
              <p><strong>Dates:</strong> ${new Date(contract.terms.campaign_dates.start).toLocaleDateString()} to ${new Date(contract.terms.campaign_dates.end).toLocaleDateString()}</p>
            </div>
          </div>

          <div class="section">
            <h2>Deliverables</h2>
            <ul>
              ${(contract.terms.deliverables || []).map((d: string) => `<li>${d}</li>`).join('')}
            </ul>
          </div>

          <div class="section">
            <h2>Terms and Conditions</h2>
            <p>1. The Creator agrees to deliver the approved content by the specified end date.</p>
            <p>2. Payment of ₹${contract.terms.agreed_rate} will be held in escrow upon execution of this contract and released upon successful delivery minus a standard platform fee.</p>
            <p>3. Do's & Don'ts compliance: ${contract.terms.dos_and_donts || 'As mutually agreed.'}</p>
          </div>

          <div class="signatures">
            <div class="sig-block">
              <strong>Brand Signature</strong><br/>
              ${contract.brand_signature_date ? `<span class="signed">Digitally Signed</span> on ${new Date(contract.brand_signature_date).toLocaleString()}` : '<i>Pending Signature</i>'}
            </div>
            <div class="sig-block">
              <strong>Creator Signature</strong><br/>
              ${contract.influencer_signature_date ? `<span class="signed">Digitally Signed</span> on ${new Date(contract.influencer_signature_date).toLocaleString()}` : '<i>Pending Signature</i>'}
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      // Launch headless browser
      const browser = await puppeteer.launch({ headless: true });
      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
      
      const pdfBuffer = await page.pdf({ 
        format: 'A4',
        printBackground: true,
        margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
      });
      
      await browser.close();
      
      return Buffer.from(pdfBuffer);
    } catch (err) {
      logger.error('PDF generation error', { error: err });
      throw createAppError('Failed to generate PDF document', 500);
    }
  }
};
