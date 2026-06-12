# Unit 02: Appwrite + Cloudinary Backend Config

## Goal

Set up all backend service configurations — Appwrite client for auth and database, Cloudinary for file/image storage, environment variable structure, type-safe database query helpers, and upload utilities.

## Design

- Appwrite Cloud for auth sessions and database CRUD
- Cloudinary for PDF storage, avatar uploads, and document hosting
- All config centralized in `lib/` directory
- Environment variables for all secrets (never hardcoded)
- Server-side and client-side configurations separated

## Implementation

### Environment Variables (`.env.local`)
```
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=
NEXT_PUBLIC_APPWRITE_DATABASE_ID=
NEXT_PUBLIC_APPWRITE_COLLECTION_USERS=
NEXT_PUBLIC_APPWRITE_COLLECTION_JOBS=
NEXT_PUBLIC_APPWRITE_COLLECTION_QUOTES=
NEXT_PUBLIC_APPWRITE_COLLECTION_INVOICES=
NEXT_PUBLIC_APPWRITE_COLLECTION_PARTS=
NEXT_PUBLIC_APPWRITE_COLLECTION_CODE_LOOKUPS=
NEXT_PUBLIC_APPWRITE_COLLECTION_MESSAGES=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=
OPENAI_API_KEY=
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
```

### Appwrite Config (`lib/appwrite.ts`)
- createClient(): Initialize Appwrite Client
- getAccount(): Account service
- getDatabases(): Databases service
- getStorage(): Storage service
- Query wrapper for type-safe queries
- Config object with all IDs

### Cloudinary Config (`lib/cloudinary.ts`)
- Cloud name and upload preset from env
- uploadToCloudinary(file, folder): Upload file, return URL
- uploadImage(file): Upload image with optimization
- uploadPDF(file): Upload PDF document
- deleteFromCloudinary(publicId): Remove file
- getOptimizedUrl(publicId, options): Get transformed URL

### Database Helpers (`lib/database.ts`)
- createUser(data): Create user document
- getUser(userId): Get user by ID
- updateUser(userId, data): Update user document
- createJob(data): Create job document
- getJobs(userId, queries?): List user's jobs
- getJob(jobId): Get single job
- updateJob(jobId, data): Update job
- deleteJob(jobId): Delete job
- createQuote(data): Create quote
- getQuotes(jobId): Get quotes for job
- createInvoice(data): Create invoice
- getInvoices(userId): List user's invoices
- createPartLookup(data): Save parts lookup
- getCodeLookups(userId): Get code lookup history
- createMessage(data): Save message
- getMessages(userId, jobFilters?): Get messages

### Auth Helpers (`lib/auth.ts`)
- getCurrentUser(): Get authenticated user or null
- requireAuth(): Get user or redirect to sign-in
- updateUserPrefs(userId, prefs): Update user preferences

## Dependencies

- appwrite (installed)
- @appwrite.io/react (installed)

## Verify When Done

- [ ] All environment variables documented in .env.example
- [ ] Appwrite client initializes without errors
- [ ] Cloudinary upload function works with test file
- [ ] All database CRUD functions are type-safe
- [ ] Auth helpers handle unauthenticated state
- [ ] No secrets hardcoded in source code
- [ ] TypeScript compiles without errors
