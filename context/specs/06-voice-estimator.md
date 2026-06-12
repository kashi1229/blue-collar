# Unit 06: Voice Estimator Feature

## Goal

Build the complete Voice Estimator — voice recording UI with real-time waveform visualization, audio transcription via OpenAI Whisper, AI-powered quote generation from transcription, editable line items, and PDF preview/download with Cloudinary storage.

## Design

- Large centered mic button (80px) with pulsing ring animation when recording
- Real-time audio level visualization (bar graph)
- Duration timer display
- Transcription text area below recording
- Quote card with editable line items
- PDF preview in modal or new tab

## Implementation

### Estimator Page (`app/(dashboard)/estimator/page.tsx`)
- Page title: "Voice Estimator"
- Subtitle: "Describe your job. Get a professional quote in seconds."
- Step indicator: Record → Review → Generate → Export

### Voice Recorder Component (`components/estimator/voice-recorder.tsx`)
- Large circular mic button with brand-500 bg
- Pulsing animation ring when recording (framer-motion)
- Audio level bars (10 bars, animated height based on audioLevel)
- Duration timer (MM:SS format)
- Pause/Resume and Stop buttons
- Cancel button to discard
- Error display for mic permission denied
- Uses `useVoice` hook

### Transcription Display (`components/estimator/transcription-display.tsx`)
- Text area showing transcribed text
- "Processing..." spinner during transcription
- Edit button to manually correct transcription
- "Re-record" button to start over
- Character count

### Quote Generator (`components/estimator/quote-generator.tsx`)
- "Generate Quote" button (calls AI)
- Loading state with progress message
- AI processes transcription into structured quote
- Displays generated quote with editable fields

### Line Item Editor (`components/estimator/line-item-editor.tsx`)
- Table with columns: Description, Qty, Unit Price, Total
- Each row editable inline
- Add item button (+ icon row)
- Delete item button (trash icon)
- Subtotal, tax (8%), total calculation at bottom
- Notes textarea for additional comments

### Quote Preview (`components/estimator/quote-preview.tsx`)
- Professional quote layout (business name, date, quote number)
- Client info fields (name, email, phone, address)
- Line items table
- Subtotal, tax, total
- "Download PDF" button
- "Send to Client" button
- "Save to Job" button

### PDF Generation API (`app/api/pdf/quote/route.ts`)
- POST endpoint receiving quote data
- Generate PDF using @react-pdf/renderer
- Upload to Cloudinary
- Return PDF URL
- PDF includes: business branding, line items, totals, terms

### Transcription API (`app/api/transcribe/route.ts`)
- POST endpoint receiving audio FormData
- Forward to OpenAI Whisper API
- Return transcribed text
- Handle file size limits (25MB max)

### Quote AI API (`app/api/ai/quote/route.ts`)
- POST endpoint receiving transcription text
- Call OpenAI GPT with structured prompt
- Parse response into quote items
- Return structured QuoteResult

## Dependencies

- @react-pdf/renderer (installed)
- openai (need to install)
- framer-motion (installed)

## Verify When Done

- [ ] Mic button starts/stops recording
- [ ] Audio level visualization animates in real-time
- [ ] Duration timer counts correctly
- [ ] Transcription displays after recording stops
- [ ] Quote generates from transcription
- [ ] Line items are editable (add, edit, delete)
- [ ] Subtotal/tax/total calculate correctly
- [ ] PDF generates and downloads
- [ ] Quote saves to Appwrite
- [ ] Mobile: mic button is large enough for thumb
- [ ] Error handling for mic denied, API failures
- [ ] `npm run build` passes
