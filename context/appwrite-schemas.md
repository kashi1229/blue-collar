# Appwrite Database Schemas — Blue-Collar AI

## Table of Contents

1. [Overview](#overview)
2. [Collection: users](#collection-users)
3. [Collection: jobs](#collection-jobs)
4. [Collection: quotes](#collection-quotes)
5. [Collection: invoices](#collection-invoices)
6. [Collection: parts](#collection-parts)
7. [Collection: code_lookups](#collection-code_lookups)
8. [Collection: messages](#collection-messages)
9. [All Indexes — Detailed Reference](#all-indexes--detailed-reference)
10. [All Relationships — Detailed Reference](#all-relationships--detailed-reference)
11. [All Permissions — Detailed Reference](#all-permissions--detailed-reference)
12. [Cloudinary Storage](#cloudinary-storage)
13. [Environment Variables](#environment-variables)
14. [Missing Fields — Phase 33 Audit](#missing-fields--phase-33-audit)

---

## Overview

| Item | Value |
|---|---|
| **Database Name** | `blue-collar-ai` |
| **Total Collections** | 11 (7 core + 4 admin) |
| **Auth Provider** | Appwrite Cloud |
| **File Storage** | Cloudinary |
| **Total Indexes** | 19 (across all collections) |
| **Total Relationships** | 10 (foreign key links) |

### Collections Summary

| Collection | Purpose | Records Per User |
|---|---|---|
| `users` | User profiles and business info | 1 |
| `jobs` | Job records (central hub) | Many |
| `quotes` | Generated price quotes (links parts to jobs via `jobId` + `items`) | Many |
| `invoices` | Generated invoices (links parts to jobs via `jobId` + `items`) | Many |
| `parts` | Parts search history | Many |
| `code_lookups` | Building code search history | Many |
| `messages` | Client text messages | Many |
| `announcements` | Admin announcements (platform-wide) | Global |
| `invitations` | Admin invitation links | Global |
| `adminContent` | Theme & content settings | Global |
| `analytics` | Daily platform analytics | Global |

---

## Required Attributes — Setup Checklist

> **IMPORTANT:** The attributes below MUST be created in the Appwrite Console
> before the application will work. The code does NOT query on `createdAt` or
> `sentAt` (they may not exist), but documents are created with these fields.
> If they don't exist in the schema, Appwrite silently ignores them on write
> but throws 400 errors on query.

### Attributes to Create in Appwrite Console

| Collection | Attribute | Type | Size | Required | Default |
|---|---|---|---|---|---|
| `users` | `businessName` | String | 256 | No | `""` |
| `users` | `trade` | String | 50 | No | `"electrician"` |
| `users` | `serviceArea` | String | 256 | No | `""` |
| `users` | `phone` | String | 50 | No | `""` |
| `users` | `plan` | String | 50 | No | `"free"` |
| `users` | `avatarUrl` | String | 2048 | No | `""` |
| `users` | `role` | String | 50 | No | `"user"` |
| `users` | `createdAt` | String | 30 | No | `""` |
| `users` | `stripeCustomerId` | String | 256 | No | `""` |
| `users` | `stripeSubscriptionId` | String | 256 | No | `""` |
| `users` | `subscriptionStatus` | String | 50 | No | `""` |
| `users` | `currentPeriodEnd` | String | 30 | No | `""` |
| `users` | `notifyEmail` | String | 10 | No | `"true"` |
| `users` | `notifySms` | String | 10 | No | `"true"` |
| `users` | `notifyPush` | String | 10 | No | `"false"` |
| `users` | `notifyMarketing` | String | 10 | No | `"false"` |
| `jobs` | `createdAt` | String | 30 | No | `""` |
| `jobs` | `completedAt` | String | 30 | No | `""` |
| `quotes` | `createdAt` | String | 30 | No | `""` |
| `invoices` | `createdAt` | String | 30 | No | `""` |
| `invoices` | `paidAt` | String | 30 | No | `""` |
| `parts` | `createdAt` | String | 30 | No | `""` |
| `code_lookups` | `createdAt` | String | 30 | No | `""` |
| `messages` | `sentAt` | String | 30 | No | `""` |

### How to Add

1. Go to **Appwrite Console** → **Database** → select your database
2. Click a **collection** → **Attributes** tab
3. Click **Create Attribute** → **String**
4. Enter the attribute key, set size, uncheck Required, leave default empty
5. Repeat for each missing attribute

### Code Behavior Without These Attributes

- **Writes:** Appwrite silently ignores unknown attributes — documents save fine
- **Queries:** Appwrite returns `400 No Appwrite project was specified` (misleading)
- **Reads:** Missing attributes return `undefined` — code uses fallbacks

---

## Collection: users

### Purpose

Stores user profile and business information. This is the root collection — every other collection references users by their `$id`.

### Attributes

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Appwrite document ID. Used as `userId` in all other collections. |
| 2 | `email` | string | yes | - | User email address. Comes from Appwrite Auth during registration. |
| 3 | `name` | string | yes | - | User full name. Comes from Appwrite Auth during registration. |
| 4 | `businessName` | string | no | `""` | Business or company name. Set during onboarding. |
| 5 | `trade` | string | no | `"electrician"` | Primary trade. One of: `electrician`, `plumber`, `hvac`, `general`. |
| 6 | `serviceArea` | string | no | `""` | City and State where the user operates (e.g., "Austin, TX"). |
| 7 | `phone` | string | no | `""` | Business phone number. |
| 8 | `plan` | string | no | `"free"` | Subscription plan. One of: `free`, `starter`, `pro`, `business`. |
| 9 | `avatarUrl` | string | no | `""` | Cloudinary avatar image URL. |
| 10 | `createdAt` | string | yes | `now()` | ISO 8601 timestamp of when the user was created. |
| 11 | `stripeCustomerId` | string | no | `""` | Stripe customer ID for subscription billing. |
| 12 | `stripeSubscriptionId` | string | no | `""` | Stripe subscription ID for active plan. |
| 13 | `subscriptionStatus` | string | no | `""` | Subscription status: `active`, `canceled`, `past_due`, `trialing`, or empty. |
| 14 | `currentPeriodEnd` | string | no | `""` | ISO 8601 timestamp of current billing period end. |
| 15 | `notifyEmail` | string | no | `"true"` | Email notification preference. `"true"` or `"false"`. |
| 16 | `notifySms` | string | no | `"true"` | SMS notification preference. `"true"` or `"false"`. |
| 17 | `notifyPush` | string | no | `"false"` | Push notification preference. `"true"` or `"false"`. |
| 18 | `notifyMarketing` | string | no | `"false"` | Marketing email preference. `"true"` or `"false"`. |
| 19 | `role` | string | no | `"user"` | User role. `"user"` (default) or `"super_admin"` for admin access. |

### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `userId` | unique | `$id` | Fast lookup by document ID. Prevents duplicate user records. |
| 2 | `email` | unique | `email` | Fast lookup during login. Prevents duplicate accounts with same email. |

### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `user:{userId}` | Only the document owner |
| **Write** | `user:{userId}` | Only the document owner |
| **Create** | `user:{userId}` | Any authenticated user (document owner = creator) |
| **Delete** | `user:{userId}` | Only the document owner |

### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/database.ts` | `createUser()` | createDocument | N/A |
| `lib/database.ts` | `getUser()` | getDocument | by `$id` |
| `lib/database.ts` | `updateUser()` | updateDocument | by `$id` |

### Notes

- User data is stored in **two places**: Appwrite Auth (name, email) and the `users` collection (businessName, trade, serviceArea, phone, plan, avatarUrl, notifyEmail, notifySms, notifyPush, notifyMarketing).
- `lib/auth.ts` reads from the Appwrite Auth session, not the database collection, for the current user.
- The `users` collection stores persistent business data that survives session changes.
- Notification preferences are stored as `"true"`/`"false"` strings (not booleans) because Appwrite Auth prefs only supports string values.

---

## Collection: jobs

### Purpose

Central hub collection. Every quote, invoice, and message connects back to a job. The job lifecycle drives the entire application flow.

### Attributes

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `userId` | string | yes | - | Owner's user ID. Foreign key to `users.$id`. |
| 3 | `title` | string | yes | - | Job title (e.g., "Kitchen Rewiring", "Panel Upgrade") |
| 4 | `description` | string | no | `""` | Detailed job description |
| 5 | `status` | string | no | `"draft"` | Current job status. See lifecycle below. |
| 6 | `clientName` | string | no | `""` | Client's full name |
| 7 | `clientEmail` | string | no | `""` | Client's email address |
| 8 | `clientPhone` | string | no | `""` | Client's phone number |
| 9 | `address` | string | no | `""` | Job site physical address |
| 10 | `quoteAmount` | float | no | `0` | Total dollar amount of the most recent quote |
| 11 | `invoiceAmount` | float | no | `0` | Total dollar amount of the generated invoice |
| 12 | `createdAt` | string | yes | `now()` | ISO 8601 timestamp |
| 13 | `completedAt` | string | no | `null` | ISO 8601 timestamp. Set when status becomes `completed`. |

### Job Status Lifecycle

```
draft ──→ quoted ──→ in_progress ──→ completed ──→ invoiced ──→ paid
  │          │            │
  │          │            └── can go back to in_progress
  │          └── can be declined (goes back to draft)
  └── can be deleted at this stage
```

| Status | Value | Meaning | Can Transition To |
|---|---|---|---|
| Draft | `"draft"` | Job created, no quote yet | `quoted`, deleted |
| Quoted | `"quoted"` | Quote sent to client | `in_progress`, `draft` (if declined) |
| In Progress | `"in_progress"` | Work has started on site | `completed` |
| Completed | `"completed"` | Work finished, awaiting invoicing | `invoiced` |
| Invoiced | `"invoiced"` | Invoice sent to client | `paid` |
| Paid | `"paid"` | Payment received (terminal state) | None |

### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `userId` | key | `userId` | Fetch all jobs belonging to a specific user. Primary query for job list page. |
| 2 | `status` | key | `status` | Filter jobs by status. Used by filter tabs (All, Active, Completed, etc.). |
| 3 | `userId_createdAt` | compound | `userId` + `createdAt DESC` | Fetch a user's jobs sorted by newest first. Combines ownership + ordering in one index. |

### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `user:{userId}` | Only the document owner |
| **Write** | `user:{userId}` | Only the document owner |
| **Create** | `user:{userId}` | Any authenticated user |
| **Delete** | `user:{userId}` | Only the document owner |

### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/database.ts` | `createJob()` | createDocument | N/A |
| `lib/database.ts` | `getJobs()` | listDocuments | `Query.equal('userId', userId), Query.orderDesc('createdAt')` + optional extra queries |
| `lib/database.ts` | `getJob()` | getDocument | by `$id` |
| `lib/database.ts` | `updateJob()` | updateDocument | by `$id` |
| `lib/database.ts` | `deleteJob()` | deleteDocument | by `$id` |
| `app/(dashboard)/dashboard/page.tsx` | stats | calls `getJobs()` | for dashboard statistics |
| `app/(dashboard)/jobs/page.tsx` | list | calls `getJobs()` | with status filter |

---

## Collection: quotes

### Purpose

Generated by the Voice Estimator feature. A job can have multiple quotes (revisions). Each quote contains line items stored as serialized JSON strings.

### Attributes

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `jobId` | string | yes | - | Parent job ID. Foreign key to `jobs.$id`. |
| 3 | `userId` | string | yes | - | Owner's user ID. Foreign key to `users.$id`. |
| 4 | `items` | string[] | yes | `[]` | JSON-serialized LineItem objects. See LineItem schema below. |
| 5 | `subtotal` | float | yes | `0` | Sum of all line item totals (before tax) |
| 6 | `tax` | float | yes | `0` | Tax amount (subtotal × taxRate) |
| 7 | `taxRate` | float | yes | `0.08` | Tax rate. Default is 8%. |
| 8 | `total` | float | yes | `0` | Final amount (subtotal + tax) |
| 9 | `pdfUrl` | string | no | `""` | Cloudinary URL to the generated PDF document |
| 10 | `status` | string | no | `"draft"` | Quote status: `draft`, `sent`, `accepted`, `declined` |
| 11 | `notes` | string | no | `""` | Additional notes or terms |
| 12 | `createdAt` | string | yes | `now()` | ISO 8601 timestamp |

### LineItem Schema

Each item in the `items` array is a JSON-serialized string with this structure:

```json
{
  "id": "string (unique per item)",
  "description": "string (e.g., 'Remove existing 200A panel')",
  "quantity": 1,
  "unitPrice": 0.00,
  "total": 0.00
}
```

**Why JSON strings?** Appwrite does not support nested objects or arrays of objects. Line items are serialized as JSON strings within the `items` string array. The application parses them client-side using `JSON.parse()`.

### Quote Status Values

| Status | Value | Meaning |
|---|---|---|
| Draft | `"draft"` | Quote created, not yet sent to client |
| Sent | `"sent"` | Quote sent to client, awaiting response |
| Accepted | `"accepted"` | Client accepted the quote |
| Declined | `"declined"` | Client declined the quote |

### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `jobId` | key | `jobId` | Fetch all quotes for a specific job. Used on job detail page. |
| 2 | `userId` | key | `userId` | Fetch all quotes for a user. Used for dashboard stats. |
| 3 | `status` | key | `status` | Filter quotes by status (e.g., all sent quotes). |

### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `user:{userId}` | Only the document owner |
| **Write** | `user:{userId}` | Only the document owner |
| **Create** | `user:{userId}` | Any authenticated user |
| **Delete** | `user:{userId}` | Only the document owner |

### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/database.ts` | `createQuote()` | createDocument | N/A |
| `lib/database.ts` | `getQuotes()` | listDocuments | `Query.equal('jobId', jobId), Query.orderDesc('createdAt')` |
| `lib/database.ts` | `getQuote()` | getDocument | by `$id` |
| `lib/database.ts` | `updateQuote()` | updateDocument | by `$id` |

---

## Collection: invoices

### Purpose

Generated from completed jobs or accepted quotes. Links to Stripe for payment processing. Invoices are financial records that should never be deleted once sent.

### Attributes

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `jobId` | string | no | `""` | Parent job ID. Foreign key to `jobs.$id`. Optional — blank invoices may not be linked to a job. |
| 3 | `userId` | string | yes | - | Owner's user ID. Foreign key to `users.$id`. |
| 4 | `quoteId` | string | no | `""` | Source quote ID. Foreign key to `quotes.$id`. Optional link. |
| 5 | `clientName` | string | no | `""` | Client's full name |
| 6 | `clientEmail` | string | no | `""` | Client's email address |
| 7 | `clientPhone` | string | no | `""` | Client's phone number |
| 8 | `items` | string[] | yes | `[]` | JSON-serialized LineItem objects (same schema as quotes) |
| 9 | `subtotal` | float | yes | `0` | Sum of line item totals |
| 10 | `tax` | float | yes | `0` | Tax amount |
| 11 | `taxRate` | float | yes | `0.08` | Tax rate |
| 12 | `total` | float | yes | `0` | Final amount (subtotal + tax) |
| 13 | `stripePaymentId` | string | no | `""` | Stripe Checkout Session ID or Payment Intent ID |
| 14 | `status` | string | no | `"draft"` | Invoice status (see values below) |
| 15 | `dueDate` | string | yes | - | ISO 8601 timestamp of payment due date |
| 16 | `notes` | string | no | `""` | Payment terms or notes |
| 17 | `createdAt` | string | yes | `now()` | ISO 8601 timestamp |
| 18 | `paidAt` | string | no | `null` | ISO 8601 timestamp. Set when Stripe webhook confirms payment. |

### Invoice Status Values

| Status | Value | Meaning |
|---|---|---|
| Draft | `"draft"` | Invoice created, not yet sent |
| Sent | `"sent"` | Invoice sent to client, awaiting payment |
| Paid | `"paid"` | Payment received and confirmed by Stripe |
| Overdue | `"overdue"` | Payment past due date |
| Void | `"void"` | Invoice cancelled (never delete — keep for audit trail) |

### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `userId` | key | `userId` | Fetch all invoices for a user. Primary query for invoice list. |
| 2 | `jobId` | key | `jobId` | Find invoice(s) linked to a specific job. |
| 3 | `status` | key | `status` | Filter invoices by payment status (e.g., all overdue). |
| 4 | `userId_status` | compound | `userId` + `status` | Fetch a user's invoices filtered by status. Optimizes filter tabs. |

### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `user:{userId}` | Only the document owner |
| **Write** | `user:{userId}` | Only the document owner |
| **Create** | `user:{userId}` | Any authenticated user |
| **Delete** | `user:{userId}` | Only the document owner |

**Special Rule:** Invoices with status `sent` or `paid` should not be edited or deleted in the application. This is enforced in the UI, not at the database level.

### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/database.ts` | `createInvoice()` | createDocument | N/A |
| `lib/database.ts` | `getInvoices()` | listDocuments | `Query.equal('userId', userId), Query.orderDesc('createdAt')` |
| `lib/database.ts` | `getInvoice()` | getDocument | by `$id` |
| `lib/database.ts` | `updateInvoice()` | updateDocument | by `$id` (used by Stripe webhook) |

---

## Collection: parts

### Purpose

Stores parts search history. Each record represents one AI-powered parts lookup. Users can reference past searches to reorder the same parts.

### Attributes

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `userId` | string | yes | - | Owner's user ID. Foreign key to `users.$id`. |
| 3 | `description` | string | yes | - | Original search query or part description |
| 4 | `partNumber` | string | yes | - | AI-identified part number (e.g., "QO230") |
| 5 | `name` | string | yes | - | Full part name (e.g., "Square D QO230 30-Amp Breaker") |
| 6 | `supplier` | string | yes | - | Supplier name (e.g., "Home Depot", "Lowes") |
| 7 | `price` | float | yes | `0` | Unit price in USD |
| 8 | `availability` | string | no | `"unknown"` | Stock status (see values below) |
| 9 | `url` | string | no | `""` | Supplier product page URL |
| 10 | `createdAt` | string | yes | `now()` | ISO 8601 timestamp |

### Availability Values

| Value | Meaning |
|---|---|
| `"in_stock"` | Part is in stock and available |
| `"limited"` | Limited stock remaining |
| `"out_of_stock"` | Part is currently unavailable |
| `"unknown"` | Availability not determined |

### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `userId` | key | `userId` | Fetch all part lookups for a user. |
| 2 | `createdAt` | key | `createdAt` | Order lookups by date (newest first). |

### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `user:{userId}` | Only the document owner |
| **Write** | `user:{userId}` | Only the document owner |
| **Create** | `user:{userId}` | Any authenticated user |
| **Delete** | `user:{userId}` | Only the document owner |

### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/database.ts` | `createPartLookup()` | createDocument | N/A |
| `lib/database.ts` | `getPartLookups()` | listDocuments | `Query.equal('userId', userId), Query.orderDesc('createdAt')` |

---

## Collection: code_lookups

### Purpose

Stores NEC and building code search history. Each record represents one AI-powered code lookup. Users can reference past lookups without re-asking.

### Attributes

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `userId` | string | yes | - | Owner's user ID. Foreign key to `users.$id`. |
| 3 | `question` | string | yes | - | User's original question (e.g., "What is the code for GFCI in a bathroom?") |
| 4 | `answer` | string | yes | - | AI-generated answer text |
| 5 | `codeReference` | string | yes | - | NEC/code section reference (e.g., "NEC 210.11(C)(1)") |
| 6 | `section` | string | no | `""` | Section name (e.g., "Branch Circuits Required") |
| 7 | `createdAt` | string | yes | `now()` | ISO 8601 timestamp |
| 8 | `saved` | boolean | no | `false` | Whether user bookmarked this lookup. **Currently unused — stored in localStorage instead. See Missing Fields below.** |

### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `userId` | key | `userId` | Fetch all code lookups for a user. |
| 2 | `createdAt` | key | `createdAt` | Order lookups by date (newest first). |

### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `user:{userId}` | Only the document owner |
| **Write** | `user:{userId}` | Only the document owner |
| **Create** | `user:{userId}` | Any authenticated user |
| **Delete** | `user:{userId}` | Only the document owner |

### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/database.ts` | `createCodeLookup()` | createDocument | N/A |
| `lib/database.ts` | `getCodeLookups()` | listDocuments | `Query.equal('userId', userId), Query.orderDesc('createdAt')` |

---

## Collection: messages

### Purpose

Stores client text messages. Grouped by `clientPhone` to form conversation threads. Supports both inbound (from client) and outbound (from electrician or AI) messages.

### Attributes

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `jobId` | string | no | `""` | Associated job ID. Foreign key to `jobs.$id`. Optional. |
| 3 | `userId` | string | yes | - | Owner's user ID. Foreign key to `users.$id`. |
| 4 | `clientPhone` | string | yes | - | Client's phone number. This is the conversation key. |
| 5 | `clientName` | string | no | `""` | Client's name |
| 6 | `direction` | string | yes | - | Message direction (see values below) |
| 7 | `content` | string | yes | - | Message text content |
| 8 | `aiGenerated` | boolean | no | `false` | Whether AI auto-generated this message |
| 9 | `sentAt` | string | yes | `now()` | ISO 8601 timestamp |

### Direction Values

| Value | Meaning | Display Side |
|---|---|---|
| `"inbound"` | Message received from client | Left side (neutral bg) |
| `"outbound"` | Message sent by electrician or AI | Right side (brand bg) |

### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `userId` | key | `userId` | Fetch all messages for a user. |
| 2 | `clientPhone` | key | `clientPhone` | Fetch all messages for a specific phone number (conversation thread). |
| 3 | `sentAt` | key | `sentAt` | Order messages chronologically for chat display. |

### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `user:{userId}` | Only the document owner |
| **Write** | `user:{userId}` | Only the document owner |
| **Create** | `user:{userId}` | Any authenticated user |
| **Delete** | `user:{userId}` | Only the document owner |

### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/database.ts` | `createMessage()` | createDocument | N/A |
| `lib/database.ts` | `getMessages()` | listDocuments | `Query.equal('userId', userId), Query.orderAsc('sentAt')` |
| `lib/database.ts` | `getMessages()` (+ filter) | listDocuments | + `Query.equal('jobId', jobFilters[0])` |

### Important Notes

- Messages are grouped by `clientPhone`, NOT by `jobId`. A client can have one conversation thread spanning multiple jobs.
- `jobId` is optional — not all messages are job-specific (e.g., general inquiries).
- `aiGenerated` flag is used to display the sparkle indicator on AI-suggested messages in the UI.

---

## All Indexes — Detailed Reference

### Complete Index List

| # | Collection | Index Name | Type | Attributes | Purpose |
|---|---|---|---|---|---|
| 1 | `users` | `userId` | unique | `$id` | Prevent duplicate users. Fast auth lookup. |
| 2 | `users` | `email` | unique | `email` | Login lookup. Prevent duplicate accounts. |
| 3 | `jobs` | `userId` | key | `userId` | Fetch all jobs for a user |
| 4 | `jobs` | `status` | key | `status` | Filter jobs by status |
| 5 | `jobs` | `userId_createdAt` | compound | `userId` + `createdAt DESC` | User's jobs, newest first |
| 6 | `quotes` | `jobId` | key | `jobId` | All quotes for a job |
| 7 | `quotes` | `userId` | key | `userId` | All quotes for a user |
| 8 | `quotes` | `status` | key | `status` | Filter quotes by status |
| 9 | `invoices` | `userId` | key | `userId` | All invoices for a user |
| 10 | `invoices` | `jobId` | key | `jobId` | Invoice(s) for a job |
| 11 | `invoices` | `status` | key | `status` | Filter invoices by status |
| 12 | `invoices` | `userId_status` | compound | `userId` + `status` | User's invoices filtered by status |
| 13 | `parts` | `userId` | key | `userId` | All parts for a user |
| 14 | `parts` | `createdAt` | key | `createdAt` | Order parts by date |
| 15 | `code_lookups` | `userId` | key | `userId` | All code lookups for a user |
| 16 | `code_lookups` | `createdAt` | key | `createdAt` | Order code lookups by date |
| 17 | `messages` | `userId` | key | `userId` | All messages for a user |
| 18 | `messages` | `clientPhone` | key | `clientPhone` | Conversation thread by phone |
| 19 | `messages` | `sentAt` | key | `sentAt` | Order messages chronologically |

### Index Types Explained

| Type | Meaning | Example |
|---|---|---|
| **unique** | Values must be unique across all documents. Prevents duplicates. | `users.email` — no two users with same email |
| **key** | Standard index for fast lookups. Allows duplicate values. | `jobs.userId` — many jobs can share same userId |
| **compound** | Index on multiple attributes. Optimizes queries that filter/sort by both. | `jobs.userId_createdAt` — "my jobs, newest first" |

### Query-to-Index Mapping

Every actual query in the codebase and which index it uses:

| Code Location | Query | Index Used |
|---|---|---|
| `database.ts:getJobs()` | `Query.equal('userId', userId), Query.orderDesc('createdAt')` | `jobs.userId_createdAt` |
| `database.ts:getQuotes()` | `Query.equal('jobId', jobId), Query.orderDesc('createdAt')` | `quotes.jobId` |
| `database.ts:getInvoices()` | `Query.equal('userId', userId), Query.orderDesc('createdAt')` | `invoices.userId` |
| `database.ts:getPartLookups()` | `Query.equal('userId', userId), Query.orderDesc('createdAt')` | `parts.userId` |
| `database.ts:getCodeLookups()` | `Query.equal('userId', userId), Query.orderDesc('createdAt')` | `code_lookups.userId` |
| `database.ts:getMessages()` | `Query.equal('userId', userId), Query.orderAsc('sentAt')` | `messages.userId` |
| `database.ts:getMessages(+filter)` | `Query.equal('jobId', jobFilters[0])` | `messages.jobId` (missing) |

### Missing Indexes (Recommended)

| # | Collection | Recommended Index | Type | Reason |
|---|---|---|---|---|
| 1 | `quotes` | `userId_createdAt` | compound | `getQuotes` filters by userId + orders by createdAt |
| 2 | `parts` | `userId_createdAt` | compound | `getPartLookups` filters by userId + orders by createdAt |
| 3 | `code_lookups` | `userId_createdAt` | compound | `getCodeLookups` filters by userId + orders by createdAt |
| 4 | `messages` | `jobId` | key | `getMessages` with job filter queries this field |
| 5 | `messages` | `userId_sentAt` | compound | `getMessages` filters by userId + orders by sentAt |

---

## All Relationships — Detailed Reference

### Relationship Diagram

```
                         ┌─────────────────┐
                         │     users       │
                         │                 │
                         │  $id (PK)       │
                         │  email (unique) │
                         │  name           │
                         │  businessName   │
                         │  trade          │
                         │  serviceArea    │
                         │  phone          │
                         │  plan           │
                         │  avatarUrl      │
                         │  notifyEmail    │
                         │  notifySms      │
                         │  notifyPush     │
                         │  notifyMarketing│
                         └────────┬────────┘
                                  │
          ┌───────────┬───────────┼───────────┬───────────┬───────────┐
          │           │           │           │           │           │
          ▼           ▼           ▼           ▼           ▼           ▼
   ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
   │   jobs   │ │  quotes  │ │ invoices │ │  parts   │ │  code_   │ │ messages │
   │          │ │          │ │          │ │          │ │ lookups  │ │          │
   │ $id (PK) │ │ $id (PK) │ │ $id (PK) │ │ $id (PK) │ │ $id (PK) │ │ $id (PK) │
   │ userId ──┤ │ userId ──┤ │ userId ──┤ │ userId ──┤ │ userId ──┤ │ userId ──┤
   │ title    │ │ jobId ───┤ │ jobId ───┤ │ desc     │ │ question │ │ jobId    │
   │ status   │ │ items[]  │ │ quoteId  │ │ partNum  │ │ answer   │ │ clientPh │
   │ client*  │ │ total    │ │ client*  │ │ name     │ │ codeRef  │ │ direction│
   │ address  │ │ status   │ │ items[]  │ │ supplier │ │ section  │ │ content  │
   │ amounts  │ │ pdfUrl   │ │ total    │ │ price    │ │          │ │ aiGen    │
   │          │ │ notes    │ │ stripeId │ │ availab  │ │          │ │ sentAt   │
   └──────────┘ └──────────┘ │ dueDate  │ └──────────┘ └──────────┘ └──────────┘
                              │ paidAt   │
                              └──────────┘
```

### Complete Foreign Key List

| # | Parent Collection | Child Collection | FK Field in Child | Relationship Type | Required? |
|---|---|---|---|---|---|
| 1 | `users` | `jobs` | `jobs.userId` | 1:N | Yes |
| 2 | `users` | `quotes` | `quotes.userId` | 1:N | Yes |
| 3 | `users` | `invoices` | `invoices.userId` | 1:N | Yes |
| 4 | `users` | `parts` | `parts.userId` | 1:N | Yes |
| 5 | `users` | `code_lookups` | `code_lookups.userId` | 1:N | Yes |
| 6 | `users` | `messages` | `messages.userId` | 1:N | Yes |
| 7 | `jobs` | `quotes` | `quotes.jobId` | 1:N | Yes |
| 8 | `jobs` | `invoices` | `invoices.jobId` | 1:N | Yes |
| 9 | `jobs` | `messages` | `messages.jobId` | 1:N | No (optional) |
| 10 | `quotes` | `invoices` | `invoices.quoteId` | 0..1 | No (optional) |

### Relationship #1: users → jobs (1:N)

| Property | Value |
|---|---|
| **Parent** | `users` |
| **Child** | `jobs` |
| **FK Field** | `jobs.userId` |
| **Type** | One-to-Many |
| **Required** | Yes — every job must have an owner |
| **Delete Behavior** | No cascade. Deleting a user orphans their jobs. Application must handle cleanup. |
| **Query Pattern** | `Query.equal('userId', userId)` |
| **Business Rule** | Every job belongs to exactly one user. Users can only see their own jobs. |

### Relationship #2: users → quotes (1:N)

| Property | Value |
|---|---|
| **Parent** | `users` |
| **Child** | `quotes` |
| **FK Field** | `quotes.userId` |
| **Type** | One-to-Many |
| **Required** | Yes |
| **Delete Behavior** | No cascade. Deleting a user orphans their quotes. |
| **Query Pattern** | `Query.equal('userId', userId)` |
| **Business Rule** | Every quote belongs to exactly one user. Used for dashboard stats. |

### Relationship #3: users → invoices (1:N)

| Property | Value |
|---|---|
| **Parent** | `users` |
| **Child** | `invoices` |
| **FK Field** | `invoices.userId` |
| **Type** | One-to-Many |
| **Required** | Yes |
| **Delete Behavior** | No cascade. Deleting a user orphans their invoices. |
| **Query Pattern** | `Query.equal('userId', userId)` |
| **Business Rule** | Every invoice belongs to exactly one user. Financial records should be preserved. |

### Relationship #4: users → parts (1:N)

| Property | Value |
|---|---|
| **Parent** | `users` |
| **Child** | `parts` |
| **FK Field** | `parts.userId` |
| **Type** | One-to-Many |
| **Required** | Yes |
| **Delete Behavior** | No cascade. Deleting a user orphans their part lookups. |
| **Query Pattern** | `Query.equal('userId', userId)` |
| **Business Rule** | Parts history is per-user. |

### Relationship #5: users → code_lookups (1:N)

| Property | Value |
|---|---|
| **Parent** | `users` |
| **Child** | `code_lookups` |
| **FK Field** | `code_lookups.userId` |
| **Type** | One-to-Many |
| **Required** | Yes |
| **Delete Behavior** | No cascade. Deleting a user orphans their code lookups. |
| **Query Pattern** | `Query.equal('userId', userId)` |
| **Business Rule** | Code lookup history is per-user. |

### Relationship #6: users → messages (1:N)

| Property | Value |
|---|---|
| **Parent** | `users` |
| **Child** | `messages` |
| **FK Field** | `messages.userId` |
| **Type** | One-to-Many |
| **Required** | Yes |
| **Delete Behavior** | No cascade. Deleting a user orphans their messages. |
| **Query Pattern** | `Query.equal('userId', userId)` |
| **Business Rule** | Messages belong to the electrician, not the client. |

### Relationship #7: jobs → quotes (1:N)

| Property | Value |
|---|---|
| **Parent** | `jobs` |
| **Child** | `quotes` |
| **FK Field** | `quotes.jobId` |
| **Type** | One-to-Many |
| **Required** | Yes — every quote must be for a job |
| **Delete Behavior** | No cascade. Deleting a job orphans its quotes. |
| **Query Pattern** | `Query.equal('jobId', jobId)` |
| **Business Rule** | A job can have multiple quotes (revisions). The most recent quote is typically displayed. |

### Relationship #8: jobs → invoices (1:N)

| Property | Value |
|---|---|
| **Parent** | `jobs` |
| **Child** | `invoices` |
| **FK Field** | `invoices.jobId` |
| **Type** | One-to-Many |
| **Required** | Yes — every invoice must be for a job |
| **Delete Behavior** | No cascade. Deleting a job orphans its invoices. |
| **Query Pattern** | `Query.equal('jobId', jobId)` |
| **Business Rule** | Typically 1 invoice per job, but schema allows multiples (e.g., partial invoices, change orders). |

### Relationship #9: jobs → messages (1:N, optional)

| Property | Value |
|---|---|
| **Parent** | `jobs` |
| **Child** | `messages` |
| **FK Field** | `messages.jobId` |
| **Type** | One-to-Many (optional) |
| **Required** | No — `jobId` is optional in messages |
| **Delete Behavior** | No cascade. Deleting a job makes its messages unlinked (jobId becomes empty). |
| **Query Pattern** | `Query.equal('jobId', jobId)` |
| **Business Rule** | Not all messages are job-related. General inquiries may not have a job link. |

### Relationship #10: quotes → invoices (0..1, optional)

| Property | Value |
|---|---|
| **Parent** | `quotes` |
| **Child** | `invoices` |
| **FK Field** | `invoices.quoteId` |
| **Type** | Optional One-to-One |
| **Required** | No — `quoteId` is optional in invoices |
| **Delete Behavior** | No cascade. Deleting a quote removes the link from any associated invoice. |
| **Query Pattern** | Not directly queried. Used for data lineage only. |
| **Business Rule** | When a quote is accepted and converted to an invoice, the invoice links back to the source quote for traceability. Not all invoices come from quotes (some are created manually). |

---

## All Permissions — Detailed Reference

### Permission Model

Appwrite uses a **role-based permission system**. Each document has four permission operations: Read, Write, Create, Delete. Each operation can have one or more rules.

### Permission Rules Used in This Project

| Rule | Meaning |
|---|---|
| `user:{userId}` | Only the user with this specific ID can perform the operation |
| `users` | Any authenticated user can perform the operation |
| `role:member` | Any user with the "member" role can perform the operation |

### Permissions by Collection

#### users Collection

| Operation | Rule | Explanation |
|---|---|---|
| **Read** | `user:{userId}` | Only the user can read their own profile. No other user can see it. |
| **Write** | `user:{userId}` | Only the user can update their own profile. |
| **Create** | `user:{userId}` | Any authenticated user can create a user document. The creator becomes the owner. |
| **Delete** | `user:{userId}` | Only the user can delete their own profile. |

**Result:** Complete profile isolation. User A cannot read, update, or delete User B's profile.

#### jobs Collection

| Operation | Rule | Explanation |
|---|---|---|
| **Read** | `user:{userId}` | Only the job owner can read the job. |
| **Write** | `user:{userId}` | Only the job owner can update the job. |
| **Create** | `user:{userId}` | Any authenticated user can create a job. They become the owner. |
| **Delete** | `user:{userId}` | Only the job owner can delete the job. |

**Result:** Users can only see and manage their own jobs. No cross-user visibility.

#### quotes Collection

| Operation | Rule | Explanation |
|---|---|---|
| **Read** | `user:{userId}` | Only the quote owner can read the quote. |
| **Write** | `user:{userId}` | Only the quote owner can update the quote. |
| **Create** | `user:{userId}` | Any authenticated user can create a quote. |
| **Delete** | `user:{userId}` | Only the quote owner can delete the quote. |

**Result:** Quotes are private to the user who created them.

#### invoices Collection

| Operation | Rule | Explanation |
|---|---|---|
| **Read** | `user:{userId}` | Only the invoice owner can read the invoice. |
| **Write** | `user:{userId}` | Only the invoice owner can update the invoice. |
| **Create** | `user:{userId}` | Any authenticated user can create an invoice. |
| **Delete** | `user:{userId}` | Only the invoice owner can delete the invoice. |

**Result:** Financial records are private. Only the invoice creator can view or modify them.

**Note:** Even though the Stripe webhook updates invoices, it uses the server-side Appwrite SDK with an admin key, bypassing user-level permissions.

#### parts Collection

| Operation | Rule | Explanation |
|---|---|---|
| **Read** | `user:{userId}` | Only the user who searched can see their parts history. |
| **Write** | `user:{userId}` | Only the owner can update part records. |
| **Create** | `user:{userId}` | Any authenticated user can save a parts lookup. |
| **Delete** | `user:{userId}` | Only the owner can delete parts from their history. |

**Result:** Parts search history is private per user.

#### code_lookups Collection

| Operation | Rule | Explanation |
|---|---|---|
| **Read** | `user:{userId}` | Only the user who searched can see their code lookup history. |
| **Write** | `user:{userId}` | Only the owner can update code lookup records. |
| **Create** | `user:{userId}` | Any authenticated user can save a code lookup. |
| **Delete** | `user:{userId}` | Only the owner can delete code lookups from their history. |

**Result:** Code lookup history is private per user.

#### messages Collection

| Operation | Rule | Explanation |
|---|---|---|
| **Read** | `user:{userId}` | Only the message owner can read their messages. |
| **Write** | `user:{userId}` | Only the message owner can update messages. |
| **Create** | `user:{userId}` | Any authenticated user can create a message. |
| **Delete** | `user:{userId}` | Only the message owner can delete messages. |

**Result:** Client conversations are private to the electrician. Clients cannot access the system.

### Permission Summary Table

| Collection | Read | Write | Create | Delete | Data Isolation |
|---|---|---|---|---|---|
| `users` | owner only | owner only | any auth user | owner only | Complete |
| `jobs` | owner only | owner only | any auth user | owner only | Complete |
| `quotes` | owner only | owner only | any auth user | owner only | Complete |
| `invoices` | owner only | owner only | any auth user | owner only | Complete |
| `parts` | owner only | owner only | any auth user | owner only | Complete |
| `code_lookups` | owner only | owner only | any auth user | owner only | Complete |
| `messages` | owner only | owner only | any auth user | owner only | Complete |

### Security Implications

1. **No admin access** — There is no admin role. Each user is completely isolated.
2. **No team sharing** — Users cannot share data with other users (would require a team-based permission model).
3. **No public data** — All data is private to the owning user.
4. **Server-side bypass** — API routes running on the server can use the Appwrite Admin SDK to bypass user-level permissions (needed for Stripe webhooks).
5. **Client-side enforcement only** — The permission model is enforced by Appwrite at the API level. The UI respects these permissions but cannot override them.

---

## Cloudinary Storage

### Folder Structure

| # | Folder Path | Purpose | Resource Type | Access |
|---|---|---|---|---|
| 1 | `blue-collar-ai/pdfs` | Generated quote and invoice PDFs | `raw` | Public URL |
| 2 | `blue-collar-ai/avatars` | User profile images | `image` | Public URL (optimized) |
| 3 | `blue-collar-ai/documents` | General document uploads | `auto` | Public URL |

### Upload Functions

| Function | File | Folder | Transformations |
|---|---|---|---|
| `uploadToCloudinary()` | `lib/cloudinary.ts` | configurable | None |
| `uploadImage()` | `lib/cloudinary.ts` | `blue-collar-ai/avatars` | `w_400,h_400,c_fill,g_face` |
| `uploadPDF()` | `lib/cloudinary.ts` | `blue-collar-ai/pdfs` | None |
| `deleteFromCloudinary()` | `lib/cloudinary.ts` | N/A | N/A |
| `getOptimizedUrl()` | `lib/cloudinary.ts` | N/A | Configurable transforms |

### Why Cloudinary?

| Reason | Explanation |
|---|---|
| Free tier | 25GB storage, 25GB bandwidth/month |
| Automatic optimization | Images are auto-compressed and resized |
| CDN delivery | Global CDN for fast PDF/image loading |
| PDF hosting | Raw file upload support for generated PDFs |
| URL transformations | On-the-fly image resizing via URL parameters |

---

## Environment Variables

### Appwrite Variables

| # | Variable | Description | Example Value |
|---|---|---|---|
| 1 | `NEXT_PUBLIC_APPWRITE_ENDPOINT` | Appwrite API endpoint URL | `https://cloud.appwrite.io/v1` |
| 2 | `NEXT_PUBLIC_APPWRITE_PROJECT_ID` | Appwrite project unique ID | `64abc123def456...` |
| 3 | `NEXT_PUBLIC_APPWRITE_DATABASE_ID` | Database unique ID | `64abc456ghi789...` |
| 4 | `NEXT_PUBLIC_APPWRITE_COLLECTION_USERS` | Users collection ID | `64abc789jkl012...` |
| 5 | `NEXT_PUBLIC_APPWRITE_COLLECTION_JOBS` | Jobs collection ID | `64abc012mno345...` |
| 6 | `NEXT_PUBLIC_APPWRITE_COLLECTION_QUOTES` | Quotes collection ID | `64abc345pqr678...` |
| 7 | `NEXT_PUBLIC_APPWRITE_COLLECTION_INVOICES` | Invoices collection ID | `64abc678stu901...` |
| 8 | `NEXT_PUBLIC_APPWRITE_COLLECTION_PARTS` | Parts collection ID | `64abc901vwx234...` |
| 9 | `NEXT_PUBLIC_APPWRITE_COLLECTION_CODE_LOOKUPS` | Code lookups collection ID | `64abc234yza567...` |
| 10 | `NEXT_PUBLIC_APPWRITE_COLLECTION_MESSAGES` | Messages collection ID | `64abc567bcd890...` |

### Cloudinary Variables

| # | Variable | Description | Example Value |
|---|---|---|---|
| 11 | `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `your-cloud-name` |
| 12 | `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Unsigned upload preset name | `blue-collar-ai` |

### OpenAI Variables

| # | Variable | Description | Example Value |
|---|---|---|---|
| 13 | `OPENAI_API_KEY` | OpenAI API key for voice + AI | `sk-proj-abc123...` |

### Stripe Variables

| # | Variable | Description | Example Value |
|---|---|---|---|
| 14 | `STRIPE_SECRET_KEY` | Stripe secret key (server-side only) | `sk_live_abc123...` |
| 15 | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (client-side) | `pk_live_abc123...` |
| 16 | `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | `whsec_abc123...` |

---

## Admin Collections (Super Admin Platform)

> These 4 collections are used by the super admin platform for announcements, invitations, content management, and analytics.

### `announcements`

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `title` | string | yes | - | Announcement title |
| 3 | `body` | string | yes | - | Announcement body text |
| 4 | `type` | string | no | `"info"` | Type: `info`, `warning`, or `success` |
| 5 | `active` | boolean | no | `true` | Whether announcement is visible to users |
| 6 | `createdBy` | string | yes | - | User ID of admin who created it |
| 7 | `$createdAt` | string (auto) | yes | - | Creation timestamp |
| 8 | `$updatedAt` | string (auto) | yes | - | Last update timestamp |

#### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `createdAt` | key | `$createdAt` | Sort by creation date (newest first) |
| 2 | `active_createdAt` | composite | `active`, `$createdAt` | Filter active announcements, sorted by date |

#### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `team:super_admins` | Admin users only |
| **Write** | `team:super_admins` | Admin users only |
| **Create** | `team:super_admins` | Admin users only |
| **Delete** | `team:super_admins` | Admin users only |

#### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/admin-db.ts` | `getAnnouncements()` | listDocuments | orderDesc `$createdAt` |
| `lib/admin-db.ts` | `getActiveAnnouncements()` | listDocuments | `active == true`, orderDesc `$createdAt` |
| `lib/admin-db.ts` | `createAnnouncement()` | createDocument | N/A |
| `lib/admin-db.ts` | `updateAnnouncement()` | updateDocument | by `$id` |
| `lib/admin-db.ts` | `deleteAnnouncement()` | deleteDocument | by `$id` |

---

### `invitations`

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `email` | string | no | - | Invited user's email (optional) |
| 3 | `token` | string | yes | - | Unique invitation token (UUID) |
| 4 | `trade` | string | no | `""` | Pre-selected trade for invitee |
| 5 | `createdBy` | string | yes | - | Admin user ID who sent invite |
| 6 | `usedCount` | integer | no | `0` | Number of times invitation has been used |
| 7 | `usedBy` | string | no | - | User ID who used the invitation |
| 8 | `usedAt` | string | no | - | Timestamp when invitation was used |
| 9 | `status` | string | no | `"active"` | Status: `active`, `used`, or `revoked` |
| 10 | `maxUses` | integer | no | `1` | Maximum number of uses allowed |
| 11 | `expiresAt` | string | no | - | Expiration timestamp (optional) |
| 12 | `$createdAt` | string (auto) | yes | - | Creation timestamp |

#### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `createdAt` | key | `$createdAt` | Sort by creation date (newest first) |
| 2 | `token` | unique | `token` | Fast lookup by invitation token (prevents duplicates) |
| 3 | `email` | key | `email` | Lookup invitations by email |
| 4 | `status` | key | `status` | Filter by status (active, used, revoked) |

#### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `team:super_admins` | Admin users only |
| **Write** | `team:super_admins` | Admin users only |
| **Create** | `team:super_admins` | Admin users only |
| **Delete** | `team:super_admins` | Admin users only |

#### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/admin-db.ts` | `getInvitations()` | listDocuments | orderDesc `$createdAt` |
| `lib/admin-db.ts` | `getInvitationByToken()` | listDocuments | `token == {token}` |
| `lib/admin-db.ts` | `createInvitation()` | createDocument | N/A |
| `lib/admin-db.ts` | `useInvitation()` | updateDocument | by `$id` |
| `lib/admin-db.ts` | `revokeInvitation()` | updateDocument | by `$id` |
| `lib/admin-db.ts` | `deleteInvitation()` | deleteDocument | by `$id` |

---

### `adminContent`

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `key` | string | yes | - | Content key (e.g., `theme.primaryColor`) |
| 3 | `value` | string | yes | - | Content value |
| 4 | `updatedBy` | string | yes | - | Admin user ID who last updated |
| 5 | `$updatedAt` | string (auto) | yes | - | Last update timestamp |

#### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `key` | unique | `key` | Fast lookup by content key |

#### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `team:super_admins` | Admin users only |
| **Write** | `team:super_admins` | Admin users only |
| **Create** | `team:super_admins` | Admin users only |
| **Delete** | `team:super_admins` | Admin users only |

#### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/admin-db.ts` | `getAdminContent()` | listDocuments | `limit(1)` |
| `lib/admin-db.ts` | `updateAdminContent()` | updateDocument / createDocument | Upsert pattern |

#### Notes

- This collection stores a single document with all theme and content settings.
- Uses an upsert pattern: check if document exists, then update or create.

---

### `analytics`

| # | Attribute | Type | Required | Default | Description |
|---|---|---|---|---|---|
| 1 | `$id` | string (auto) | yes | `unique()` | Document ID |
| 2 | `userId` | string | yes | - | User ID who triggered the event |
| 3 | `page` | string | yes | - | Page path visited |
| 4 | `type` | string | no | `"pageview"` | Event type (e.g., `pageview`) |
| 5 | `timestamp` | string | yes | - | ISO 8601 timestamp of event |
| 6 | `$createdAt` | string (auto) | yes | - | Creation timestamp |

#### Indexes

| # | Index Name | Type | Attributes Indexed | Purpose |
|---|---|---|---|---|
| 1 | `createdAt` | key | `$createdAt` | Sort by creation date |
| 2 | `timestamp` | key | `timestamp` | Time-range queries (today, this week) |
| 3 | `userId` | key | `userId` | Filter by user |

#### Permissions

| Operation | Rule | Who Can Perform |
|---|---|---|
| **Read** | `team:super_admins` | Admin users only |
| **Write** | `team:super_admins` | Admin users only |
| **Create** | `team:super_admins` | Admin users only |
| **Delete** | `team:super_admins` | Admin users only |

#### Code That Queries This Collection

| File | Function | Operation | Query |
|---|---|---|---|
| `lib/admin-db.ts` | `trackPageView()` | createDocument | N/A |
| `lib/admin-db.ts` | `getAnalyticsSummary()` | listDocuments | `timestamp >= {todayStart}`, `timestamp >= {weekAgo}` |

#### Notes

- Each document represents one page view event.
- `getAnalyticsSummary()` aggregates views today, this week, and total.
- Unique users counted by deduplicating `userId` in results.

---

## Missing Fields — Phase 33 Audit

> Identified during the full feature audit. These are fields that the code
> references or needs but don't exist in the current Appwrite schema.

### Missing Field: `code_lookups.saved`

| Property | Value |
|---|---|
| **Collection** | `code_lookups` |
| **Attribute** | `saved` |
| **Type** | boolean |
| **Required** | No |
| **Default** | `false` |
| **Purpose** | Bookmark flag — allows users to save favorite code lookups for quick access |

**Current Workaround:** Bookmarks are stored in `localStorage` under key `code-lookup-bookmarks` as an array of document IDs. This persists per-device but doesn't sync across devices.

**To Enable Cross-Device Sync:**
1. Add `saved` boolean attribute to `code_lookups` collection in Appwrite Console
2. Add `updateCodeLookup()` function to `lib/database.ts` (follows same pattern as `updateJob`)
3. Update `toggleSave` in `app/(dashboard)/code-lookup/page.tsx` to call `updateCodeLookup(id, { saved })` instead of localStorage

### Adding Parts to Jobs — Correct Approach

Parts are linked to jobs through the **`quotes`** collection, not a separate collection. The flow is:

1. User searches for a part in the Parts Assistant
2. User clicks "Add to Job" and selects a job
3. The part is added as a **line item** to that job's quote via `createQuote()` or `updateQuote()`

**Existing collections that handle this:**

| Collection | Field | How It Links Parts to Jobs |
|---|---|---|
| `quotes` | `jobId` | Each quote belongs to a job |
| `quotes` | `items` (LineItem[]) | Parts are stored as line items with description, quantity, unitPrice |
| `invoices` | `jobId` | Each invoice belongs to a job |
| `invoices` | `items` (LineItem[]) | Parts are stored as line items for billing |

**Current Workaround:** Part-to-job associations are stored in `localStorage` under key `job-parts-{jobId}`. This persists per-device but isn't accessible from invoice creation.

**To Enable Proper Flow:** Update `confirmAddToJob` in `app/(dashboard)/parts/page.tsx` to:
1. Get or create a draft quote for the selected job
2. Add the part as a LineItem to that quote's `items` array
3. Update the quote via `updateQuote()`
