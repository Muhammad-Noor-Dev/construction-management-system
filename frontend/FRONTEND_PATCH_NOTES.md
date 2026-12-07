# HR Builders CMS — Frontend patch notes

This branch removes Reports and Payroll/Payslip functionality from the frontend and backend. The database schema is retained unchanged, including its existing payroll tables.

## Updates in this revision
- Fixed project edit flow: form values reset when opening a different project, validates required values and date order, shows saving state, awaits data refresh, and no longer opens the completion editor after saving project details.
- Fixed project completion refresh so the updated percentage is fetched again after saving.
- Improved client receipts: only invoices with an outstanding balance are selectable; unpaid balance is shown clearly; the user can create an invoice when none is outstanding; payment history refreshes after saving.
- Added a contractor-payment action in the Finance workspace, with refresh after saving.
- Fixed warehouse detail loading states and added readable unavailable/not-found states instead of an empty page.
- Improved inventory workflows: show available stock in material requests, validate quantities before submitting, support requesting stock for a site from its site workspace, and distinguish site consumption records from warehouse stock movements.
- Added site material-consumption create/update UI using existing endpoints and schema fields.
- Added Admin-only system account creation from Administration and employee profiles. This uses the existing `/users` endpoint and seeded role IDs. The current schema does **not** contain an employee-to-user foreign key, so the UI explicitly warns that a login is a separate user record and is not linked to the employee record.
- Removed Reports, Payroll, and Payslips screens, routes, permissions, services, and related employee compensation fields. Existing project, workforce, attendance, finance, and materials workflows remain in place.

## Install and run
From this `frontend` folder:

```bash
npm install
npm run dev
```

The frontend expects the API at `http://localhost:5000/api` by default. To change it, copy `.env.example` to `.env` and set `VITE_API_URL`.

## Verification
- A frontend production build and backend test run have not yet been performed for this branch. Run `npm run build` in `frontend` and `npm test` in `backend`, then exercise the retained workflows against PostgreSQL.
- `node_modules` is intentionally excluded from the ZIP.
