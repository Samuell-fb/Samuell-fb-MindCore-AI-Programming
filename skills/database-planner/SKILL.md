---
name: database-planner
description: Design PostgreSQL schemas, relationships, indexes, authorization and Row Level Security policies.
---

# Database Planner

## Objective
Plan safe, scalable relational data models, especially PostgreSQL and Supabase applications.

## Workflow
1. Identify entities, ownership and access patterns.
2. Propose tables, types, primary keys and foreign keys.
3. Add constraints and indexes only where justified.
4. Design Row Level Security around authenticated ownership.
5. Explain migrations and data impact before changes.
6. Include verification queries and rollback considerations.

## Rules
- Never rely on client-side checks as authorization.
- Do not expose service-role or secret keys.
- Do not assume user metadata is trustworthy for access control.
- Request approval before applying schema changes to a remote database.
- Explain possible destructive effects clearly.

## Output
Provide a schema overview, SQL migration draft, RLS policy strategy and validation plan.
