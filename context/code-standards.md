# Code Standards — Blue-Collar AI

## TypeScript Conventions

- Use strict TypeScript everywhere — no `any` types
- Define interfaces/types in `types/index.ts` and import them
- Use `interface` for object shapes, `type` for unions/intersections
- Prefer `readonly` for props and immutable data
- Use `as const` for literal type assertions where appropriate

## Component Patterns

- Use functional components exclusively
- One component per file, named export matches filename
- Components use `'use client'` directive only when they need client-side interactivity
- Server components are the default (no directive needed)
- Props interfaces named `{ComponentName}Props`
- Always destructure props in function signature

```tsx
// Good
interface ButtonProps {
  readonly variant?: 'primary' | 'secondary' | 'ghost';
  readonly size?: 'sm' | 'md' | 'lg';
  readonly children: React.ReactNode;
  readonly onClick?: () => void;
}

export function Button({ variant = 'primary', size = 'md', children, onClick }: ButtonProps) {
  // ...
}
```

## File Organization

- Components in `components/{feature}/` folders
- Shared UI primitives in `components/ui/`
- Hooks in `hooks/` directory
- Types centralized in `types/index.ts`
- API routes in `app/api/{endpoint}/route.ts`
- Utility functions in `lib/utils.ts`
- Feature-specific helpers in `lib/{feature}.ts`

## API Route Structure

```typescript
// app/api/{endpoint}/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // 1. Parse and validate request body
    // 2. Verify authentication
    // 3. Execute business logic
    // 4. Return structured response
    return NextResponse.json({ data: result });
  } catch (error) {
    return NextResponse.json(
      { error: 'Error message' },
      { status: 500 }
    );
  }
}
```

## Styling Rules

- Use Tailwind CSS utility classes exclusively
- No inline styles unless absolutely necessary (dynamic values only)
- Use the defined design tokens from ui-context.md
- Consistent spacing: use Tailwind's spacing scale (p-4, gap-6, etc.)
- Responsive: mobile-first, use `sm:`, `md:`, `lg:` breakpoints
- Dark mode: use `dark:` prefix variants

## Naming Conventions

- Files: `kebab-case.tsx` for components, `kebab-case.ts` for utilities
- Components: `PascalCase` function names
- Variables/functions: `camelCase`
- Constants: `UPPER_SNAKE_CASE` for true constants
- Types/Interfaces: `PascalCase` with descriptive names
- API routes: `kebab-case` matching the URL path

## Error Handling

- API routes return structured error responses: `{ error: string }`
- Client-side errors displayed via toast notifications
- Use try/catch blocks around all async operations
- Never silently swallow errors — always log or display

## Imports

- Use `@/*` path alias for project imports
- Group imports: React/Next → libraries → local components → types → utils
- One blank line between import groups
- No relative imports above `../`

```tsx
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import type { Quote, LineItem } from '@/types';
import { formatCurrency } from '@/lib/utils';
```
