import {
  Mic, Search, FileText, Package, MessageSquare, Clock,
  CheckCircle2, Zap, DollarSign, Shield, Users, BarChart3,
  ArrowRight, Eye, Headphones, Wrench, MapPin, Phone,
  TrendingUp, ClipboardList, Star, Send, Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface FeatureStep {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface FeatureBenefit {
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface Feature {
  slug: string;
  icon: LucideIcon;
  number: string;
  title: string;
  tagline: string;
  description: string;
  steps: FeatureStep[];
  benefits: FeatureBenefit[];
  useCases: string[];
  ctaTitle: string;
  ctaDescription: string;
}

export const features: Feature[] = [
  {
    slug: 'voice-estimator',
    icon: Mic,
    number: '01',
    title: 'Voice Estimator',
    tagline: 'Describe a job out loud. AI generates a professional quote with line items in seconds.',
    description: 'Stop spending hours writing quotes by hand. Just tap the mic and describe the job in plain English — Blue-Collar AI transcribes your voice, identifies the work, and generates a professional quote with itemized line materials, labor costs, and totals. Review, edit, and send it to your client before you even leave the job site.',
    steps: [
      {
        number: '01',
        title: 'Tap the Mic',
        description: 'Open the estimator and tap the record button. No typing needed — just speak naturally about the job.',
        icon: Mic,
      },
      {
        number: '02',
        title: 'Speak Your Job',
        description: 'Describe the work in your own words. "Replace 200-amp panel, run new circuits for kitchen remodel, install 40-amp breaker for EV charger."',
        icon: Headphones,
      },
      {
        number: '03',
        title: 'Review & Send',
        description: 'AI generates a professional quote with line items. Review the details, make adjustments, and send it to your client instantly.',
        icon: Send,
      },
    ],
    benefits: [
      {
        title: 'Save 2-3 Hours Daily',
        description: 'What used to take 30+ minutes per quote now takes 30 seconds. Spend more time on the job, less time on paperwork.',
        icon: Clock,
      },
      {
        title: 'Works in Any Trade',
        description: 'Whether you\'re an electrician, plumber, HVAC tech, or general contractor — the AI understands your trade-specific terminology.',
        icon: Wrench,
      },
      {
        title: 'Professional Every Time',
        description: 'Consistent, well-formatted quotes with proper line items, materials, labor, and tax calculations. Look professional to every client.',
        icon: Star,
      },
    ],
    useCases: [
      'On-site quoting after a walkthrough inspection',
      'Quick estimates for repeat clients',
      'After-hours quote generation from job notes',
      'Multiple bid comparisons for competitive jobs',
    ],
    ctaTitle: 'Ready to Quote Faster?',
    ctaDescription: 'Join hundreds of trade pros who are generating quotes in seconds instead of hours.',
  },
  {
    slug: 'code-lookup',
    icon: Search,
    number: '02',
    title: 'Code Lookup',
    tagline: 'Ask any building code question. Get instant NEC answers with section references.',
    description: 'Stop flipping through code books or calling the inspector. Just ask your question in plain English — Blue-Collar AI searches the NEC, IPC, IMC, and other code references to give you accurate answers with exact section citations. Verify requirements on-site and impress inspectors with your code knowledge.',
    steps: [
      {
        number: '01',
        title: 'Ask Your Question',
        description: 'Type or speak your code question naturally. "What\'s the minimum conduit fill for 12-gauge wire?" or "Can I run NM cable through a steel beam?"',
        icon: Search,
      },
      {
        number: '02',
        title: 'AI Searches the Codes',
        description: 'Blue-Collar AI searches across NEC, IPC, IMC, and other applicable codes to find the exact section that answers your question.',
        icon: Eye,
      },
      {
        number: '03',
        title: 'Get Cited Answers',
        description: 'Receive the answer with the exact code section reference, confidence score, and related requirements. Copy or save for later.',
        icon: ClipboardList,
      },
    ],
    benefits: [
      {
        title: 'Instant Code Answers',
        description: 'Get answers in seconds instead of spending 20 minutes searching through code books or waiting for a callback from the inspector.',
        icon: Zap,
      },
      {
        title: 'NEC, IPC, IMC & More',
        description: 'Covers all major building codes — National Electrical Code, International Plumbing Code, International Mechanical Code, and more.',
        icon: Shield,
      },
      {
        title: 'Confidence Scores',
        description: 'Every answer includes a confidence rating so you know when to trust the answer and when to double-check with the authority having jurisdiction.',
        icon: CheckCircle2,
      },
    ],
    useCases: [
      'On-site code verification before starting work',
      'Answering inspector questions during rough-in',
      'Preparing for permit applications',
      'Training apprentices on code requirements',
    ],
    ctaTitle: 'Never Get Caught Off Guard',
    ctaDescription: 'Have instant access to building codes wherever the job takes you.',
  },
  {
    slug: 'invoice-payment',
    icon: FileText,
    number: '03',
    title: 'Invoice & Payment',
    tagline: 'Auto-generate invoices from completed jobs. Collect payments via Stripe.',
    description: 'Stop chasing payments and chasing paper. Blue-Collar AI auto-generates professional invoices from your completed jobs with all the line items already filled in. Send invoices via email and let clients pay instantly with Stripe — get paid faster without the awkward follow-up calls.',
    steps: [
      {
        number: '01',
        title: 'Select the Job',
        description: 'Pick a completed job from your history. All the details — client info, line items, amounts — are already there from the quote.',
        icon: ClipboardList,
      },
      {
        number: '02',
        title: 'Auto-Fill Invoice',
        description: 'The invoice is pre-populated with job details, line items, tax calculations, and payment terms. Add notes or adjust if needed.',
        icon: FileText,
      },
      {
        number: '03',
        title: 'Send & Get Paid',
        description: 'Send the invoice via email with one click. Your client gets a professional invoice with a Stripe checkout link for instant payment.',
        icon: DollarSign,
      },
    ],
    benefits: [
      {
        title: 'Automatic Line Items',
        description: 'Quotes convert to invoices with all line items preserved. No re-typing, no missing items, no math errors.',
        icon: CheckCircle2,
      },
      {
        title: 'Stripe Checkout',
        description: 'Clients pay via credit card, debit, or ACH through Stripe\'s secure checkout. Payments deposit directly into your bank account.',
        icon: Shield,
      },
      {
        title: 'Real-Time Tracking',
        description: 'See when invoices are sent, viewed, and paid. Get notified when payments come through. Never wonder about payment status again.',
        icon: BarChart3,
      },
    ],
    useCases: [
      'End-of-day invoicing from completed jobs',
      'Partial progress billing for long projects',
      'Recurring service invoices for maintenance contracts',
      'Material-only invoices for supply-and-install jobs',
    ],
    ctaTitle: 'Get Paid Faster',
    ctaDescription: 'Stop waiting 30+ days for payments. Send professional invoices with instant checkout.',
  },
  {
    slug: 'parts-assistant',
    icon: Package,
    number: '04',
    title: 'Parts Assistant',
    tagline: 'Describe what you need. AI finds exact part numbers and supplier availability.',
    description: 'Stop wasting time searching supplier websites or calling the supply house. Just describe what you need in plain English — "200-amp main breaker panel, 20-space, surface mount" — and Blue-Collar AI finds the exact part numbers, pricing, and availability from major suppliers. Compare options and add parts directly to your job.',
    steps: [
      {
        number: '01',
        title: 'Describe the Part',
        description: 'Tell the AI what you need in your own words. Be as specific or general as you want — "14-gauge Romex, 250ft" or "something for a kitchen remodel."',
        icon: Search,
      },
      {
        number: '02',
        title: 'AI Finds the Match',
        description: 'Blue-Collar AI searches across suppliers to find exact part numbers, pricing, and availability for your specific need.',
        icon: Package,
      },
      {
        number: '03',
        title: 'Add to Job',
        description: 'Compare options, check availability, and add the right parts directly to your job. Generate a materials list in seconds.',
        icon: CheckCircle2,
      },
    ],
    benefits: [
      {
        title: 'Exact Part Numbers',
        description: 'No more guessing or ordering the wrong thing. Get the exact manufacturer part numbers and specifications.',
        icon: ClipboardList,
      },
      {
        title: 'Supplier Pricing',
        description: 'Compare prices across Home Depot, Lowes, supply houses, and Amazon. Find the best deal for your job.',
        icon: DollarSign,
      },
      {
        title: 'Availability Check',
        description: 'Know what\'s in stock before you drive to the store. Avoid wasted trips and project delays.',
        icon: MapPin,
      },
    ],
    useCases: [
      'Emergency part lookup when the supply house is closed',
      'Comparing prices across multiple suppliers',
      'Building material lists for large projects',
      'Finding specialty or hard-to-source components',
    ],
    ctaTitle: 'Find Parts Faster',
    ctaDescription: 'Stop wasting hours searching supplier sites. Get exact part numbers in seconds.',
  },
  {
    slug: 'client-texting',
    icon: MessageSquare,
    number: '05',
    title: 'Client Texting AI',
    tagline: 'Auto-respond to client texts while you\'re on the job. Never miss a lead.',
    description: 'Stop losing leads because you\'re too busy working to reply. Blue-Collar AI monitors your client messages and auto-drafts professional responses based on the context of the conversation. Review and send with one tap, or let it respond automatically during business hours. Never miss a lead again — even when you\'re elbow-deep in a panel upgrade.',
    steps: [
      {
        number: '01',
        title: 'Client Texts You',
        description: 'A client reaches out with a question, appointment request, or service inquiry. The message appears in your Blue-Collar AI inbox.',
        icon: Phone,
      },
      {
        number: '02',
        title: 'AI Drafts a Response',
        description: 'Blue-Collar AI reads the conversation context and drafts a professional response. It knows your schedule, past jobs, and pricing.',
        icon: Sparkles,
      },
      {
        number: '03',
        title: 'Review & Send',
        description: 'Tap to review the AI\'s suggestion, make edits if needed, and send. Or enable auto-response to handle it while you work.',
        icon: Send,
      },
    ],
    benefits: [
      {
        title: 'Always Respond Fast',
        description: 'Speed-to-lead wins jobs. Respond to inquiries in minutes instead of hours — even when you\'re on a job site.',
        icon: Zap,
      },
      {
        title: 'Professional Tone',
        description: 'AI maintains a professional, friendly tone that matches your business. No more worrying about what to say.',
        icon: Star,
      },
      {
        title: 'Works While You Work',
        description: 'Enable auto-response and the AI handles routine questions while you focus on the job. Never miss a lead again.',
        icon: Users,
      },
    ],
    useCases: [
      'Responding to new lead inquiries during busy days',
      'Confirming appointments and callbacks',
      'Answering pricing questions between jobs',
      'Following up after job completion for reviews',
    ],
    ctaTitle: 'Never Miss a Lead',
    ctaDescription: 'Auto-respond to clients while you focus on the work that pays.',
  },
  {
    slug: 'job-history',
    icon: Clock,
    number: '06',
    title: 'Job History',
    tagline: 'Every job, every client, searchable by voice. Your entire business in one place.',
    description: 'Stop digging through text messages, email threads, and paper files to find past job details. Blue-Collar AI logs every job automatically — client info, quotes, invoices, notes, and status. Search by voice, client name, or job type. Your entire business history, instantly accessible from anywhere.',
    steps: [
      {
        number: '01',
        title: 'Jobs Auto-Log',
        description: 'Every quote you generate, invoice you send, and job you complete is automatically logged with full details.',
        icon: CheckCircle2,
      },
      {
        number: '02',
        title: 'Search Anytime',
        description: 'Need to find something? Just ask. "Show me all jobs for Mrs. Johnson" or "Find the invoice from last Tuesday\'s panel upgrade."',
        icon: Search,
      },
      {
        number: '03',
        title: 'Full Business View',
        description: 'See your entire business at a glance — total revenue, active jobs, outstanding invoices, and client history.',
        icon: BarChart3,
      },
    ],
    benefits: [
      {
        title: 'Automatic Logging',
        description: 'Every interaction is captured without manual data entry. Quotes, invoices, jobs, and client communications — all in one place.',
        icon: CheckCircle2,
      },
      {
        title: 'Voice Search',
        description: 'Find anything by speaking. No scrolling through lists or remembering file names. Just ask and get instant results.',
        icon: Mic,
      },
      {
        title: 'Complete Client History',
        description: 'See every job, quote, and invoice for every client. Know their history before you walk on site.',
        icon: Users,
      },
    ],
    useCases: [
      'Scheduling follow-up maintenance visits',
      'Tracking revenue by client or job type',
      'Referencing past quotes for repeat clients',
      'Preparing for tax season with organized records',
    ],
    ctaTitle: 'Organize Your Business',
    ctaDescription: 'Stop relying on memory and text messages. Get a complete business history.',
  },
];

export function getFeatureBySlug(slug: string): Feature | undefined {
  return features.find(f => f.slug === slug);
}
