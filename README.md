# Government Civil Contractor Management System
## Project README & 5-Step AI Build Plan

**Project type:** Mobile-first React.js application with an APK-style interface  
**Frontend:** React.js (JavaScript), Vite, Tailwind CSS  
**Data storage:** Browser `localStorage` only  
**Backend/API/Database:** Not included in this demo phase  
**Primary goal:** Build a complete, client-presentable working prototype without missing any stated client requirement.

---

# 1. Project overview

Build a Government Civil Contractor Management System for a civil contracting business that handles government road, drainage, and building projects.

The company operates from Mumbai and Gujarat offices and manages approximately **10–15 active sites**. The application must help the owner/admin monitor tenders, EMD refunds, post-award documents, work orders, site execution, bills, payments, attendance, and project closure from one place.

The application must feel like a professional mobile app on a phone, while also adapting cleanly to desktop and tablet screens. It should be installable/packagable as an APK in a later step, but the initial build is a React web app with an APK-like mobile UI. Do not claim that a web app is already a native APK.

## Core build rules

1. Use React.js with JavaScript. Do not use TypeScript.
2. Use Tailwind CSS for styling. Do not use Bootstrap or a different CSS framework.
3. Use localStorage for all application data and settings in this prototype.
4. Do not add a backend, API, MongoDB, Firebase, or external database.
5. All important buttons, forms, filters, tabs, status changes, and navigation must work.
6. Save changes to localStorage and restore them after refresh or reopening the app.
7. Include realistic sample data so the client can understand the workflow immediately.
8. Keep the UI simple enough for office staff and site staff to use without training.
9. Make the layout mobile-first, responsive, and APK-style.
10. Do not silently remove, simplify away, or forget any requirement in this README.
11. Use reusable React components and clean folder structure.
12. Do not use fake buttons that do nothing. If a feature is not implemented, do not display it as an active feature.

---

# 2. Client requirements — complete checklist

## A. Company and operating context

- Government civil contractor.
- Work categories: roads, drainage, and buildings.
- Offices: Mumbai and Gujarat.
- Approximately 10–15 active project sites.
- The system is used by around 10–30 users (prototype data should support growth beyond this).
- The owner/admin needs an overall view; employees should see only the work relevant to their role and assignments.

## B. User roles and access

There are **four role types**. There may be multiple users under a role, especially multiple Site Managers.

### 1. Admin / Owner
Can:
- View the complete company dashboard.
- Create and assign tenders.
- View all tender stages, EMD records, and refund status.
- Configure post-award checklist items.
- Assign each checklist item to a responsible employee.
- Create work orders/projects and assign site managers.
- View all site progress, bills, payments, and pending work.
- Manage staff, roles, and site assignments.
- View attendance.
- Track final bills and completion certificates.
- View reports and alerts.

### 2. Tender Person
Can:
- View only tenders assigned to them.
- Enter tender EMD amount and reference number.
- Enter tender-related expenses.
- Update bid stages.
- Update tender outcome as Won or Lost.
- View EMD refund tasks assigned to them.
- Update refund progress/status for their assigned records.

### 3. Accounts Person
Can:
- View project bills and payment records relevant to accounts.
- Enter bills generated/submitted.
- Update payment received amount and date.
- See pending/outstanding balances.
- Track project-wise financial progress.
- Support final bill tracking at project closure.

### 4. Site Manager
- Multiple Site Manager accounts must be supported.
- Each Site Manager is assigned to one or more specific sites by Admin.
- A Site Manager must see and update only their assigned site(s).
- They can update physical progress and site updates.
- They can submit progress information and relevant site notes.
- They must not see or edit other site managers' sites.
- They should have a simple mobile-first screen for use at the construction site.

**Prototype note:** Role switching can be simulated locally for the demo. This is not secure authentication. Real access control must be implemented server-side in a production version.

---

# 3. Module-by-module functional requirements

## Module 1 — Dashboard / Command Center

