# Frontend Testing

## Manual tests
| Test | Result |
|---|---|
| Dashboard cards and charts display | Passed |
| Cards change from 4 to 2 columns in a narrower window | Passed |
| Reports page shows the Sales table | Passed |
| Login form shows a clear message when the backend is not running | Passed |
| Wrong login details show "Invalid email or password" | Passed |
| Login with real credentials (sales_rep) | Passed |
| Dashboard shows live Total Leads count | Passed |
| Dashboard shows live Contacts and Companies counts | Not verified |
| Opening a page without login redirects to /login | Not verified |
| Logout returns to the login page | Not verified |
| Server unreachable with saved session shows Retry | Not verified |
| Login with manager account | Not verified |
| CSV file downloads and opens correctly | Not verified |
| Other report types in dropdown | Not verified |
| Phone width layout | Not verified |

## Code checks
| Check | Result |
|---|---|
| npx tsc --noEmit | Passed |
| npm run lint | Passed |
| npm run build | Passed on an earlier version, rerun pending |

## Automated tests
None yet.