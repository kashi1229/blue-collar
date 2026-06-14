import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

// ─── Gmail SMTP Configuration ────────────────────────────

const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 587;

function getSmtpUser(): string {
  const user = process.env.GMAIL_USER;
  if (!user) throw new Error('GMAIL_USER environment variable is not set');
  return user;
}

function getSmtpPass(): string {
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!pass) throw new Error('GMAIL_APP_PASSWORD environment variable is not set');
  return pass;
}

// ─── Singleton Transporter ───────────────────────────────

let transporterInstance: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporterInstance) {
    transporterInstance = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: false, // true for 465, false for other ports
      auth: {
        user: getSmtpUser(),
        pass: getSmtpPass(),
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }
  return transporterInstance;
}

// ─── Email Types ─────────────────────────────────────────

export interface InvoiceEmailData {
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  businessName: string;
  businessEmail: string;
  businessPhone?: string;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  tax: number;
  taxRate: number;
  total: number;
  dueDate: string;
  notes?: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'void';
  createdAt?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

// ─── Email Validation ────────────────────────────────────

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ─── Send Invoice Email ──────────────────────────────────

export async function sendInvoiceEmail(
  invoiceData: InvoiceEmailData
): Promise<EmailResult> {
  try {
    // Validate required fields
    if (!invoiceData.clientEmail || !isValidEmail(invoiceData.clientEmail)) {
      return { success: false, error: 'Invalid client email address' };
    }

    if (!invoiceData.clientName) {
      return { success: false, error: 'Client name is required' };
    }

    if (!invoiceData.items || invoiceData.items.length === 0) {
      return { success: false, error: 'Invoice must have at least one item' };
    }

    const transporter = getTransporter();

    // Build email content
    const subject = `Invoice ${invoiceData.invoiceNumber} from ${invoiceData.businessName}`;
    const htmlContent = buildInvoiceHtml(invoiceData);
    const textContent = buildInvoiceText(invoiceData);

    const mailOptions = {
      from: {
        name: invoiceData.businessName || 'Blue-Collar AI',
        address: getSmtpUser(),
      },
      to: {
        name: invoiceData.clientName,
        address: invoiceData.clientEmail,
      },
      subject,
      html: htmlContent,
      text: textContent,
      replyTo: invoiceData.businessEmail || getSmtpUser(),
    };

    const info = await transporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('Failed to send invoice email:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return { success: false, error: errorMessage };
  }
}

// ─── Build HTML Email ────────────────────────────────────

function buildInvoiceHtml(data: InvoiceEmailData): string {
  const itemRows = data.items
    .map(
      (item) => `
      <tr>
        <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#374151;">
          ${escapeHtml(item.description)}
        </td>
        <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#374151;text-align:center;">
          ${item.quantity}
        </td>
        <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#374151;text-align:right;">
          $${item.unitPrice.toFixed(2)}
        </td>
        <td style="padding:12px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#374151;text-align:right;font-weight:600;">
          $${item.total.toFixed(2)}
        </td>
      </tr>`
    )
    .join('');

  const formattedDueDate = new Date(data.dueDate).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Invoice ${escapeHtml(data.invoiceNumber)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;">
    <tr>
      <td style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;">

          <!-- Header -->
          <tr>
            <td style="text-align:center;padding-bottom:32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:linear-gradient(135deg,#F59E0B 0%,#D97706 100%);border-radius:12px;padding:24px 32px;text-align:center;">
                    <h1 style="margin:0;font-size:24px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">
                      INVOICE
                    </h1>
                    <p style="margin:4px 0 0;font-size:14px;color:rgba(255,255,255,0.9);">
                      ${escapeHtml(data.invoiceNumber)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Status Badge -->
          <tr>
            <td style="text-align:center;padding-bottom:24px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="background-color:${getStatusBgColor(data.status)};color:${getStatusTextColor(data.status)};padding:6px 16px;border-radius:20px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">
                    ${data.status.toUpperCase()}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Business & Client Info -->
          <tr>
            <td style="padding:0 0 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
                <tr>
                  <td style="padding:24px;width:50%;vertical-align:top;border-right:1px solid #e5e7eb;">
                    <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;">From</p>
                    <p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#111827;">${escapeHtml(data.businessName)}</p>
                    <p style="margin:0 0 2px;font-size:13px;color:#6b7280;">${escapeHtml(data.businessEmail)}</p>
                    ${data.businessPhone ? `<p style="margin:0;font-size:13px;color:#6b7280;">${escapeHtml(data.businessPhone)}</p>` : ''}
                  </td>
                  <td style="padding:24px;width:50%;vertical-align:top;">
                    <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;">Bill To</p>
                    <p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#111827;">${escapeHtml(data.clientName)}</p>
                    <p style="margin:0;font-size:13px;color:#6b7280;">${escapeHtml(data.clientEmail)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Invoice Details -->
          <tr>
            <td style="padding:0 0 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;width:50%;border-right:1px solid #e5e7eb;">
                    <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;">Invoice Date</p>
                    <p style="margin:0;font-size:14px;font-weight:500;color:#111827;">
                      ${data.createdAt ? new Date(data.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}
                    </p>
                  </td>
                  <td style="padding:20px 24px;width:50%;">
                    <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;">Due Date</p>
                    <p style="margin:0;font-size:14px;font-weight:500;color:#111827;">${formattedDueDate}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Line Items Table -->
          <tr>
            <td style="padding:0 0 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
                <!-- Table Header -->
                <tr>
                  <td style="padding:12px 16px;background-color:#f9fafb;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;">
                    Description
                  </td>
                  <td style="padding:12px 16px;background-color:#f9fafb;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;text-align:center;">
                    Qty
                  </td>
                  <td style="padding:12px 16px;background-color:#f9fafb;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;text-align:right;">
                    Unit Price
                  </td>
                  <td style="padding:12px 16px;background-color:#f9fafb;border-bottom:1px solid #e5e7eb;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;text-align:right;">
                    Total
                  </td>
                </tr>
                <!-- Table Rows -->
                ${itemRows}
              </table>
            </td>
          </tr>

          <!-- Totals -->
          <tr>
            <td style="padding:0 0 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
                <tr>
                  <td style="padding:16px 24px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="font-size:14px;color:#6b7280;padding:4px 0;">Subtotal</td>
                        <td style="font-size:14px;color:#374151;text-align:right;padding:4px 0;">$${data.subtotal.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td style="font-size:14px;color:#6b7280;padding:4px 0;">Tax (${(data.taxRate * 100).toFixed(0)}%)</td>
                        <td style="font-size:14px;color:#374151;text-align:right;padding:4px 0;">$${data.tax.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td colspan="2" style="padding:8px 0 0;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="border-top:2px solid #e5e7eb;padding-top:12px;font-size:18px;font-weight:700;color:#111827;">Total Due</td>
                              <td style="border-top:2px solid #e5e7eb;padding-top:12px;font-size:18px;font-weight:700;color:#F59E0B;text-align:right;">$${data.total.toFixed(2)}</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${data.notes ? `
          <!-- Notes -->
          <tr>
            <td style="padding:0 0 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px;">Notes</p>
                    <p style="margin:0;font-size:14px;color:#374151;white-space:pre-wrap;">${escapeHtml(data.notes)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ` : ''}

          <!-- Payment Instructions -->
          <tr>
            <td style="padding:0 0 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border-radius:12px;border:1px solid #bfdbfe;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#1e40af;">Payment Instructions</p>
                    <p style="margin:0 0 8px;font-size:13px;color:#1e3a5f;line-height:1.5;">
                      To pay this invoice, please reply to this email or contact us directly. We accept payment via bank transfer, check, or online payment.
                    </p>
                    <p style="margin:0;font-size:13px;color:#1e3a5f;line-height:1.5;">
                      If you have any questions about this invoice, please don&apos;t hesitate to reach out.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:0 0 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="text-align:center;padding:24px;background-color:#f9fafb;border-radius:12px;border:1px solid #e5e7eb;">
                    <p style="margin:0 0 4px;font-size:13px;color:#6b7280;">
                      Thank you for your business!
                    </p>
                    <p style="margin:0;font-size:12px;color:#9ca3af;">
                      ${escapeHtml(data.businessName)} &bull; Powered by Blue-Collar AI
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─── Build Plain Text Email ──────────────────────────────

function buildInvoiceText(data: InvoiceEmailData): string {
  const formattedDueDate = new Date(data.dueDate).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  let text = `
INVOICE ${data.invoiceNumber}
Status: ${data.status.toUpperCase()}
${'='.repeat(50)}

FROM:
${data.businessName}
${data.businessEmail}
${data.businessPhone || ''}

BILL TO:
${data.clientName}
${data.clientEmail}

Invoice Date: ${data.createdAt ? new Date(data.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}
Due Date: ${formattedDueDate}

${'='.repeat(50)}
ITEMS
${'='.repeat(50)}
`;

  for (const item of data.items) {
    text += `
${item.description}
  Qty: ${item.quantity} x $${item.unitPrice.toFixed(2)} = $${item.total.toFixed(2)}
`;
  }

  text += `
${'='.repeat(50)}
Subtotal:  $${data.subtotal.toFixed(2)}
Tax (${(data.taxRate * 100).toFixed(0)}%):  $${data.tax.toFixed(2)}
TOTAL:     $${data.total.toFixed(2)}
${'='.repeat(50)}
`;

  if (data.notes) {
    text += `
NOTES:
${data.notes}
`;
  }

  text += `
To pay this invoice, please reply to this email or contact us directly.

Thank you for your business!
${data.businessName}
`;

  return text;
}

// ─── Helpers ─────────────────────────────────────────────

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getStatusBgColor(status: string): string {
  const colors: Record<string, string> = {
    draft: '#f3f4f6',
    sent: '#dbeafe',
    paid: '#dcfce7',
    overdue: '#fee2e2',
    void: '#f3f4f6',
  };
  return colors[status] || colors.draft;
}

function getStatusTextColor(status: string): string {
  const colors: Record<string, string> = {
    draft: '#6b7280',
    sent: '#1d4ed8',
    paid: '#16a34a',
    overdue: '#dc2626',
    void: '#6b7280',
  };
  return colors[status] || colors.draft;
}

// ─── Env Check ───────────────────────────────────────────

export function isEmailConfigured(): boolean {
  return !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export function getEmailConfigError(): string | null {
  const missing: string[] = [];
  if (!process.env.GMAIL_USER) missing.push('GMAIL_USER');
  if (!process.env.GMAIL_APP_PASSWORD) missing.push('GMAIL_APP_PASSWORD');
  if (missing.length === 0) return null;
  return `Missing email environment variables: ${missing.join(', ')}. Set your Gmail credentials in .env.local.`;
}
