<div align="center">
  <img src=".github/assets/banner.png" alt="MediAlert banner" width="100%" />
</div>

<h1 align="center">MediAlert</h1>

<p align="center"><b>The right dose, at the right minute, for the whole family.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=20232A" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind-CSS-38BDF8?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/UI-Radix-161618" alt="Radix UI" />
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#the-reminder-loop">Reminder loop</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#limits">Limits</a>
</p>

---

MediAlert is a mobile-first web app for people who take medicine every day, and for the family members who help them. It keeps a schedule, fires an alert at the right minute, logs each dose, watches stock, and turns consistency into a streak and badges. The same routine carries the health side: vitals, tests, appointments, reports and refills.

## At a glance

| | |
|---|---|
| **Type** | Mobile-first health companion |
| **Frontend** | React 18, Vite, Tailwind CSS, Radix UI |
| **Backend** | Base44 (auth, entities, LLM calls) |
| **Shape** | 12 screens, 25+ entities, local alert timer |

## Features

| Area | What it does |
|---|---|
| **Medications** | Add by hand or scan a medicine QR code. Name, dosage, time, extra daily times, quantity, expiry. |
| **Dose alerts** | A timer checks the schedule every 10 seconds and opens an alert at the exact minute. Dismiss it to log the dose and reduce stock. Snooze for 5 minutes. |
| **Low stock** | Under 5 units, a card offers to add the item to the shopping list. |
| **Streak** | Counts consecutive days with every dose logged, and awards badges at 7, 30 and 100 days. |
| **Wellness score** | A daily score built from adherence, badges and completed goals. |
| **Family dashboard** | Members, goals, a shared calendar, emergency contacts and a leaderboard. |
| **Health records** | Vitals, wearable data, documents, medical tests, appointments and consultations. |
| **AI check-in** | A coach reads recent logs, goals and vitals and writes a short check-in. |
| **Languages** | UI strings come from a translation helper, so a new language is a data change. |

## The reminder loop

```mermaid
flowchart LR
    A[Medication<br/>time + additional_times] --> B[Timer every 10 s]
    B --> C{Clock matches<br/>a dose time?}
    C -- yes --> D[MedicationAlert]
    D -- dismiss --> E[Create MedicationLog]
    E --> F[quantity - 1]
    F --> G{quantity < 5?}
    G -- yes --> H[LowStockAlert<br/>+ shopping list]
    D -- snooze --> I[Hide 5 min,<br/>then show again]
```

The streak is calculated from `MedicationLog` dates, so it always matches saved data. A day with no log ends the streak.

## Screens

`Home` · `Medications` · `HealthTracking` · `HealthInsights` · `MedicalTests` · `DoctorConsultations` · `FamilyDashboard` · `RefillAutomation` · `Achievements` · `Reports` · `Profile` · `Settings`

Each screen is a file in `src/pages/`, opened through `createPageUrl()`.

## Quick start

```bash
npm install
cp .env.example .env.local      # fill in the two values
npm run dev
```

Open `http://localhost:5173`.

| Script | Job |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run preview` | Serve the build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc` over `jsconfig.json` |

## Configuration

| Variable | What it is |
|---|---|
| `VITE_BASE44_APP_ID` | Your Base44 app id |
| `VITE_BASE44_APP_BASE_URL` | Your Base44 backend URL |

## Data model

Entities live in `entities/` and are read through the Base44 client.

- **Core** — `Medication`, `MedicationLog`, `MedicineDatabase`, `MedicalTest`, `MedicalDocument`, `DoctorAppointment`, `RefillRequest`, `Pharmacy`
- **Health** — `HealthVital`, `WearableData`, `WellnessScore`, `HealthGoal`, `DietEntry`, `NutritionPlan`
- **Behaviour** — `Badge`, `MoodEntry`, `MindfulnessExercise`, `AICheckIn`, `ChatMessage`
- **Family** — `FamilyProfile`, `FamilyMember`, `FamilyEvent`, `FamilyGoal`, `EmergencyContact`
- **System** — `NotificationSettings`, `ShoppingList`

## Project structure

```text
.
├── entities/            # Base44 entity definitions
├── src/
│   ├── api/             # Base44 client
│   ├── components/
│   │   ├── ai/          # proactive check-in
│   │   ├── family/      # calendar, goals, emergency tab
│   │   ├── gamification/# badges, leaderboards, wellness score
│   │   ├── health/      # documents, coach
│   │   ├── medications/ # alert, card, form, QR scanner, stock
│   │   ├── nutrition/
│   │   ├── profile/
│   │   ├── telehealth/  # video call UI, doctor rating
│   │   └── ui/          # Radix-based kit
│   ├── pages/           # one file per screen
│   └── utils/
├── index.html
└── vite.config.js
```

## Limits

- Dose alerts fire only while a tab is open. This is a web app, not a native alarm clock, and browsers do not wake a closed tab to ring.
- Data comes from Base44 entities. Without a configured app, screens show empty states.
- MediAlert keeps records. It is not a medical device and gives no medical advice.

## License

Private project. All rights reserved.
