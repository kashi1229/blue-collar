# Unit 08: Invoice & Payment Feature

## Goal

Build the complete invoicing system — invoice list, create invoice from existing quote, invoice detail view, Stripe checkout integration, payment status tracking, and invoice PDF generation.

## Design

- Invoice list as table with status badges
- Create invoice flow: select job → select quote → customize → send
- Invoice detail with professional layout
- Stripe checkout button for payment
- Status colors: draft(gray), sent(blue), paid(green), overdue(red)

## Implementation

### Invoices List Page (`app/(dashboard)/invoices/page.tsx`)
- Page title: "Invoices"
- Filter tabs: All, Draft, Sent, Paid, Overdue
- Table: Invoice #, Client, Amount, Status, Date, Actions
- "Create Invoice" button
- Empty state when no invoices

### Invoice Card (`components/invoices/invoice-card.tsx`)
- Table row with: invoice number, client name, amount (formatted currency), status badge, date, action buttons (view, edit, send, delete)
- Hover effect, click to view detail

### Create Invoice Page (`app/(dashboard)/invoices/create/page.tsx`)
- Select Job dropdown (from user's jobs)
- Select Quote dropdown (auto-populate from selected job)
- Editable line items (same as estimator)
- Client info fields
- Due date picker
- Notes/terms textarea
- "Save as Draft" and "Send Invoice" buttons

### Invoice Detail (`app/(dashboard)/invoices/[id]/page.tsx`)
- Professional invoice layout
- Business info header
- Client info
- Line items table
- Subtotal, tax, total
- Payment status
- Actions: Edit, Send, Download PDF, Mark as Paid
- Stripe "Pay Now" button (for client view)

### Stripe Checkout API (`app/api/stripe/checkout/route.ts`)
- POST endpoint receiving invoice ID
- Create Stripe Checkout Session
- Line items from invoice
- Success/cancel URLs
- Return checkout URL

### Stripe Webhook API (`app/api/stripe/webhook/route.ts`)
- Handle checkout.session.completed
- Update invoice status to "paid"
- Save Stripe payment ID
- Send confirmation (mock)

### Invoice PDF API (`app/api/pdf/invoice/route.ts`)
- POST endpoint receiving invoice data
- Generate professional invoice PDF
- Upload to Cloudinary
- Return PDF URL

### Payment Success Page (`app/(dashboard)/invoices/success/page.tsx`)
- Thank you message
- Payment confirmation details
- "View Invoice" button
- "Back to Invoices" link

## Dependencies

- stripe + @stripe/stripe-js (installed)
- @react-pdf/renderer (installed)
- date-fns (installed)

## Verify When Done

- [ ] Invoice list displays with correct data
- [ ] Filter tabs work (All, Draft, Sent, Paid, Overdue)
- [ ] Create invoice from quote populates correctly
- [ ] Line items are editable
- [ ] Invoice PDF generates and downloads
- [ ] Stripe checkout creates session
- [ ] Payment success updates invoice status
- [ ] Currency formatting is correct
- [ ] Date formatting is correct
- [ ] Status badges show correct colors
- [ ] Responsive at mobile and desktop
- [ ] `npm run build` passes
