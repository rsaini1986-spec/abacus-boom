# Abacus Kids App Product Spec

## 1. Product Summary

This product is a kid-friendly abacus and mental math practice web app with a minimalist interface, natural audio guidance, adaptive practice settings, parent visibility, and an admin-ready foundation for future subjects.

The first version should feel:

- calm
- simple
- friendly
- trustworthy for parents
- fun but not distracting for children

The design direction is "minimal like Google, but warmer for kids":

- lots of whitespace
- large touch-friendly buttons
- soft rounded cards
- simple icons
- friendly illustrations
- very clear typography
- limited color palette

## 2. Goals

### Primary goals

- Help kids practice abacus-style mental math consistently
- Support audio-led practice for faster recall and concentration
- Allow parents to customize difficulty and session settings
- Store all session data for progress tracking and analytics
- Launch with a free tier and an upgrade path to subscription plans

### Business goals

- Convert free users into paid family subscriptions
- Create a platform structure that can expand into more subjects later
- Build toward school and coaching-center licensing

## 3. User Roles

### Child

- Starts practice
- Listens to spoken numbers
- Solves questions
- Sees rewards, streaks, and progress

### Parent

- Creates account
- Adds child profiles
- Sets practice preferences
- Reviews performance and history
- Manages subscription

### Admin

- Manages topics, plans, and feature flags
- Reviews analytics
- Adds future subject modules
- Manages users and support actions

## 4. Screen-by-Screen Wireflow

### Screen 1: Landing Page

Purpose:
- Explain the product quickly
- Encourage trial signup
- Build parent trust

Sections:
- Hero with headline like "Practice Abacus With Voice-Guided Mental Math"
- Two CTAs: `Start Free` and `Parent Login`
- Quick features row
- Topic tiles: addition, subtraction, multiplication, division, square roots, cube roots
- Parent trust section
- Pricing preview
- Footer with support and policies

Key actions:
- Start free trial
- Log in
- Explore pricing

### Screen 2: Parent Signup / Login

Purpose:
- Let parent create an account securely

Inputs:
- parent name
- email
- password or magic link
- country

Optional:
- Google sign-in later

Success path:
- Redirect to onboarding

### Screen 3: Parent Onboarding

Purpose:
- Set up the household and first child

Steps:
- Welcome screen
- Add first child profile
- Select child age range
- Choose avatar
- Choose preferred voice: boy or girl
- Choose speech speed
- Choose starting level: beginner, intermediate, advanced, or assessment test

Success path:
- Redirect to child dashboard

### Screen 4: Child Dashboard

Purpose:
- Give kids a simple home screen with clear choices

Components:
- Greeting with child name
- Current streak
- Progress ring
- Big topic cards
- Quick start button
- Continue last session
- Rewards/badges strip

Key actions:
- Start practice
- Switch topic
- View progress

### Screen 5: Topic Selection

Purpose:
- Let the child or parent choose a practice category

Cards:
- Addition and subtraction
- Multiplication
- Division
- Square roots
- Cube roots

Each card shows:
- icon
- difficulty label
- recent accuracy
- whether feature is free or premium

### Screen 6: Session Setup

Purpose:
- Configure one practice session

Inputs:
- topic
- complexity level
- number of questions
- how many numbers per question
- digits per number
- speaking speed
- voice type
- pause between numbers
- timer on/off
- review mode on/off

Preset buttons:
- Easy
- Standard
- Challenge
- Custom

Success path:
- Generate practice session

### Screen 7: Practice Session

Purpose:
- Run the actual abacus training flow

Layout:
- simple centered prompt area
- current question count
- audio wave / speaking indicator
- answer input box
- keypad for younger children
- repeat audio button
- pause button

Flow:
1. System announces question start
2. Numbers are spoken one by one
3. Child enters final answer
4. System moves to next question

Session notes:
- Keep visual distractions minimal
- During audio playback, focus on listening
- Optional visual display can be reduced in challenge mode

### Screen 8: Instant Feedback

Purpose:
- Reinforce learning after each answer or after a batch

Content:
- correct or incorrect state
- correct answer
- optional breakdown
- encouraging message

Optional behavior:
- For challenge mode, show only final correctness

### Screen 9: Session Summary

Purpose:
- Show performance and motivate return usage

Metrics:
- total correct
- total wrong
- score
- accuracy percent
- time spent
- average response time
- weak area summary
- badges earned

Actions:
- retry mistakes
- practice again
- go to dashboard

