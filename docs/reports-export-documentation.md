# Reports and Export Documentation

## Page
Route: /reports
File: frontend/src/app/reports/page.tsx

## Reports
- Sales (month-wise)
- Lead Conversion (leads by status)
- Deals (deals by stage)
- Task Completion (completed and pending)

## Export
File: frontend/src/services/csv.ts
- The selected report is downloaded as a CSV file.
- The file name is the report name, for example Sales.csv.
- Values are quoted. Text starting with = + - @ is prefixed
  with ' to reduce spreadsheet formula injection.

## Limitations
- Uses temporary sample data.
- No authorization yet. Export of real records must be checked
  on the server (to be coordinated with Member 1).
- Export of individual CRM records is not built yet.
- No date or status filters yet.