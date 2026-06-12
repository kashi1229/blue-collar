# Unit 10: Client Texting AI Feature

## Goal

Build the Client Texting AI — message thread view, AI auto-response generation, conversation history display, auto-response configuration, and mock SMS sending.

## Design

- Chat-style message interface (WhatsApp/iMessage-like)
- Messages aligned left (inbound/client) and right (outbound/you)
- AI-generated messages have sparkle indicator
- Auto-response toggle and configuration panel
- Contact list sidebar on desktop

## Implementation

### Messages Page (`app/(dashboard)/messages/page.tsx`)
- Page title: "Client Messages"
- Contact list (left panel on desktop, top on mobile)
- Message thread area
- Input area at bottom

### Contact List (`components/messages/contact-list.tsx`)
- List of clients with: name, phone, last message preview, timestamp, unread badge
- Search/filter contacts
- Click to open conversation
- "New Conversation" button

### Message Thread (`components/messages/message-thread.tsx`)
- Chat bubbles: inbound (left, neutral bg) vs outbound (right, brand bg)
- Timestamp between message groups
- AI sparkle icon on auto-generated messages
- "AI Suggested" label on AI responses before sending
- Typing indicator when AI is generating
- Auto-scroll to bottom on new messages

### Message Input (`components/messages/message-input.tsx`)
- Text input with send button
- Mic button for voice input
- "AI Suggest" button to get response suggestion
- Character count (160 for SMS)

### Auto-Response Config (`components/messages/auto-response-config.tsx`)
- Toggle: Enable/Disable auto-response
- Response style: Professional, Friendly, Formal
- Custom rules editor (e.g., "Always include estimated arrival time")
- Business hours setting (auto-respond outside hours)
- Preview of sample responses

### AI Message API (`app/api/ai/message/route.ts`)
- POST endpoint receiving client message + context
- Call OpenAI GPT with message-focused prompt
- Include tone/style preferences
- Return suggested response with tone label
- System prompt for professional electrician communication

### Mock SMS API (`app/api/sms/send/route.ts`)
- POST endpoint receiving phone + message
- Log the "sent" message to Appwrite
- Return success (mock — no real SMS for MVP)

## Dependencies

- None beyond already installed

## Verify When Done

- [ ] Contact list displays correctly
- [ ] Message thread shows messages in chat format
- [ ] Inbound/outbound alignment is correct
- [ ] AI suggestion generates response
- [ ] AI messages have sparkle indicator
- [ ] Send message adds to thread
- [ ] Auto-response toggle works
- [ ] Configuration panel saves settings
- [ ] Voice input for messages works
- [ ] Responsive: desktop sidebar, mobile full-width
- [ ] `npm run build` passes
