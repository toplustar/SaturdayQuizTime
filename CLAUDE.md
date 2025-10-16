# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

**Package Manager**: This project uses `pnpm` as the package manager (enforced via preinstall script).

**Development**:

- `pnpm dev` - Start development server with Astro on localhost with host binding
- `pnpm netlify:dev` - Start Netlify development environment
- `pnpm dev:cms` - Start Decap CMS server

**Building and Checking**:

- `pnpm build` - Full build with all checks and Astro build
- `pnpm build:check` - Run all checks (Astro, Vue, ESLint) without building
- `pnpm build:check:astro` - Astro type checking only
- `pnpm build:check:vue` - Vue type checking via custom script
- `pnpm build:check:lint` - ESLint checking only

**Code Quality**:

- `pnpm format` - Format code with Prettier
- ESLint configuration extends from `./eslint.preset.js`

**Supabase Operations**:

- `pnpm supabase:types` - Generate TypeScript types from Supabase schema
- `pnpm supabase:restart` - Stop and start local Supabase instance
- `pnpm supabase:db:reset` - Reset local database with seed data
- `pnpm supabase:gen-seed` - Generate seed file from current data

**Utility Scripts**:

- `pnpm script:draft-edition` - Run edition importer
- `pnpm script:trial_users_checks` - Check trial user accounts
- `pnpm script:check_edition` - Validate edition data

## Architecture Overview

**Framework**: Astro 5 with Vue 3 integration, deployed to Netlify with server-side rendering.

**Core Structure**:

- **Domain-based routing**: Routes are organized by domain in `src/routes.ts` using custom routing system
- **Library organization**: `src/lib/` contains domain-specific modules (account, auth, communications, payments, puzzles, quiz, etc.)
- **No traditional pages directory**: Routes are defined in `src/routes.ts` and handled by custom integrations

**Key Integrations**:

- **Supabase**: Database, auth, and real-time features (config in `supabase/config.toml`)
- **Stripe**: Payment processing
- **Sentry**: Error tracking (production builds only)
- **Vue Email**: Email template rendering
- **Tailwind CSS**: Styling with custom typography plugin

**Authentication Architecture**:

- Supabase Auth with email/SMS OTP support
- Custom auth middleware in `src/middleware.ts`
- Auth utilities in `src/lib/auth/`
- Test phone numbers configured for local development

**Content Management**:

- Content collections defined in `src/content.config.ts`
- Static content in `src/content/` directory
- Markdown processing with custom configuration

**Puzzle/Game System**:

- Multiple puzzle types: crossword, sudoku, wordoku, moviematrix, anagrama, etc.
- Each puzzle type has its own module in `src/lib/puzzles/games/`
- Help documentation and icons per game type
- Vue components for interactive gameplay

**Build System**:

- Custom Vue TypeScript checking via `scripts/vue_tsc.js`
- Conditional Sentry integration (production builds only)
- Custom font loading with Astro experimental fonts feature
- Netlify Functions for serverless endpoints

**Database**:

- PostgreSQL via Supabase
- Local development on port 54322
- Type generation from schema to `supabase/database-generated.types.ts`
- Custom seed data in `supabase/seed.mjs`

**Environment Configuration**:

- Environment schema validation in `env.config.js`
- Context-aware site URL configuration (production, branch-deploy, deploy-preview, dev)
- Netlify-specific deployment configurations

The codebase follows a modular domain-driven architecture with clear separation of concerns across different business domains (auth, payments, puzzles, content, etc.).
