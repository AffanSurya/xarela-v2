import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || "re_dummy_key");

export async function sendBudgetAlertEmail(
  toEmail: string,
  userName: string,
  categoryName: string,
  spentAmount: number,
  limitAmount: number,
  currency: string
) {
  const percentage = Math.round((spentAmount / limitAmount) * 100);

  try {
    // If no API key is provided, we just mock the send
    if (!process.env.RESEND_API_KEY) {
      console.warn(`[Mock Email] Alert for ${userName}: Category ${categoryName} is at ${percentage}% (${spentAmount} / ${limitAmount} ${currency})`);
      return { success: true, mocked: true };
    }

    const data = await resend.emails.send({
      from: 'Xarela <notifications@xarela.app>', // Replace with your verified domain
      to: [toEmail],
      subject: `🚨 Budget Alert: ${categoryName} is at ${percentage}%`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background-color: #09090b; color: #f4f4f5; padding: 32px; border-radius: 12px; border: 1px solid #27272a;">
          <h2 style="color: #ef4444; margin-top: 0;">Budget Alert!</h2>
          <p>Hi ${userName},</p>
          <p>Your spending in the <strong>${categoryName}</strong> category has reached <strong>${percentage}%</strong> of your monthly limit.</p>
          
          <div style="background-color: #18181b; padding: 16px; border-radius: 8px; margin: 24px 0;">
            <p style="margin: 0; color: #a1a1aa; font-size: 14px;">Current Spent</p>
            <p style="margin: 4px 0 16px 0; font-size: 24px; font-weight: bold;">${currency} ${spentAmount.toLocaleString()}</p>
            
            <p style="margin: 0; color: #a1a1aa; font-size: 14px;">Budget Limit</p>
            <p style="margin: 4px 0 0 0; font-size: 18px;">${currency} ${limitAmount.toLocaleString()}</p>
          </div>

          <p>Please review your expenses on the Xarela dashboard to stay within your budget.</p>
          
          <a href="https://xarela.app/dashboard" style="display: inline-block; background-color: #10b981; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 16px;">View Dashboard</a>
        </div>
      `,
    });

    return { success: true, data };
  } catch (error) {
    console.error("Error sending budget alert email:", error);
    return { success: false, error };
  }
}
