# Frontend Architecture

## Technology
Next.js (App Router), React, TypeScript, Tailwind CSS.

## Folder structure (frontend/src)
- app/ : pages and common layout
- components/layout/ : Sidebar, Header
- components/ui/ : Button, Card, SearchBar, StateMessage
- components/dashboard/ : BarChart, RecentActivities
- services/ : sampleData.ts, csv.ts
- types/ : dashboard.ts

## Pages
- / : Dashboard
- /reports : Reports with CSV export

## Layout
layout.tsx shows the Sidebar and Header on every page.
On small screens the Sidebar moves to the top.

## Data
All data is temporary sample data from services/sampleData.ts.
Backend APIs are not connected yet.

## Pending
- Leads, Deals and Tasks pages (other members)
- Authentication and API integration
- Server-side authorization for export