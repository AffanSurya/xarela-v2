import { Resend } from 'resend';
import { formatCurrency } from '@/lib/format';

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
  const remainingAmount = limitAmount - spentAmount;

  try {
    // If no API key is provided, we just mock the send
    if (!process.env.RESEND_API_KEY) {
      console.warn(`[Mock Email] Alert for ${userName}: Category ${categoryName} is at ${percentage}% (${formatCurrency(spentAmount, currency)} / ${formatCurrency(limitAmount, currency)})`);
      return { success: true, mocked: true };
    }

    const data = await resend.emails.send({
      from: 'Xarela Alerts <onboarding@resend.dev>', // Replace with your verified domain
      to: [toEmail],
      subject: `🚨 Warning: You're burning through your cash!`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background-color: #09090b; color: #f4f4f5; padding: 32px; border-radius: 12px; border: 1px solid #27272a;">
          <h2 style="color: #f43f5e; margin-top: 0;">Warning: You're burning through your cash!</h2>
          <p>Hi ${userName},</p>
          <p>You've already lost <strong>${percentage}%</strong> of your monthly budget for <strong>${categoryName}</strong>.</p>
          <p style="color: #f43f5e; font-weight: bold; font-size: 16px;">Only ${formatCurrency(remainingAmount, currency)} left to survive the month!</p>
          
          <div style="background-color: #18181b; padding: 16px; border-radius: 8px; margin: 24px 0;">
            <p style="margin: 0; color: #a1a1aa; font-size: 14px;">Total Spent</p>
            <p style="margin: 4px 0 16px 0; font-size: 24px; font-weight: bold; color: #f43f5e;">${formatCurrency(spentAmount, currency)}</p>
            
            <p style="margin: 0; color: #a1a1aa; font-size: 14px;">Budget Limit</p>
            <p style="margin: 4px 0 0 0; font-size: 18px; color: #a1a1aa;">${formatCurrency(limitAmount, currency)}</p>
          </div>

          <p>Every extra dollar spent now eats into your savings. Cut your spending immediately to stay afloat.</p>
          
          <a href="https://xarela.app/dashboard" style="display: inline-block; background-color: #f43f5e; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 16px;">Take Action Now</a>
        </div>
      `,
    });

    return { success: true, data };
  } catch (error) {
    console.error("Error sending budget alert email:", error);
    return { success: false, error };
  }
}

export async function sendPriceAlertEmail(
  toEmail: string,
  userName: string,
  assetType: "CRYPTO" | "STOCK",
  symbol: string,
  targetPrice: number,
  currentPrice: number,
  condition: "ABOVE" | "BELOW"
) {
  const isCrypto = assetType === "CRYPTO";
  // Dynamic precision for meme coins
  const formatValue = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: val < 1 ? 4 : 2,
      maximumFractionDigits: val < 1 ? 8 : 2,
    }).format(val);
  };

  const formattedTarget = formatValue(targetPrice);
  const formattedCurrent = formatValue(currentPrice);
  const actionText = condition === "ABOVE" ? "risen ABOVE" : "dropped BELOW";
  const color = condition === "ABOVE" ? "#10b981" : "#f43f5e"; // Emerald vs Rose

  try {
    if (!process.env.RESEND_API_KEY) {
      console.warn(`[Mock Email] Alert for ${userName}: ${symbol} has ${actionText} ${formattedTarget}. Currently at ${formattedCurrent}`);
      return { success: true, mocked: true };
    }

    const data = await resend.emails.send({
      from: 'Xarela Alerts <onboarding@resend.dev>',
      to: [toEmail],
      subject: `🎯 Target Alert: ${symbol} has reached your target price`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background-color: #09090b; color: #f4f4f5; padding: 32px; border-radius: 12px; border: 1px solid #27272a;">
          <h2 style="color: ${color}; margin-top: 0;">Market Movement Detected</h2>
          <p>Hi ${userName},</p>
          <p>Your target price alert for <strong>${symbol}</strong> has been triggered. The asset has ${actionText} your target of ${formattedTarget}.</p>
          
          <div style="background-color: #18181b; padding: 16px; border-radius: 8px; margin: 24px 0;">
            <p style="margin: 0; color: #a1a1aa; font-size: 14px;">Current Market Price</p>
            <p style="margin: 4px 0 16px 0; font-size: 24px; font-weight: bold; color: ${color};">${formattedCurrent}</p>
            
            <p style="margin: 0; color: #a1a1aa; font-size: 14px;">Your Target Price</p>
            <p style="margin: 4px 0 0 0; font-size: 18px; color: #a1a1aa;">${formattedTarget}</p>
          </div>

          <p style="color: #a1a1aa; font-size: 14px; line-height: 1.5;">This is an automated notification based on your predefined rules. Please review the asset chart to execute your trading plan objectively.</p>
          
          <a href="https://xarela.app/dashboard/${isCrypto ? 'crypto' : 'stocks'}" style="display: inline-block; background-color: #ffffff; color: #09090b; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 16px;">Open Portfolio</a>
        </div>
      `,
    });

    return { success: true, data };
  } catch (error) {
    console.error("Error sending price alert email:", error);
    return { success: false, error };
  }
}

