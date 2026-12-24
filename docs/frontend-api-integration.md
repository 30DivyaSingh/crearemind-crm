# Frontend API Integration

## Status
Not started. No backend APIs are connected.

## Rule
The frontend talks only to the Express backend, never directly to MongoDB.

## Needed from the team
| Owner | Needed |
|---|---|
| Member 1 | Login API, token handling, user roles, export authorization |
| Member 2 | Lead, contact and company APIs with sample responses |
| Member 3 | Deal APIs, stages, value fields, Won/Lost rules |
| Member 4 | Task and activity APIs with sample responses |

## Plan
Replace services/sampleData.ts with API calls, and add
loading and error states.