### Admin dashboard
Show:
- Total active projects/sites.
- Total contract/project value.
- Total tenders, submitted tenders, won tenders, and lost tenders.
- Total EMD pending for refund.
- Post-award checklist pending count.
- Total bills generated.
- Payments received.
- Outstanding payment amount.
- Average physical progress.
- Average financial progress.
- Delayed/at-risk sites.
- Critical action alerts with responsible person's name.
- Project/site overview.
- Tender pipeline overview.
- Monthly billing/collection visualisation.
- Quick actions: Add Tender, Create Project/Work Order, Add Bill, View Pending EMD.

### Role-based dashboards
- Tender Person: assigned tenders, bid-stage deadlines/status, expenses, EMD refund follow-ups.
- Accounts Person: bills, payment received, outstanding amount, pending final bills.
- Site Manager: assigned site(s), physical progress, financial progress read-only where appropriate, target progress, update action, site alerts.

Dashboard numbers must be calculated from the saved localStorage records, not hard-coded totals.

## Module 2 — Tender Management

Workflow:
1. Admin creates or records a tender.
2. Admin assigns the tender to a Tender Person.
3. Assigned Tender Person sees it in their account.
4. Tender Person enters:
   - Tender name/title.
   - Department/authority (optional field).
   - Tender reference number.
   - EMD amount.
   - EMD payment/reference number.
   - Tender-related expenses.
   - Submission date/deadline.
   - Bid stage.
5. Tender Person updates bid stages:
   - Submitted.
   - Technical Bid Open.
   - Financial Bid Open.
6. Tender outcome is updated:
   - In Process / Submitted.
   - Won.
   - Lost.
7. Admin can view all tenders and assigned owners.

Required tender fields should have validation. Add search, filters, and status indicators.

## Module 3 — Lost Tender / EMD Recovery

When a tender is marked Lost:
- The EMD amount must become a pending refund record.
- Preserve the tender reference and EMD reference number.
- Assign a staff member responsible for recovery.
- Display the refund task on that employee's dashboard/task list.
- Keep the amount pending until refund is actually received.
- Allow responsible staff to update follow-up notes and refund status.
- Admin can see all pending EMD refunds and the person responsible.
- When refund is received, record the received date and mark it Refunded.
- Do not automatically mark an EMD as refunded just because the tender is Lost.

EMD record fields:
- Tender link/name.
- Tender reference.
- EMD amount.
- EMD transaction/reference number.
- Responsible employee.
- Refund status.
- Follow-up date.
- Notes.
- Refund received date.

## Module 4 — Won Tender / Post-Award Checklist

When a tender is marked Won:
- Create or start a post-award checklist for the awarded project.
- Admin can configure checklist items. The client expects approximately 10 items, but the number must be editable.
- Examples: signed contract papers, insurance/policy, Bank Guarantee (BG), work order, site handover, approvals, drawings, safety documents, and other required documents.
- Each checklist item must be assigned to a responsible person.
- Each item has Pending / In Progress / Completed status.
- Show responsible person's name and due date.
- Admin can see what is pending and with whom.
- Overall checklist status is:
  - Green / Ready only when every required item is Completed.
  - Red / Pending when one or more required items are incomplete.
- Allow Admin to add, edit, assign, and remove checklist items.
- Keep an activity/update note for each item.

## Module 5 — Work Order & Project Creation

After award, Admin creates the work order/project record.

Work order baseline must include:
- Project/work order name and unique project ID.
- Government department/client/authority.
- Work category: Road / Drainage / Building / Other.
- Project/site address and city/state.
- Office/region: Mumbai / Gujarat / Other.
- Project value / contract amount.
- Project start date.
- Project end date.
- Total project duration.
- Assigned Site Manager.
- Project status.
- Work order/reference number.
- Notes/attachments placeholder (local demo only; do not claim cloud upload).

The project baseline should remain visible so later progress can be compared with the original contract value and duration.

## Module 6 — Site Management & Progress Tracking

