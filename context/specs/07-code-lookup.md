# Unit 07: Code Lookup Feature

## Goal

Build the Code Lookup feature — search input with voice toggle, AI-powered NEC building code search, result display with code references, and searchable lookup history.

## Design

- Search bar at top with mic icon for voice input
- Results appear as cards below search
- Each result: answer text, NEC code reference section, confidence indicator
- History sidebar or tab showing past lookups
- Bookmark/star favorite lookups

## Implementation

### Code Lookup Page (`app/(dashboard)/code-lookup/page.tsx`)
- Page title: "Code Lookup"
- Subtitle: "Get instant answers to building code questions."
- Search bar component
- Results area
- History tab/toggle

### Search Bar (`components/code-lookup/search-bar.tsx`)
- Large input with search icon
- Mic button on right for voice input
- Voice input uses useVoice hook, transcribes, then searches
- "Search" button or Enter key to submit
- Loading spinner during search
- Recent searches dropdown (optional)

### Result Card (`components/code-lookup/result-card.tsx`)
- Answer text (main content)
- Code reference badge (e.g., "NEC 210.11(C)(1)")
- Section label
- Confidence indicator (high/medium/low with color)
- Bookmark button
- "Copy" button to clipboard
- "Ask Follow-up" button

### History Panel (`components/code-lookup/history-panel.tsx`)
- List of past lookups with question + date
- Click to re-display result
- Search/filter within history
- Clear history button

### Code Lookup AI API (`app/api/ai/code-lookup/route.ts`)
- POST endpoint receiving question string
- Fetches user's trade from Appwrite user document
- Call OpenAI GPT with trade-specific code prompt (NEC for electricians, IPC/UPC for plumbers, IMC for HVAC, IBC for general contractors)
- Include instructions to reference specific code sections
- Return structured answer with code reference, section, confidence
- System prompt adapts based on user's trade

## Dependencies

- None beyond already installed

## Verify When Done

- [ ] Search input accepts text queries
- [ ] Mic button records and transcribes voice
- [ ] AI returns structured code answer
- [ ] Result card displays answer, reference, confidence
- [ ] History saves and displays past lookups
- [ ] Bookmark functionality works
- [ ] Copy to clipboard works
- [ ] Loading states during search
- [ ] Error handling for API failures
- [ ] Responsive at mobile and desktop
- [ ] `npm run build` passes
