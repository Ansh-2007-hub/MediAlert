# MediAlert

**A medicine companion that reminds you who, when and which medicine to take — and keeps a family in the loop.**

MediAlert is a mobile-first web app for people who take medicine every day and for the family members who help them. It tracks a schedule, fires an alert at the right minute, logs each dose, watches stock, and turns consistency into a streak and badges. It also carries the health side of the same routine: vitals, medical tests, appointments, reports and refills.

Built with React 18, Vite, Tailwind CSS, Radix UI and the Base44 platform (auth, entities, LLM calls).

---

## What it does

| Area | Feature |
|---|---|
| 💊 **Medications** | Add by hand or scan a medicine QR code. Name, dosage, time, extra daily times, quantity, expiry. |
| ⏰ **Dose alerts** | A timer checks the schedule every 10 seconds and opens an alert at the exact minute. Dismiss it to log the dose and reduce stock. Snooze for 5 minutes. |
| 📉 **Low stock** | When quantity drops under 5, a low-stock card offers to add the item to a shopping list. |
| 🔥 **Streak** | Counts consecutive days with every dose logged, and awards badges at 7, 30 and 100 days. |
| 🏆 **Wellness score** | A daily score built from adherence, badges and completed goals. |
| 👨‍👩‍👧 **Family dashboard** | Family members, goals, a shared calendar, emergency contacts and a leaderboard. |
| 🩺 **Health records** | Vitals, wearable data, medical documents, medical tests, doctor appointments and consultations. |
| 🤖 **AI check-in** | A proactive coach reads recent logs, goals and vitals and writes a short check-in. |
| 🗣️ **Languages** | The UI reads its strings from a translation helper, so a new language is a data change. |

## Pages

`Home` · `Medications` · `HealthTracking` · `HealthInsights` · `MedicalTests` · `DoctorConsultations` · `FamilyDashboard` · `RefillAutomation` · `Achievements` · `Reports` · `Profile` · `Settings`

Each page maps to a file in `src/pages/` and is opened through `createPageUrl()`.

## How the reminder loop works

```mermaid
flowchart LR
    A[Medication entity<br/>time + additional_times] --> B[Timer every 10 s]
    B --> C{Clock matches<br/>a dose time?}
    C -- yes --> D[MedicationAlert overlay]
    D -- dismiss --> E[Create MedicationLog]
    E --> F[quantity - 1]
    F --> G{quantity < 5?}
    G -- yes --> H[LowStockAlert + shopping list]
    D -- snooze --> I[Hide for 5 min, then show again]
```

The streak is calculated from `MedicationLog` dates, so it always matches saved data. A day with no log ends the streak.

## Data model

Entities live in `entities/` and are read through the Base44 client:

- Core: `Medication`, `MedicationLog`, `MedicineDatabase`, `MedicalTest`, `MedicalDocument`, `DoctorAppointment`, `RefillRequest`, `Pharmacy`
- Health: `HealthVital`, `WearableData`, `WellnessScore`, `HealthGoal`, `DietEntry`, `NutritionPlan`
- Behaviour: `Badge`, `MoodEntry`, `MindfulnessExercise`, `AICheckIn`, `ChatMessage`
- Family: `FamilyProfile`, `FamilyMember`, `FamilyEvent`, `FamilyGoal`, `EmergencyContact`
- System: `NotificationSettings`, `ShoppingList`

## Run locally

```bash
npm install
cp .env.example .env.local      # fill in the two values
npm run dev
```

Open `http://localhost:5173`.

### Environment

| Variable | What it is |
|---|---|
| `VITE_BASE44_APP_ID` | Your Base44 app id |
| `VITE_BASE44_APP_BASE_URL` | Your Base44 backend URL |

### Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm run preview    # serve the build
npm run lint       # eslint
npm run typecheck  # tsc over jsconfig.json
```

## Project layout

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

- Dose alerts only fire while a tab is open. This is a web app, not a native alarm clock, and browsers do not allow background timers to wake a closed tab.
- Data comes from Base44 entities. Without a configured app the screens render empty states.
- The app is a record-keeping helper. It is not a medical device and does not give medical advice.

## License

Private project. All rights reserved.