- Admin can see all sites.
- Each Site Manager can access only assigned site(s).
- Site Manager can update site progress from a mobile screen.
- Track **Physical Progress** and **Financial Progress separately**.
- Do not treat physical progress and financial progress as the same value.
- Store progress update date, percentage, notes, and updated-by user.
- Show previous progress history / update timeline.
- Display project start/end dates and duration.
- Highlight delayed or at-risk projects.
- Show target vs actual monthly progress.
- Calculate monthly target from the contract baseline.

Example supplied by the client:
- Contract value: ₹18 crore.
- Duration: 12 months.
- Simple average monthly financial target: ₹1.5 crore/month.

Use this example in demo/help text. For each project, calculate:
`Monthly target = Contract value ÷ Project duration in months`

Show:
- Monthly target.
- Actual billed/financial progress where data exists.
- Physical completion percentage.
- Financial completion percentage.
- Variance from target.
- Site manager and last updated date.

Do not assume financial progress equals payment received; distinguish project financial progress, bills generated, and payments collected.

## Module 7 — Accounts & Bills

Accounts Person can:
- Create/record a project bill.
- Link bill to a project/work order.
- Enter bill number/reference.
- Enter bill date and amount.
- Enter amount received.
- Enter payment received date/reference.
- View remaining/pending amount.
- Update partial payments over time.
- Mark bill as Pending / Partial / Received.
- View project-wise billing and collection totals.

Admin can view all projects' bills and payment status.

Calculations:
- Bill balance = Bill amount − total amount received.
- Outstanding = sum of all bill balances.
- Collection = sum of payments actually received.
- Do not mark a bill Received until the full bill amount is received.

## Module 8 — Project Closure

At the end of the project, track:
- Final Bill preparation/submission/status.
- Final Bill amount and submission date (where applicable).
- Completion Certificate status.
- Certificate received date/reference (where applicable).
- Remaining payment/outstanding amount.
- Project closure status.

A project should not be shown as fully closed until the required final bill and completion certificate conditions are met. Admin should be able to see what is still pending.

## Module 9 — Staff Attendance

- Admin can view attendance for all employees.
- Staff records should include employee name, role, and assigned office/site.
- Mark Present / Absent / Half Day.
- Store attendance date.
- Show daily attendance summary.
- Filter by date, employee, role, office, and site where applicable.
- Site Manager should be able to mark/view attendance only within the permissions assigned by the product workflow.
- Do not depend on WhatsApp or external messaging integrations.

## Module 10 — Team & Assignments

- Admin can add/edit staff.
- Each staff member has name, role, office/region, and active/inactive status.
- Multiple users can have the same role.
- Multiple Site Managers must be supported.
- Assign Site Manager to project/site.
- Assign Tender Person to tender.
- Assign checklist responsibility to employees.
- Assign EMD recovery responsibility to employees.
- Make assignment ownership visible in relevant tables and dashboards.

## Module 11 — Reports, filters and alerts

Include:
- Tender status report.
- Won/Lost tender summary.
- EMD pending/refunded report.
- Post-award checklist pending report.
- Project progress report.
- Physical vs financial progress report.
- Monthly target vs actual report.
- Bill/payment/outstanding report.
- Attendance summary.
- Project closure pending report.

Useful filters:
- Date range.
- Project/site.
- Tender status.
- Assigned employee.
- Office/region.
- Work category.

Alerts should identify the actual pending item and responsible employee. Use sample data clearly labelled as demo data.

---

# 4. UI / UX design direction

## Product feel
A premium, modern civil-infrastructure management app. It should look like a practical business application, not a generic admin template.

## Theme
Provide both:
- Light theme.
- Dark theme.

Include a visible theme toggle. Save the selected theme in localStorage and restore it on refresh.

