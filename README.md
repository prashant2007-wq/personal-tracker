# Grinder OS — Personal 24-Hour Academic & Placement Tracker

A minimalist, light-mode **24-hour daily timetable and 102-day execution tracker** built for **Semester 4 (Jan 4 – Apr 15, 2027)** at Rishihood University (B.Tech CS & AI). Designed to balance Sem 4 coursework, Sem 1–3 backlog recovery (DSA/ADA, Backend/AP, DBMS/DE, Frontend/WAP), competitive programming contests, fitness, and out-of-the-box engineering skills.

**Live Production App:** https://personal-tracker-rose-seven.vercel.app

---

## Core Features

### 1. Interactive Month Calendar with Auto Cut-Off
- Covers **January 4 – April 15, 2027** (102 days) across **5 structured phases**.
- **Automatic Day Cut-Off:** Days prior to the current date are automatically crossed out with a red strikethrough/diagonal slash.
- **Manual Cut-Off & Date Simulation:** Toggle any day as cut/uncut with **Cut Off Selected Day**, or use the **Simulate "Today"** date picker to preview future progress.
- **Academic Calendar Indicators:** Color-coded dots mark weekly Friday contests, university events (Inter-Clan Tech GC, Sports Fest, Global Study Trek, RPL), Mid-Term Exams, and holidays (Republic Day, Holi Break).

### 2. Full 24-Hour Timeline (`00:00` – `24:00`)
Click any day in the calendar to generate its full 24-hour schedule (`64px/hour` vertical grid) tailored to the day type:
- **Monday – Thursday (Class Days):**
  - `05:45 – 07:30`: Wake up + Gym
  - `07:30 – 08:15`: Shower & Breakfast
  - `08:15 – 08:45`: Daily Whiteboard + 30-min Sprint
  - `09:00 – 17:00`: Regular Classes *(Lunch `12:45 – 13:15`)*
  - `17:15 – 17:45`: Snacks & Reset
  - `18:00 – 22:00` (**Before 11 PM = Sem 4**): Sem 4 Core (`18:00–20:30`), 20-min Dinner (`20:30–20:50`), Sem 4 Labs & Assignments (`20:50–22:00`)
  - `22:00 – 23:00`: GF Time
  - `23:00 – 23:15`: Room Reset
  - `23:15 – 01:30` (**After 11 PM until Sleep = Previous Sems**): Sem 1–3 Recovery (DSA/ADA, Backend/AP, DBMS/DE, Out-of-Box Engineering)
- **Friday (Contest Day):**
  - `09:00 – 13:00`: Weekly Contest (`10–30%` grade weightage)
  - `13:30 – 22:00`: Contest Upsolving, Sem 4 Heavy Block, Capstones & Quiz Prep
  - `23:15 – 01:30`: Previous Sems (DSA / Backend / Out-of-Box)
- **Saturday, Sunday & Holidays (Jan 26, Mar 22–26):**
  - `01:30 – 08:30`: 7 Hours Recovery Sleep
  - `09:15 – 12:45`: DSA / ADA Mega-Block
  - `13:15 – 15:45`: Projects / Backend / Core
  - `15:45 – 17:00`: Badminton (`1h 15m`)
  - `17:45 – 20:30`: Sem 4 Core
  - `20:50 – 22:00`: Spaced Revision / Mock Interview / GitHub Push

### 3. Block Inspector & Checklists
Clicking any block on the 24-hour timeline opens the right-hand **Inspector** showing:
- Exact time range and category (`DSA / ADA`, `Sem 4 Core`, `Backend / DBMS / Out-of-Box`, `Fitness`, `Personal`, `University`).
- Actionable checklist items (specific LeetCode problems, SQL topics, Sem 4 syllabus units, DevOps tasks).
- Per-block **Notes** textarea for edge cases, formulas, or bugs.

### 4. Inbuilt AI Scheduler
Switch to the **AI Scheduler** tab in the right pane to dynamically modify any day's 24-hour timetable using quick-action chips or plain-English commands:
- `"No classes today, convert to full grind"` — Converts `09:00–17:00` into DSA, Backend Sprint, and Badminton.
- `"Exam cram mode today"` — Shifts evening/night blocks to Sem 4 exam prep while keeping a 30-min DSA streak.
- `"Swap DSA and Sem 4"` — Swaps the time slots of two blocks.
- `"Move DSA to 19:00"` — Shifts a block while preserving its duration.
- `"Add Kubernetes Lab from 16:00 to 17:30"` — Inserts a custom time block.
- `"I skipped gym today, extend sleep till 07:30"` / `"Remove GF Time"` — Removes or resizes blocks.
- `"Reset day"` — Restores the default schedule for the selected date.

### 5. Complete Local Persistence (`localStorage`)
All state is automatically saved in the browser's `localStorage` and survives page reloads:
- `grinder_custom_schedules` (AI-modified schedules per date)
- `grinder_ai_chat` (AI Scheduler conversation history)
- `grinder_checked_tasks` (Checklist completion per block/date)
- `grinder_notes` (Block notes per block/date)
- `grinder_whiteboards` (Daily whiteboard targets per date)
- `grinder_manual_cuts` & `grinder_sim_today` (Cut-off days & simulated date)
- `grinder_selected_date` & `grinder_active_tab` (Last viewed day and right-pane tab)

---

## 102-Day Curriculum Roadmap

| Phase | Dates | Focus |
| :--- | :--- | :--- |
| **Phase 1: Foundation Reset** | Jan 4 – Jan 24 | Big-O, Arrays/Hashing, Two Pointers, Sliding Window, Sorting, Binary Search (+ BS on Answer), Linked Lists, Stacks/Monotonic Stacks, Complete SQL/DBMS, JS ES6+ & React Core |
| **Phase 2: Trees, Graphs & Project 1** | Jan 25 – Feb 21 | Binary Trees, BST, Heaps, Backtracking, Graphs (BFS/DFS, Topo Sort, DSU, Dijkstra, MST), 1D/2D DP, TypeScript + Express + Prisma + PostgreSQL + JWT/RBAC + Redis + Docker + CI/CD |
| **Phase 3: Mid-Term Sprint** | Feb 22 – Mar 14 | Bit Manipulation, Sports Fest, Sem 4 Mid-Term Prep & Exams (Mar 8–12) |
| **Phase 4: Trek & Holi Break Blitz** | Mar 15 – Mar 28 | Global Study Trek (DDIA & System Design), 5-Day Holi Break Bootcamp (DP Mastery, Kubernetes, OS/Networks, Project 2, 100+ Internship Applications) |
| **Phase 5: Mastery & Capstones** | Mar 29 – Apr 15 | Hard DSA, Timed Mock OAs & Interviews, SQL/Backend Internals, Sem 4 Capstones |

---

## Project Structure

```text
personal-tracker/
├── index.html   # 3-pane layout (Calendar sidebar, 24h timeline, Inspector / AI Scheduler)
├── styles.css   # Minimalist light-theme styling, category accents, responsive layout
├── data.js      # 102-day curriculum, RU academic calendar events, 24h block generator
├── app.js       # Calendar rendering, 24h timeline, localStorage persistence, AI Scheduler
└── README.md    # Documentation
```

---

## Running Locally

No build step or dependencies required — pure HTML, CSS, and vanilla JavaScript:

```bash
git clone https://github.com/prashant2007-wq/personal-tracker.git
cd personal-tracker
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.
