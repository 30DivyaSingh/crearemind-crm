# Deals and Sales Pipeline

## Access
- All endpoints need `Authorization: Bearer <token>`.
- Sales reps see and change only their own deals. Managers see and change all.
- The deal owner is always the company's owner. It is never taken from the request.
- Archived deals are hidden from everyone.

## Response format
```json
{ "success": true, "message": "Deal created", "data": {} }
```
Errors return `success: false` with a `message`.

## Fields
| Field | Type | Rules |
|---|---|---|
| title | String | Required, not blank |
| value | Number | Required, 0 or more (a number, not text) |
| companyId | ObjectId (Company) | Required on create, cannot be changed |
| contactIds | ObjectId[] (Contact) | At least one; same company and owner; not archived |
| primaryContactId | ObjectId (Contact) | Required; must be in contactIds |
| expectedCloseDate | Date | Optional, real date such as `2027-01-31` |
| leadId | ObjectId (Lead) | Set only by lead conversion; one deal per lead |
| stage | String | New, Qualified, Proposal, Negotiation, Won, Lost. Starts as New |
| stageHistory | Array | `from`, `to`, `changedBy`, `changedAt`. Set by the server |
| lostReason | String | Required when moving to Lost, up to 500 characters |
| closedAt | Date | Set by the server on Won or Lost |
| owner | ObjectId (User) | Set by the server |
| isArchived | Boolean | Set to true by DELETE. Default false |
| createdAt, updatedAt | Date | Set by the server |

## Endpoints
| Method and path | Purpose | Success |
|---|---|---|
| POST /api/deals | Create a deal | 201 |
| GET /api/deals | List deals, newest first | 200 |
| GET /api/deals/:id | View one deal | 200 |
| PATCH /api/deals/:id | Edit a deal | 200 |
| PATCH /api/deals/:id/stage | Change the stage | 200 |
| DELETE /api/deals/:id | Archive a deal | 200 |

### Create
```json
{
  "title": "Website project",
  "value": 50000,
  "companyId": "<company id>",
  "contactIds": ["<contact id>"],
  "primaryContactId": "<contact id>",
  "expectedCloseDate": "2027-01-31"
}
```

### List and view
- List fills in the company name and the primary contact (name, email, phone). `contactIds` are IDs.
- View also fills in all contacts.
- Create, edit, stage change and archive responses contain IDs only.

### Edit
- Editable: `title`, `value`, `contactIds`, `primaryContactId`, `expectedCloseDate`.
- Send only the fields you want to change.
- `"expectedCloseDate": null` removes the date.
- Sending a different `companyId` is rejected. Owner, lead and stage are ignored.
- Won and Lost deals cannot be edited.

### Change stage
```json
{ "stage": "Lost", "lostReason": "Price too high" }
```
- New, Qualified, Proposal and Negotiation move one step forward or back.
- Won is allowed only from Negotiation.
- Lost is allowed from any open stage.
- Won and Lost are final, for managers too.
- Stage and history are saved together.

### Archive
- The deal stays in the database with `isArchived: true`.
- Won and Lost deals can be archived.
- There is no restore endpoint.

## Errors
| Status | When |
|---|---|
| 400 | Invalid or missing data, disallowed stage move, editing a closed deal, company change |
| 401 | Not logged in |
| 403 | Creating a deal with another rep's company or lead |
| 404 | Deal, company, contact or lead not found, archived, or deal not accessible |
| 409 | A deal already exists for this lead, or the stage was changed by another request |

## Lead conversion
`POST /api/leads/:id/convert` with `title`, `value` and optional `expectedCloseDate`.
- The lead must be Qualified, not already converted, and have a company name.
- It finds or creates the company and contact, then calls `createDeal`.
- Everything is saved in one transaction.

## Notes for other modules
- Queries on deals should skip archived ones: `{ isArchived: { $ne: true } }`.
- The Deal frontend list and detail pages are being integrated separately through PR #19.
