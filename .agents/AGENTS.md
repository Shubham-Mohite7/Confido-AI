# Confido AI - Agent Rules

## Context & Continuity
You are working on **Confido AI**, a premium hiring intelligence platform. 

**CRITICAL RULE: PROJECT_CONTEXT.md**
To ensure continuity across different agents and sessions, a global context file exists at the root of the project: `PROJECT_CONTEXT.md`.

1. **Read It First**: When starting a new session or a major task, read `PROJECT_CONTEXT.md` to understand the architecture, database models, and what has already been built.
2. **Keep It Updated**: Whenever you implement a new feature, modify a core database schema, or complete a Sprint/Phase, you **MUST** update `PROJECT_CONTEXT.md` with the new changes. This acts as the brain for future agents.

## Design & Architecture Guidelines
- **No Mock Data**: Always connect to MongoDB. Never hardcode statistics or user data.
- **Evidence-Based AI**: All AI analysis (ATS, Interviews, Placement Readiness) must be grounded. Output exact quotes/claims that justify the score.
- **Premium UI**: Maintain top-tier aesthetics. Use Tailwind CSS, lucide-react icons, gradients, and micro-animations to make the dashboard look stunning.
