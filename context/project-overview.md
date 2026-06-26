# Project Overview — Blue-Collar AI

## What This Application Does

Blue-Collar AI is a voice-first web application designed for trade professionals (electricians, plumbers, HVAC technicians, and general contractors) to automate the business side of their trade. It uses AI to generate professional quotes from voice descriptions, look up building codes, create invoices, find parts, handle client communications, and maintain a searchable job history — all from a single dashboard.

## Goals

1. Eliminate 2-3 hours of daily administrative work for trade professionals
2. Provide instant, accurate building code lookups via voice or text (NEC, IPC, IMC, IBC)
3. Generate professional quote PDFs from voice descriptions in under 60 seconds
4. Automate invoice creation and payment collection via Stripe
5. Help trade pros find correct parts with supplier availability
6. Auto-respond to common client text messages while the trade pro is on the job
7. Maintain a fully searchable job history log accessible by voice

## Core User Flow

1. **Landing Page** → User sees value proposition, clicks "Get Started"
2. **Sign Up / Sign In** → Email + password authentication via Appwrite
3. **Onboarding** → User enters trade (electrician), business name, service area
4. **Dashboard** → Overview of recent jobs, quick actions, earnings summary
5. **Voice Estimator** → Tap mic → describe job → AI generates line-item quote → preview → send as PDF
6. **Code Lookup** → Type or speak a code question → AI answers with NEC reference
7. **Invoice & Payment** → Select completed job → auto-generate invoice → send via email/text → collect payment via Stripe
8. **Parts Assistant** → Describe needed part → AI finds part numbers + Home Depot availability
9. **Client Texting AI** → Configure auto-responses → AI handles incoming client messages
10. **Job History** → Search/filter all past jobs, clients, quotes, invoices

## Features

### Core Features (MVP)
- Voice-to-quote estimation with PDF output (trade-specific pricing)
- Building code lookup (AI-powered: NEC, IPC, IMC, IBC based on user trade)
- Invoice generation and Stripe payment collection
- Parts identification and supplier lookup (trade-specific parts)
- Client text message auto-response
- Searchable job history log

### Supporting Features
- User authentication and profile management
- Dashboard with earnings overview and recent activity
- Dark/light mode toggle
- Responsive design (mobile-first for field use)
- Scroll animations and smooth transitions
- Toast notifications for user feedback

## In Scope

- Next.js 16 web application (App Router)
- Appwrite for auth, database, and storage
- OpenAI API for voice transcription (Whisper) and AI features
- Stripe for payment processing
- PDF generation for quotes and invoices
- Professional, mobile-first responsive UI
- Dark mode support
- All 6 core features fully functional

## Out of Scope

- Native mobile apps (React Native) — web-only for MVP
- Real Twilio SMS integration (UI and mock only for MVP)
- Home Depot API integration (mock data for MVP)
- Multi-language support
- Team/enterprise features
- Advanced analytics dashboard
- Offline mode

## Success Criteria

- A user can sign up, complete onboarding, and reach the dashboard
- A user can record a voice description and receive a professional quote PDF
- A user can search building codes and receive accurate NEC references
- A user can create an invoice from a job and process a Stripe payment
- A user can describe a part and receive part numbers with availability
- A user can view and search their complete job history
- The UI is responsive, polished, and works on mobile devices
- No TypeScript errors, no console errors, production build passes