### Screen 10: Parent Dashboard

Purpose:
- Give parents visibility into progress and usage

Sections:
- overall child progress
- topic-wise performance charts
- practice frequency
- last 7 days and 30 days activity
- weak areas
- recommended next level
- subscription status

Actions:
- adjust settings
- add another child
- upgrade plan
- export report later

### Screen 11: Session History

Purpose:
- Review detailed practice data

Filters:
- child
- topic
- date range
- difficulty

Table/list fields:
- session date
- topic
- settings summary
- score
- accuracy
- duration

### Screen 12: Subscription / Pricing

Purpose:
- Convert free users to paid users

Plans:
- Free Starter
- Premium Family
- School / Teacher later

Free starter example:
- limited daily practice
- limited topics or fewer advanced modes
- default browser voice

Premium example:
- full topics
- natural voice
- advanced analytics
- multiple child profiles
- mistake review and certificates

### Screen 13: Profile and Settings

Purpose:
- Manage account and preferences

Sections:
- parent account
- child profiles
- voice defaults
- speed defaults
- notifications
- privacy preferences

### Screen 14: Admin Dashboard

Purpose:
- Manage the platform and future growth

Sections:
- user counts
- active subscriptions
- session analytics
- topic performance trends
- content/modules management
- support/audit logs

### Screen 15: Admin Feature Module Manager

Purpose:
- Allow future subject expansion without redesign

Capabilities:
- create subject
- add chapter/topic
- enable/disable for plans
- configure metadata
- publish later

Example future subjects:
- fractions
- decimals
- memory drills
- logical reasoning

## 5. End-to-End User Flows

### Flow A: First-time Parent Journey

1. Parent lands on site
2. Clicks `Start Free`
3. Creates account
4. Adds child profile
5. Selects voice and default level
6. Reaches child dashboard
7. Starts first practice
8. Reviews summary
9. Returns to parent dashboard

### Flow B: Returning Child Practice Journey

1. Child opens dashboard
2. Chooses topic
3. Adjusts session settings or uses preset
4. Completes practice session
5. Sees results
6. Earns streak/reward
7. Starts another session or exits

### Flow C: Free-to-Paid Conversion Journey

1. Parent uses free plan for several sessions
2. Parent sees locked premium features like natural voice or advanced analytics
3. Parent visits pricing
4. Upgrades subscription
5. Premium features unlock instantly

### Flow D: Admin Expansion Journey

1. Admin logs into dashboard
2. Creates new subject module
3. Configures metadata and access rules
4. Publishes feature
5. New subject appears in allowed plans

## 6. Functional Requirements

### Practice Engine

- Generate questions by topic and difficulty
- Support configurable number count per question
- Support configurable digits length
- Support session presets and custom settings
- Support answer validation
- Support timer and untimed modes

### Audio Engine

- Speak numbers clearly and naturally
- Support boy/girl voice selection
- Support adjustable playback speed
- Support repeat audio
- Support configurable pause between spoken numbers

### Profiles and Access

- Parent account creation and login
- Multiple child profiles under one parent account
- Role-based permissions for parent and admin

### Analytics and Audit

- Store each session in database
- Store each question and answer for analysis
- Track accuracy, time, streaks, and topic progress
- Record audit events for important actions

### Subscription

- Free starter package
- Premium subscription package
- Feature gating by plan

### Admin Extensibility

- Subject/module system for later growth
- Ability to enable features per plan and role

## 7. Non-Functional Requirements

- Mobile-first responsive design
- Fast load time on low-end devices
- Accessible UI with large touch targets
- Secure authentication and row-level data isolation
- Privacy-safe handling of child data
- Scalable data model for future subjects

## 8. Recommended Tech Stack

### Best MVP stack for free deployment

- Frontend: Next.js
- Styling: Tailwind CSS
- UI primitives: shadcn/ui or custom lightweight components
- Database: vendor-neutral SQL database
- Auth: custom auth or a portable auth library
- Hosting: Vercel Hobby
- File storage: local or cloud object storage chosen later
- Charts: Recharts
- Payments later: Stripe

### Voice strategy

Phase 1:
- Use browser `SpeechSynthesis` for zero-cost voice playback

Phase 2:
- Add premium natural voice provider such as ElevenLabs

Recommended product model:
- Free users get browser voice
- Premium users get natural voice

## 9. Database Schema

### Table: users

Purpose:
- Stores parent and admin accounts