## Mobile / APK-style layout
- Mobile-first responsive layout.
- On mobile, use a compact top bar and bottom navigation or a mobile navigation drawer.
- Large tap targets and readable labels.
- Forms should fit phone screens without horizontal scrolling.
- Tables should become stacked cards or horizontally scrollable only when appropriate.
- Keep common site actions reachable in 1–3 taps.
- Make it feel like an app when opened on a phone.
- Use an app icon/branding placeholder and installable PWA configuration if appropriate.
- APK packaging with Capacitor can be prepared after the React app is stable; do not add a backend.

## Desktop layout
- Sidebar navigation.
- Top header with page title, role selector for demo, theme toggle, and quick action.
- Spacious cards and readable tables.
- Dashboard with meaningful charts and alerts.

## Visual language
- Light: soft grey/white surfaces, navy text, blue primary actions, restrained orange warnings.
- Dark: deep navy background, slightly lighter navy cards, readable light text, blue actions, orange warnings.
- Green = completed/received/on track.
- Orange = pending/in progress/attention.
- Red = overdue/at risk/lost where appropriate.
- Use consistent status chips, progress bars, icons, empty states, confirmations, and toast messages.
- Avoid excessive gradients, crowded screens, and tiny text.

## Key screens
1. Login / demo role entry.
2. Role-based dashboard.
3. Tender list and tender detail.
4. EMD recovery list and detail.
5. Post-award checklist.
6. Project/work order list and detail.
7. Site manager mobile progress update.
8. Accounts bill register and payment update.
9. Attendance.
10. Project closure.
11. Team/employee management.
12. Reports and filters.
13. Settings/theme.

---

# 5. Data and localStorage requirements

Use one versioned localStorage structure, for example:
- `contractorPro_v1_users`
- `contractorPro_v1_tenders`
- `contractorPro_v1_emd`
- `contractorPro_v1_checklists`
- `contractorPro_v1_projects`
- `contractorPro_v1_progress`
- `contractorPro_v1_bills`
- `contractorPro_v1_payments`
- `contractorPro_v1_attendance`
- `contractorPro_v1_closures`
- `contractorPro_v1_settings`

You may choose a single versioned root object instead, provided the structure is consistent and maintainable.

Requirements:
- Create realistic initial demo data on first launch.
- Never overwrite existing saved user data on every refresh.
- Save after every create/update/delete/status change.
- Load saved records when app starts.
- Add a Reset Demo Data option with confirmation.
- Add export/import JSON backup if feasible.
- Validate numeric values and prevent negative money/progress values.
- Progress percentages must remain between 0 and 100.
- Use stable IDs, not array indexes, for record updates.
- Handle missing or corrupted localStorage data gracefully.
- Do not put secrets or real sensitive credentials in localStorage.

**Important limitation:** localStorage is browser/device-specific. It does not synchronize data between different phones or employee accounts. The prototype simulates roles on one device. Explain this honestly in the client demo.

---

# 6. Suggested React project structure

```text
contractor-management-erp/
├── public/
│   ├── icons/
│   └── manifest.webmanifest
├── src/
│   ├── app/
│   │   ├── App.jsx
│   │   ├── routes.js
│   │   └── permissions.js
│   ├── components/
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── cards/
│   │   ├── forms/
│   │   ├── tables/
│   │   ├── charts/
│   │   ├── status/
│   │   └── feedback/
│   ├── pages/
│   │   ├── Dashboard/
│   │   ├── Tenders/
│   │   ├── EMD/
│   │   ├── Checklists/
│   │   ├── Projects/
│   │   ├── Sites/
│   │   ├── Accounts/
│   │   ├── Attendance/
│   │   ├── Closure/
│   │   ├── Team/
│   │   └── Reports/
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── DataContext.jsx
│   ├── hooks/
│   ├── services/
│   │   ├── storage.js
│   │   ├── seedData.js
│   │   └── calculations.js
│   ├── utils/
│   ├── index.css
│   └── main.jsx
├── README.md
├── package.json
└── vite.config.js
```

---

# 7. Running the app (Windows PowerShell)

```powershell
npm install
npm run dev
```

Build for production:

```powershell
npm run build
npm run preview
```
