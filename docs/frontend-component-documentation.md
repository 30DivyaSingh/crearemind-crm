# Frontend Component Documentation

| Component | Location | Props | Purpose |
|---|---|---|---|
| Sidebar | components/layout | none | Navigation links |
| Header | components/layout | none | Page heading bar |
| Button | components/ui | standard button attributes | Actions such as export |
| Card | components/ui | title, value | Shows one statistic |
| SearchBar | components/ui | placeholder | Search input (design only) |
| StateMessage | components/ui | message | Empty or error message |
| BarChart | components/dashboard | title, data (label, value) | Horizontal bar chart |
| RecentActivities | components/dashboard | none | Latest activities (sample data) |

## Example
<Card title="Total Leads" value={25} />

## Notes
- SearchBar has no search logic yet.
- SearchBar and StateMessage are not used on any current page.
- Button styling is fixed; a passed className is overridden.