# 🏥 HEMP — Hospital Equipment Maintenance Portal

A fully client-side web application for tracking, scheduling, and reporting on hospital medical equipment maintenance. Built with pure HTML, CSS, and vanilla JavaScript — no frameworks or backend required.

---

## 📁 Project Structure

```
hemp/
├── index.html     — Application layout and all modal templates
├── styles.css     — Design system, components, responsive styles
└── script.js      — All app logic, data management, rendering
```

---

## 🚀 Getting Started

1. Download all three files into the **same folder**.
2. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
3. The app loads with pre-seeded demo data automatically.
4. All data is saved in your browser's `localStorage` — no internet or server needed.

> ✅ No installation. No npm. No build step. Just open and use.

---

## 🖥️ Features

### 1. Dashboard
- Live fleet status banner with an animated ECG trace
- Colour changes to **amber** (attention needed) or **red** (critical issue) automatically
- Stats cards: total equipment, operational count, PM due/overdue, open complaints
- Fleet breakdown bar chart by equipment type
- Attention list showing overdue PM tasks, open complaints and out-of-service devices

### 2. Equipment Registry
- Add, edit, and delete medical equipment records
- Fields tracked:
  - Equipment name, type, model, serial number
  - Department / location
  - **Installation date**
  - Current status (Working / Under Repair / Out of Service)
  - PM frequency (in months)
  - Last PM date
  - **Function & working principle** (auto-suggested per equipment type, editable)
- Filter by equipment type or status
- Global search across name, ID, serial number, department
- Equipment types supported:
  - ECG Machine
  - Ventilator
  - Infusion Pump
  - Patient Monitor
  - Other

### 3. Preventive Maintenance (PM) Schedule
- Auto-calculates next PM due date from last PM date + frequency
- Urgency flags:
  - 🔴 **Overdue** — past due date
  - 🟡 **Due in 7 days** — due within the week
  - 🟢 **Upcoming** — scheduled for later
- Filter PM list by urgency tab
- Log a completed PM with date, technician name, and notes
- PM history table sorted by most recent

### 4. Complaints & Repairs
- Log a breakdown complaint for any equipment
- Fields: date, reported by, issue description, priority (Low / Medium / High / Critical)
- Logging a complaint automatically sets equipment status to **Under Repair**
- Record a repair with:
  - Date repaired, technician
  - Work performed
  - Parts replaced
  - Cost (₹)
  - Downtime (hours)
  - Equipment status after repair
- Filter complaints by status: Open / In Repair / Resolved
- View full repair details for resolved complaints

### 5. Service Reports
- **Per-equipment report** — full history including equipment info, function, PM history, complaints, repairs and total cost
- **Fleet summary report** — fleet-wide overview, status breakdown, overdue PM list, open complaints
- Both reports are fully **printable / savable as PDF** via browser print

---

## 🩺 Supported Equipment Types & Their Functions

| Type | Working Principle |
|---|---|
| **ECG Machine** | Records the heart's electrical activity through skin electrodes and prints/displays the waveform (electrocardiogram) used to detect rhythm and conduction abnormalities |
| **Ventilator** | Provides mechanical respiratory support by delivering controlled volumes/pressures of air-oxygen mixture to patients who cannot breathe adequately on their own |
| **Infusion Pump** | Delivers fluids, medications or nutrients into a patient's circulatory system at precisely controlled rates and volumes |
| **Patient Monitor** | Continuously displays vital signs — heart rate, SpO₂, blood pressure, temperature and respiration — and raises alarms on abnormal readings |

---

## 💾 Data Storage

- All data is stored in the browser's `localStorage` under the key `hemp_data_v1`.
- Data **persists between sessions** on the same browser/device.
- Data is **not synced** across devices or users.
- To reset to fresh demo data, click **"Reset demo data"** at the bottom of the sidebar.

### Data stored includes:
- Equipment records
- PM logs
- Breakdown complaints and repair records
- Auto-incrementing IDs for each record type (EQ-XXXX, PM-XXXX, CM-XXXX)

---

## 🎨 Design System

| Token | Value |
|---|---|
| Primary colour | `#0B5A6E` (deep teal) |
| Accent | `#2E8B8B` |
| Background | `#EFF4F4` |
| Font — body | IBM Plex Sans |
| Font — IDs/codes | IBM Plex Mono |
| Border radius | 10px (cards), 12px (panels), 14px (modals) |

Status colours follow a traffic light system:
- 🟢 Working / OK — green
- 🟡 Under Repair / Warning — amber
- 🔴 Out of Service / Danger — red

---

## 📱 Responsive Layout

- **Desktop (>880px):** Fixed sidebar + main content area
- **Mobile/Tablet (≤880px):** Sidebar hidden by default, toggled via hamburger menu button
- Print stylesheet hides navigation and controls, showing only the report document

---

## 🛠️ Browser Compatibility

| Browser | Support |
|---|---|
| Chrome / Edge | ✅ Full |
| Firefox | ✅ Full |
| Safari | ✅ Full |
| IE 11 | ❌ Not supported |

---

## 📋 Demo Data Included

On first load (or after reset), the portal seeds 8 demo equipment records:

| Equipment | Department | Status |
|---|---|---|
| ECG Machine — Cardiology 2 | Cardiology, 2nd Floor | Working |
| Ventilator — ICU Bed 4 | ICU | Under Repair |
| Infusion Pump — ICU Bed 2 | ICU | Working |
| Patient Monitor — Ward C | General Ward C | Working |
| Ventilator — OT 1 | Operation Theatre 1 | Out of Service |
| ECG Machine — Emergency | Emergency Ward | Working |
| Infusion Pump — Oncology 1 | Oncology Day Care | Working |
| Patient Monitor — ICU Bed 1 | ICU | Working |

It also seeds sample PM logs, complaints, and one resolved repair record so all views are populated from the start.

---

## 🔒 Limitations

- No user authentication or role-based access
- No multi-device or cloud sync (localStorage only)
- No image/file attachments for equipment records
- Currency is fixed to Indian Rupees (₹)
- Designed for single-hospital use

---

## 📄 License

Free to use and modify for hospital or educational purposes. Not intended for production clinical use without further validation and security hardening.

---

*Built with pure HTML · CSS · JavaScript — no dependencies, no build tools.*
