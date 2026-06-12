# Unit 11: Job History Log Feature

## Goal

Build the Job History — job list with filters and search, job detail view, voice search for jobs, job status management, and job data export.

## Design

- Job list as cards or table with status badges
- Filter sidebar/tabs: All, Active, Completed, Invoiced
- Search bar with voice input
- Job detail page with all associated data (quotes, invoices, messages)
- Status update dropdown

## Implementation

### Jobs List Page (`app/(dashboard)/jobs/page.tsx`)
- Page title: "Job History"
- Filter tabs: All, Draft, Active, Completed, Invoiced
- Search bar with voice toggle
- Sort: Newest, Oldest, Highest Value, Client Name
- Job cards list
- "New Job" button

### Job Card (`components/jobs/job-card.tsx`)
- Job title (bold)
- Client name and phone
- Address
- Status badge (color-coded)
- Quote/invoice amount
- Date created
- Quick actions: View, Edit, Create Invoice, Delete

### Job Detail Page (`app/(dashboard)/jobs/[id]/page.tsx`)
- Job header: title, status badge, created date
- Client info card: name, email, phone, address
- Description section
- Associated quotes list
- Associated invoices list
- Associated messages
- Status update dropdown
- Actions: Edit, Create Invoice, Delete

### Job Filter Bar (`components/jobs/filter-bar.tsx`)
- Search input with voice toggle
- Status filter dropdown
- Date range picker (simple)
- Sort dropdown
- Clear filters button

### Voice Search (`components/jobs/voice-search.tsx`)
- Mic button integrated into search bar
- Transcribes voice to text
- Searches job titles, descriptions, client names
- Shows results in real-time

### Job API Routes (`app/api/jobs/`)
- GET /api/jobs — List user's jobs with filters
- POST /api/jobs — Create new job
- GET /api/jobs/[id] — Get job detail
- PUT /api/jobs/[id] — Update job
- DELETE /api/jobs/[id] — Delete job

## Dependencies

- date-fns (installed)

## Verify When Done

- [ ] Job list displays with correct data
- [ ] Filter tabs work correctly
- [ ] Search filters jobs in real-time
- [ ] Voice search transcribes and searches
- [ ] Sort options work
- [ ] Job detail shows all associated data
- [ ] Status update works
- [ ] Create invoice from job works
- [ ] Delete job with confirmation
- [ ] Empty states for no jobs
- [ ] Responsive at mobile and desktop
- [ ] `npm run build` passes