Fields:
- id UUID primary key
- auth_user_id UUID unique
- role text check in (`parent`, `admin`)
- full_name text
- email text unique
- country text
- created_at timestamp
- updated_at timestamp

### Table: child_profiles

Purpose:
- Stores child-specific learning accounts

Fields:
- id UUID primary key
- parent_user_id UUID references users(id)
- display_name text
- age integer
- avatar_key text
- default_voice text check in (`male`, `female`)
- default_voice_speed numeric
- default_pause_ms integer
- default_level text
- created_at timestamp
- updated_at timestamp

### Table: subscription_plans

Purpose:
- Defines available plans

Fields:
- id UUID primary key
- code text unique
- name text
- billing_interval text check in (`monthly`, `yearly`, `one_time`, `free`)
- price_amount numeric
- currency text
- is_active boolean
- created_at timestamp

### Table: user_subscriptions

Purpose:
- Tracks parent subscription state

Fields:
- id UUID primary key
- user_id UUID references users(id)
- plan_id UUID references subscription_plans(id)
- status text check in (`trial`, `active`, `past_due`, `canceled`, `expired`)
- start_date timestamp
- end_date timestamp
- provider text
- provider_subscription_id text
- created_at timestamp
- updated_at timestamp

### Table: subjects

Purpose:
- Future-proof subject/module catalog

Fields:
- id UUID primary key
- code text unique
- name text
- description text
- is_active boolean
- sort_order integer
- created_at timestamp

Examples:
- abacus_add_sub
- multiplication
- division
- square_roots
- cube_roots

### Table: feature_modules

Purpose:
- Allows admins to add future modules by subject/feature

Fields:
- id UUID primary key
- subject_id UUID references subjects(id)
- module_key text unique
- module_name text
- config_json jsonb
- is_active boolean
- created_at timestamp
- updated_at timestamp

### Table: plan_features

Purpose:
- Controls what each subscription plan can access

Fields:
- id UUID primary key
- plan_id UUID references subscription_plans(id)
- feature_key text
- feature_value jsonb
- created_at timestamp

Examples of feature_key:
- max_children
- natural_voice_enabled
- advanced_analytics_enabled
- max_daily_sessions
- roots_enabled

### Table: practice_sessions

Purpose:
- Stores one full practice run

Fields:
- id UUID primary key
- child_profile_id UUID references child_profiles(id)
- subject_id UUID references subjects(id)
- session_mode text
- difficulty_level text
- number_count_per_question integer
- digits_per_number integer
- total_questions integer
- voice_type text
- voice_speed numeric
- pause_ms integer
- timer_enabled boolean
- started_at timestamp
- completed_at timestamp
- total_correct integer
- total_incorrect integer
- score numeric
- accuracy numeric
- average_response_ms integer
- duration_ms integer
- created_at timestamp

### Table: session_questions

Purpose:
- Stores generated questions inside a session

Fields:
- id UUID primary key
- session_id UUID references practice_sessions(id)
- question_index integer
- prompt_json jsonb
- expected_answer numeric
- spoken_sequence_json jsonb
- created_at timestamp

### Table: session_answers

Purpose:
- Stores child answers and correctness

Fields:
- id UUID primary key
- session_question_id UUID references session_questions(id)
- answer_value text
- is_correct boolean
- response_ms integer
- answered_at timestamp

### Table: child_progress_snapshots

Purpose:
- Stores periodic aggregate progress for faster dashboard rendering

Fields:
- id UUID primary key
- child_profile_id UUID references child_profiles(id)
- subject_id UUID references subjects(id)
- snapshot_date date
- total_sessions integer
- total_questions integer
- average_accuracy numeric
- average_response_ms integer
- strongest_level text
- weakest_skill_note text

### Table: achievements

Purpose:
- Stores awards and badges

Fields:
- id UUID primary key
- code text unique
- name text
- description text
- rule_json jsonb
- created_at timestamp

### Table: child_achievements

Purpose:
- Stores earned badges

Fields:
- id UUID primary key
- child_profile_id UUID references child_profiles(id)
- achievement_id UUID references achievements(id)
- earned_at timestamp

### Table: audit_logs

Purpose:
- Stores key platform and account actions

Fields:
- id UUID primary key
- actor_user_id UUID references users(id)
- actor_role text
- action text
- entity_type text
- entity_id UUID
- metadata_json jsonb
- created_at timestamp

## 10. Initial Feature Gating Model

### Free Starter

- 1 parent account
- 1 child profile
- addition and subtraction
- multiplication and division basics
- limited sessions per day
- browser-based voice
- basic session history

