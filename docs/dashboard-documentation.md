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
Temporary sample data from services/sampleData.ts.
Values are typed in by hand and are not calculated from real records.

## Pending
- Connect to backend APIs
- Loading and error states
- Agree on "Won deal" and sales value definitions with Member 3
- Reconcile Won deal totals with deal records