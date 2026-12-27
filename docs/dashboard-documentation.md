# Dashboard Documentation

## Page
Route: /
File: frontend/src/app/page.tsx

## Statistic cards
Total Leads, Total Contacts, Total Companies, Total Deals,
Won Deals, Sales Value (INR), Pending Tasks, Overdue Tasks.

## Charts
- Leads by Status
- Deals by Pipeline Stage
- Monthly Sales
- Won vs Lost

Bar width = value divided by the largest value in that chart.

## Recent Activities
Shows activity text and date.

## Data source
- Live from backend: Total Leads, Total Contacts, Total Companies,
  Leads by Status.
- Sample data: deals, sales value, tasks, the other three charts
  and Recent Activities.

## States
Loading message, error message and Retry button for live data.

## Pending
- Deal and task APIs (Members 3 and 4)
- Agree on "Won deal" and sales value definitions with Member 3
- Reconcile Won deal totals with deal records
- Test live counts with a real login