### Premium Family

- multiple child profiles
- all practice topics
- natural voice
- advanced analytics
- mistake review mode
- badges and certificates
- priority new modules

## 11. MVP Scope

### Included in MVP

- Landing page
- Parent signup/login
- Child profile creation
- Child dashboard
- Topic selection
- Session setup
- Addition/subtraction practice engine
- Multiplication/division practice engine
- Browser voice playback
- Session results page
- Parent dashboard with basic analytics
- Session history
- Free and premium plan structure
- Database storage for all session activity

### Defer to Phase 2

- Square roots
- Cube roots
- Natural premium voice provider integration
- Multi-language support
- Certificates
- Teacher/school mode
- Advanced recommendations
- PDF reports

## 12. MVP Build Plan

### Phase 0: Foundation

Deliverables:
- Next.js app scaffold
- Tailwind setup
- database layer integration
- Auth flow
- base layout system
- design tokens

Tasks:
- Create app shell
- Create routing structure
- Set up database connection and auth
- Add role model for parent/admin
- Add child profile structure

### Phase 1: Core Parent + Child Experience

Deliverables:
- Landing page
- signup/login
- onboarding
- child dashboard

Tasks:
- Build landing page
- Build authentication pages
- Build first child onboarding
- Build child profile cards
- Build topic tiles

### Phase 2: Practice Engine V1

Deliverables:
- session setup
- question generation
- addition/subtraction
- multiplication/division

Tasks:
- Build practice configuration form
- Implement question generator logic
- Implement answer validation
- Create practice session page
- Add results summary page

### Phase 3: Voice + Tracking

Deliverables:
- browser voice playback
- session persistence
- analytics capture

Tasks:
- Integrate browser speech synthesis
- Add voice speed controls
- Add pause control
- Save sessions, questions, and answers
- Track response timing and summary metrics

### Phase 4: Parent Dashboard + Monetization Readiness

Deliverables:
- parent analytics dashboard
- session history
- pricing page
- feature locks

Tasks:
- Build parent reporting screens
- Add plan gating utilities
- Mark premium-only features in UI
- Create pricing page structure

### Phase 5: Admin Foundations

Deliverables:
- admin dashboard shell
- subject/module management structure

Tasks:
- Add admin routes
- Add module/subject management tables and UI skeleton
- Add audit log viewer basics

## 13. Suggested 2-Week MVP Sprint Plan

### Week 1

- Day 1: Project setup and auth
- Day 2: Data model and child onboarding
- Day 3: Child dashboard and topic selection
- Day 4: Session setup and generator logic
- Day 5: Practice flow and answer handling
- Day 6: Voice playback and results screen
- Day 7: Session persistence and cleanup

### Week 2

- Day 8: Parent dashboard
- Day 9: Session history and charts
- Day 10: Pricing and plan gating
- Day 11: Admin shell and audit basics
- Day 12: UI polish and mobile responsiveness
- Day 13: QA and bug fixes
- Day 14: Deploy to Vercel

## 14. Suggested Folder Structure

```text
src/
  app/
    (marketing)/
    (auth)/
    parent/
    child/
    admin/
    api/
  components/
    ui/
    marketing/
    dashboard/
    practice/
  lib/
    auth/
    db/
    practice/
    analytics/
    billing/
    voice/
  types/
  styles/
db/
  migrations/
```

## 15. Revenue Expansion Options

- Family yearly plans
- Natural voice add-on
- School and coaching center dashboards
- Printable worksheets
- Ranked challenges or tournaments
- Certificate generation
- Premium adaptive practice recommendations
- Referral discounts

## 16. Key Product Decisions

### Decision 1: Web app first

Why:
- fastest to build
- easiest free deployment
- accessible across laptop, tablet, and phone

### Decision 2: Parent-managed account model

Why:
- better for child safety
- easier billing
- simpler subscription logic

### Decision 3: Browser voice first, natural voice later

Why:
- free to launch
- avoids immediate TTS cost risk
- keeps architecture ready for premium upgrade

### Decision 4: Subject/module architecture from day one

Why:
- allows later addition of new subjects
- avoids painful database redesign

## 17. Next Build Recommendation

The best next step is to convert this spec into implementation work:

1. scaffold the Next.js app
2. create the database schema
3. build the first responsive screens
4. implement addition/subtraction practice flow
5. add browser voice playback

Once that is stable, layer in premium natural voice and advanced analytics.
