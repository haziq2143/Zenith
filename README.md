# ZENITH

### Personal Growth & Life Management System

A private personal operating system to manage daily activities, structured learning, reading progress, habits, physical development, personal journaling, and long-term growth through an integrated, data-driven workspace.

---

## Overview

**ZENITH** is a personal growth and life management platform designed to bring different aspects of personal development into one organized environment.

Instead of managing schedules, learning progress, reading lists, habits, workouts, and personal reflections across multiple applications, ZENITH brings them together in a single workspace.

Built around the idea of intentional growth, ZENITH helps transform long-term aspirations into structured daily actions and measurable progress.

## Vision

> A personal system to organize time, cultivate knowledge, build discipline, and measure meaningful growth.

## Core Modules

ZENITH is designed around eight interconnected modules:

| Module | Description |
|---|---|
| Command Center | A centralized overview of daily priorities, activities, and progress. |
| Schedule Management | Manage daily schedules, weekly plans, recurring activities, and time blocks. |
| Learning Academy | Organize subjects, learning paths, topics, and study sessions. |
| Competitions & Tasks | Track competitions, registration/submission deadlines, and standalone or linked tasks. |
| Personal Library | Manage books, reading progress, reviews, highlights, and notes. |
| Habit & Discipline | Track habits, consistency, streaks, and personal goals. |
| Physical Development | Record running sessions, workouts, and physical activity progress. |
| Knowledge Journal | Capture reflections, ideas, learning notes, and personal writing. |
| Analytics & Insights | Review personal development through weekly and monthly insights. |

### Prayer Time Integration

ZENITH also integrates daily prayer schedules into the personal planning experience, allowing prayer times to coexist with other daily activities.

## Design Philosophy

ZENITH follows an **Editorial Design** direction.

The interface is designed to feel calm, refined, structured, and intentional.

Design principles:

- Warm ivory and off-white surfaces.
- Deep navy as the primary color.
- Muted accent colors.
- Elegant serif typography paired with clean sans-serif typography.
- Generous whitespace and clear visual hierarchy.
- Purposeful interactions and minimal visual noise.

The goal is to create an interface that feels like a personal knowledge workspace rather than a generic productivity dashboard.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Web application framework |
| TypeScript | Type-safe development |
| Tailwind CSS | Styling and responsive layouts |
| Supabase | Backend infrastructure |
| PostgreSQL | Relational database |
| Supabase Auth | Authentication |
| Supabase Storage | File storage |
| Recharts | Data visualization |
| Zod | Schema validation |
| Vercel | Deployment |

## Architecture

ZENITH follows a **Modular Monolith Architecture**.

The application is organized into independent product domains while sharing a centralized database and authentication system.

This approach keeps the codebase maintainable and allows new capabilities to be introduced without unnecessary architectural complexity.

## Privacy & Security

ZENITH is designed as a private, single-user application.

Security principles include:

- Private authentication.
- Database-level access control through Row Level Security (RLS).
- User-owned records.
- Server-side validation.
- Secure environment variable management.
- No public registration.

Personal data should remain accessible only to its owner.

## Development Roadmap

Development is organized into the following phases:

- [ ] **Phase 1 — Foundation**
  - [ ] Project setup
  - [ ] Application architecture
  - [ ] Design system
  - [ ] Supabase configuration
  - [ ] Authentication
  - [ ] Database schema and RLS
  - [ ] Responsive application shell

- [ ] **Phase 2 — Daily Core**
  - [ ] Command Center
  - [ ] Schedule Management
  - [ ] Prayer Time Integration
  - [ ] Goals and Priorities

- [ ] **Phase 3 — Growth Modules**
  - [ ] Learning Academy
  - [ ] Personal Library
  - [ ] Habit & Discipline
  - [ ] Physical Development
  - [ ] Knowledge Journal

- [ ] **Phase 4 — Analytics**
  - [ ] Weekly Reports
  - [ ] Monthly Reports
  - [ ] Growth Metrics
  - [ ] Historical Comparisons

- [ ] **Phase 5 — Quality Assurance**
  - [ ] Security Testing
  - [ ] Responsive Testing
  - [ ] Performance Optimization
  - [ ] Accessibility Improvements

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js (LTS)
- npm
- Git
- A Supabase project

### Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/zenith.git
cd zenith
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Use the Supabase publishable key for client-side configuration. Never expose a Supabase secret or service role key in browser-accessible code.

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Status

**Status:** In Development

ZENITH is currently being developed as a private personal growth platform. Features and architecture may evolve as development progresses.

## Product Documentation

The product requirements and implementation direction are documented in:

- `ZENITH_PRD_v1.0.md` — Product Requirements Document

## License

This project is currently intended for private personal use. No public license has been assigned yet.

---

**ZENITH**

*Build with intention. Grow with purpose.*
