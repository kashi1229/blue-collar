# Appwrite Database Schemas — Blue-Collar AI

## Overview

Blue-Collar AI uses **Appwrite Cloud** for authentication, database, and server functions, with **Cloudinary** for file/document storage.

---

## Database: `blue-collar-ai`

### Collection: `users`

| Attribute | Type | Required | Default | Description |
|---|---|---|---|---|
| userId | string | yes | - | Appwrite user ID (document $id) |
| email | string | yes | - | User email address |
| name | string | yes | - | Full name |
| businessName | string | no | "" | Business/company name |
| trade | string | no | "electrician" | Trade type: electrician, plumber, hvac, general |
| serviceArea | string | no | "" | City, State service area |
| phone | string | no | "" | Phone number |
| plan | string | no | "starter" | Subscription plan: starter, pro, business |
| createdAt | string | yes | now() | ISO timestamp |

**Indexes:**
- `userId` (unique)
- `email` (unique)

---

### Collection: `jobs`

| Attribute | Type | Required | Default | Description |
|---|---|---|---|---|
| jobId | string | yes | - | Document $id |
| userId | string | yes | - | Owner user ID |
| title | string | yes | - | Job title |
| description | string | no | "" | Job description |
| status | string | no | "draft" | draft, quoted, in_progress, completed, invoiced, paid |
| clientName | string | no | "" | Client full name |
| clientEmail | string | no | "" | Client email |
| clientPhone | string | no | "" | Client phone |
| address | string | no | "" | Job address |
| quoteAmount | float | no | 0 | Total quote amount |
| invoiceAmount | float | no | 0 | Total invoice amount |
| createdAt | string | yes | now() | ISO timestamp |
| completedAt | string | no | null | Completion timestamp |

**Indexes:**
- `userId` (key)
- `status` (key)
- `userId_createdAt` (compound: userId + createdAt DESC)

---

### Collection: `quotes`

| Attribute | Type | Required | Default | Description |
|---|---|---|---|---|
| quoteId | string | yes | - | Document $id |
| jobId | string | yes | - | Associated job ID |
| userId | string | yes | - | Owner user ID |
| items | string[] | yes | [] | JSON array of LineItem objects |
| subtotal | float | yes | 0 | Subtotal before tax |
| tax | float | yes | 0 | Tax amount |
| taxRate | float | yes | 0.08 | Tax rate (default 8%) |
| total | float | yes | 0 | Total amount |
| pdfUrl | string | no | "" | Cloudinary PDF URL |
| status | string | no | "draft" | draft, sent, accepted, declined |
| notes | string | no | "" | Additional notes |
| createdAt | string | yes | now() | ISO timestamp |

**LineItem Schema (stored as JSON string in items array):**
```json
{
  "id": "string",
  "description": "string",
  "quantity": 1,
  "unitPrice": 0.00,
  "total": 0.00
}
```

**Indexes:**
- `jobId` (key)
- `userId` (key)
- `status` (key)

---

### Collection: `invoices`

| Attribute | Type | Required | Default | Description |
|---|---|---|---|---|
| invoiceId | string | yes | - | Document $id |
| jobId | string | yes | - | Associated job ID |
| userId | string | yes | - | Owner user ID |
| quoteId | string | no | "" | Associated quote ID |
| items | string[] | yes | [] | JSON array of LineItem objects |
| subtotal | float | yes | 0 | Subtotal before tax |
| tax | float | yes | 0 | Tax amount |
| taxRate | float | yes | 0.08 | Tax rate |
| total | float | yes | 0 | Total amount |
| stripePaymentId | string | no | "" | Stripe payment/session ID |
| status | string | no | "draft" | draft, sent, paid, overdue, void |
| dueDate | string | yes | - | Due date ISO timestamp |
| notes | string | no | "" | Additional notes |
| createdAt | string | yes | now() | ISO timestamp |
| paidAt | string | no | null | Payment timestamp |

**Indexes:**
- `userId` (key)
- `jobId` (key)
- `status` (key)
- `userId_status` (compound)

---

### Collection: `parts`

| Attribute | Type | Required | Default | Description |
|---|---|---|---|---|
| partId | string | yes | - | Document $id |
| userId | string | yes | - | Owner user ID |
| description | string | yes | - | Search query/description |
| partNumber | string | yes | - | Part number |
| name | string | yes | - | Part name |
| supplier | string | yes | - | Supplier name |
| price | float | yes | 0 | Unit price |
| availability | string | no | "unknown" | in_stock, limited, out_of_stock, unknown |
| url | string | no | "" | Supplier URL |
| createdAt | string | yes | now() | ISO timestamp |

**Indexes:**
- `userId` (key)
- `createdAt` (key)

---

### Collection: `code_lookups`

| Attribute | Type | Required | Default | Description |
|---|---|---|---|---|
| lookupId | string | yes | - | Document $id |
| userId | string | yes | - | Owner user ID |
| question | string | yes | - | User's question |
| answer | string | yes | - | AI-generated answer |
| codeReference | string | yes | - | NEC/code section reference |
| section | string | no | "" | Section name |
| createdAt | string | yes | now() | ISO timestamp |

**Indexes:**
- `userId` (key)
- `createdAt` (key)

---

### Collection: `messages`

| Attribute | Type | Required | Default | Description |
|---|---|---|---|---|
| messageId | string | yes | - | Document $id |
| jobId | string | no | "" | Associated job ID |
| userId | string | yes | - | Owner user ID |
| clientPhone | string | yes | - | Client phone number |
| clientName | string | no | "" | Client name |
| direction | string | yes | - | inbound, outbound |
| content | string | yes | - | Message text |
| aiGenerated | boolean | no | false | Whether AI generated this message |
| sentAt | string | yes | now() | ISO timestamp |

**Indexes:**
- `userId` (key)
- `clientPhone` (key)
- `sentAt` (key)

---

## Cloudinary Folders

| Folder | Purpose | Resource Type |
|---|---|---|
| `blue-collar-ai/pdfs` | Generated quote and invoice PDFs | raw |
| `blue-collar-ai/avatars` | User profile images | image |
| `blue-collar-ai/documents` | General document uploads | auto |

---

## Relationships

```
users (1) ──── (N) jobs
users (1) ──── (N) quotes
users (1) ──── (N) invoices
users (1) ──── (N) parts
users (1) ──── (N) code_lookups
users (1) ──── (N) messages

jobs (1) ──── (N) quotes
jobs (1) ──── (N) invoices
jobs (1) ──── (N) messages

quotes (1) ──── (0..1) invoices (optional link)
```

---

## Appwrite Permissions

All collections use these permission rules:

| Permission | Read | Write | Create | Delete |
|---|---|---|---|---|
| Users collection | User only | User only | User only | User only |
| All other collections | User only | User only | User only | User only |

**Rule format:** `user:{userId}` for all CRUD operations. Users can only access their own data.

---

## Environment Variables

See `.env.example` for all required Appwrite environment variables.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_APPWRITE_ENDPOINT` | Appwrite API endpoint |
| `NEXT_PUBLIC_APPWRITE_PROJECT_ID` | Appwrite project ID |
| `NEXT_PUBLIC_APPWRITE_DATABASE_ID` | Database ID |
| `NEXT_PUBLIC_APPWRITE_COLLECTION_*` | Collection IDs for each collection |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned upload preset |
