# Unit 09: Parts Assistant Feature

## Goal

Build the Parts Assistant — AI-powered parts identification from description, supplier availability display, parts search history, and ability to attach parts to jobs.

## Design

- Search/describe input at top with voice toggle
- Results as cards showing: part name, number, supplier, price, availability badge
- Availability colors: green(in stock), amber(limited), red(out of stock)
- History tab with past searches

## Implementation

### Parts Page (`app/(dashboard)/parts/page.tsx`)
- Page title: "Parts Assistant"
- Subtitle: "Find the right part, every time."
- Search input with voice toggle
- Results grid
- History tab

### Parts Search Input (`components/parts/search-input.tsx`)
- Textarea for describing needed part
- Voice button for speech input
- "Find Parts" button
- Example prompts: "14-gauge THHN wire, 250 feet", "20-amp GFCI outlet"

### Part Result Card (`components/parts/part-card.tsx`)
- Part name (bold)
- Part number (mono font)
- Supplier name
- Price (formatted)
- Availability badge (color-coded)
- "Add to Job" button
- "Save for Later" button
- Link to supplier (if available)

### Parts History (`components/parts/parts-history.tsx`)
- List of past part searches
- Click to re-display results
- Filter by supplier, availability
- Clear history option

### Parts AI API (`app/api/ai/parts/route.ts`)
- POST endpoint receiving part description
- Call OpenAI GPT with parts-focused prompt
- Generate realistic part numbers, suppliers, prices
- Return array of AIPartResult objects
- Include common electrical parts knowledge

## Dependencies

- None beyond already installed

## Verify When Done

- [ ] Search input accepts text descriptions
- [ ] Voice input transcribes and searches
- [ ] AI returns structured part results
- [ ] Part cards display all info correctly
- [ ] Availability badges show correct colors
- [ ] Price formatting is correct
- [ ] History saves past searches
- [ ] "Add to Job" flow works
- [ ] Loading states during search
- [ ] Error handling for API failures
- [ ] Responsive at mobile and desktop
- [ ] `npm run build` passes
