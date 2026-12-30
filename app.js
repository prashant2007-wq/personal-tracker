(() => {
  const START_DATE = "2027-01-04";
  const END_DATE = "2027-04-15";
  const PX_PER_HOUR = 48;

  const MONTHS = [
    { year: 2027, month: 0, name: "January 2027" },
    { year: 2027, month: 1, name: "February 2027" },
    { year: 2027, month: 2, name: "March 2027" },
    { year: 2027, month: 3, name: "April 2027" }
  ];

  // State
  const state = {
    selectedDate: START_DATE,
    currentMonthIdx: 0, // 0=Jan..3=Apr
    selectedBlockId: null,
    simToday: localStorage.getItem("grinder_sim_today") || "",
    manualCuts: JSON.parse(localStorage.getItem("grinder_manual_cuts") || "{}"),
    checkedTasks: JSON.parse(localStorage.getItem("grinder_checked_tasks") || "{}"),
    notes: JSON.parse(localStorage.getItem("grinder_notes") || "{}"),
    whiteboards: JSON.parse(localStorage.getItem("grinder_whiteboards") || "{}")
  };

  // DOM Elements
  const calGrid = document.getElementById("calendar-grid");
  const calMonthLabel = document.getElementById("calendar-month-label");
  const monthPills = document.querySelectorAll(".pill");
  const timeline24h = document.getElementById("timeline-24h");
  const selectedDateTitle = document.getElementById("selected-date-title");
  const dayTypeBadge = document.getElementById("day-type-badge");
  const dayPhaseTag = document.getElementById("day-phase-tag");
  const dayEventTag = document.getElementById("day-event-tag");
  const wbInput = document.getElementById("whiteboard-input");
  const simTodayInput = document.getElementById("sim-today-input");
  const toggleCutBtn = document.getElementById("toggle-cut-day");

  const statDayNum = document.getElementById("stat-day-num");
  const statCompleted = document.getElementById("stat-completed");
  const statTasks = document.getElementById("stat-tasks");

  const inspEmpty = document.getElementById("inspector-empty");
  const inspContent = document.getElementById("inspector-content");
  const inspTime = document.getElementById("insp-time");
  const inspCategory = document.getElementById("insp-category");
  const inspTitle = document.getElementById("insp-title");
  const inspSummary = document.getElementById("insp-summary");
  const inspTaskList = document.getElementById("insp-task-list");
  const blockNotesInput = document.getElementById("block-notes-input");

  function fmtDate(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  function getEffectiveToday() {
    if (state.simToday) return state.simToday;
    const now = new Date();
    return fmtDate(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function isDayCut(dateStr) {
    if (state.manualCuts[dateStr] === true) return true;
    if (state.manualCuts[dateStr] === false) return false;
    const today = getEffectiveToday();
    return dateStr < today;
  }

  function dayNumber(dateStr) {
    const start = new Date(START_DATE + "T00:00:00");
    const cur = new Date(dateStr + "T00:00:00");
    return Math.round((cur - start) / 86400000) + 1;
  }

  function fmtHour(dec) {
    const totalMins = Math.round(dec * 60);
    const hh = Math.floor(totalMins / 60) % 24;
    const mm = totalMins % 60;
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  }

  function shiftDate(dateStr, delta) {
    const d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + delta);
    const next = fmtDate(d.getFullYear(), d.getMonth(), d.getDate());
    if (next < START_DATE || next > END_DATE) return dateStr;
    return next;
  }

  function renderCalendar() {
    const { year, month, name } = MONTHS[state.currentMonthIdx];
    calMonthLabel.textContent = name;

    monthPills.forEach((p, idx) => {
      p.classList.toggle("active", idx === state.currentMonthIdx);
    });

    calGrid.innerHTML = "";
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = getEffectiveToday();

    for (let i = 0; i < firstDow; i++) {
      const empty = document.createElement("div");
      calGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = fmtDate(year, month, day);
      const inRange = dateStr >= START_DATE && dateStr <= END_DATE;
      const btn = document.createElement("button");
      btn.className = "cal-day";
      btn.textContent = day;

      if (!inRange) {
        btn.classList.add("out-of-range");
        btn.disabled = true;
      } else {
        if (dateStr === state.selectedDate) btn.classList.add("selected");
        if (dateStr === today) btn.classList.add("is-today");
        if (isDayCut(dateStr)) btn.classList.add("is-cut");

        const ev = window.CALENDAR_EVENTS[dateStr];
        const dow = new Date(dateStr + "T00:00:00").getDay();
        if (ev || dow === 5) {
          const dot = document.createElement("span");
          dot.className = "cal-dot " + (ev ? (ev.kind === "holiday" ? "holiday" : "event") : "contest");
          btn.appendChild(dot);
        }

        btn.addEventListener("click", () => selectDate(dateStr));
      }

      calGrid.appendChild(btn);
    }
  }

  function renderStats() {
    statDayNum.textContent = `${dayNumber(state.selectedDate)} / 102`;

    // Count cut-off days across Jan 4 - Apr 15
    let cutCount = 0;
    let cursor = START_DATE;
    for (let i = 0; i < 102; i++) {
      if (isDayCut(cursor)) cutCount++;
      cursor = shiftDate(cursor, 1);
    }
    statCompleted.textContent = cutCount;

    // Task completion % for selected day
    const sched = window.getDaySchedule(state.selectedDate);
    let total = 0;
    let done = 0;
    sched.blocks.forEach((b) => {
      b.tasks.forEach((_, idx) => {
        total++;
        const key = `${state.selectedDate}__${b.id}__${idx}`;
        if (state.checkedTasks[key]) done++;
      });
    });
    statTasks.textContent = total ? `${Math.round((done / total) * 100)}%` : "0%";
  }

  function renderTimeline() {
    const sched = window.getDaySchedule(state.selectedDate);
    const dObj = new Date(state.selectedDate + "T00:00:00");

    selectedDateTitle.textContent = dObj.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    dayTypeBadge.textContent = sched.dayType;
    dayPhaseTag.textContent = sched.phase;

    if (sched.event) {
      dayEventTag.textContent = sched.event.label;
      dayEventTag.classList.remove("hidden");
    } else {
      dayEventTag.classList.add("hidden");
    }

    toggleCutBtn.textContent = isDayCut(state.selectedDate)
      ? "Uncut Selected Day"
      : "Cut Off Selected Day";

    wbInput.value = state.whiteboards[state.selectedDate] || "";

    timeline24h.innerHTML = "";

    // 24 hour grid rows (00:00 to 23:00)
    for (let h = 0; h < 24; h++) {
      const row = document.createElement("div");
      row.className = "hour-row";
      row.style.top = `${h * PX_PER_HOUR}px`;

      const lbl = document.createElement("span");
      lbl.className = "hour-label";
      lbl.textContent = `${String(h).padStart(2, "0")}:00`;

      const line = document.createElement("div");
      line.className = "hour-line";

      row.appendChild(lbl);
      row.appendChild(line);
      timeline24h.appendChild(row);
    }

    // Time blocks
    sched.blocks.forEach((b) => {
      const el = document.createElement("div");
      el.className = `time-block cat-${b.cat}`;
      if (state.selectedBlockId === b.id) el.classList.add("active-block");

      const topPx = b.start * PX_PER_HOUR + 1;
      const heightPx = Math.max((b.end - b.start) * PX_PER_HOUR - 2, 18);
      el.style.top = `${topPx}px`;
      el.style.height = `${heightPx}px`;

      const timeRange = `${fmtHour(b.start)} – ${fmtHour(b.end === 24 ? 0 : b.end)}`;

      el.innerHTML = `
        <div class="block-top">
          <span class="block-title">${b.title}</span>
          <span class="block-time">${timeRange}</span>
        </div>
        ${heightPx >= 34 ? `<div class="block-sub">${b.sub}</div>` : ""}
      `;

      el.addEventListener("click", () => {
        state.selectedBlockId = b.id;
        renderTimeline();
        renderInspector(b);
      });

      timeline24h.appendChild(el);
    });
  }

  function renderInspector(block) {
    if (!block) {
      inspEmpty.classList.remove("hidden");
      inspContent.classList.add("hidden");
      return;
    }

    inspEmpty.classList.add("hidden");
    inspContent.classList.remove("hidden");

    const catNames = {
      dsa: "DSA / ADA",
      sem4: "Sem 4 Core",
      backend: "Backend / DBMS / Out-of-Box",
      fitness: "Fitness & Health",
      life: "Personal & Meals",
      sleep: "Recovery",
      class: "University"
    };

    inspTime.textContent = `${fmtHour(block.start)} – ${fmtHour(block.end === 24 ? 0 : block.end)}`;
    inspCategory.textContent = catNames[block.cat] || block.cat;
    inspTitle.textContent = block.title;
    inspSummary.textContent = block.sub;

    inspTaskList.innerHTML = "";
    block.tasks.forEach((taskText, idx) => {
      const key = `${state.selectedDate}__${block.id}__${idx}`;
      const isDone = !!state.checkedTasks[key];

      const li = document.createElement("li");
      li.className = `task-item ${isDone ? "done" : ""}`;

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = isDone;

      const span = document.createElement("span");
      span.textContent = taskText;

      li.addEventListener("click", (e) => {
        if (e.target !== cb) cb.checked = !cb.checked;
        state.checkedTasks[key] = cb.checked;
        localStorage.setItem("grinder_checked_tasks", JSON.stringify(state.checkedTasks));
        li.classList.toggle("done", cb.checked);
        renderStats();
      });

      li.appendChild(cb);
      li.appendChild(span);
      inspTaskList.appendChild(li);
    });

    const noteKey = `${state.selectedDate}__${block.id}`;
    blockNotesInput.value = state.notes[noteKey] || "";
    blockNotesInput.oninput = () => {
      state.notes[noteKey] = blockNotesInput.value;
      localStorage.setItem("grinder_notes", JSON.stringify(state.notes));
    };
  }

  function selectDate(dateStr) {
    state.selectedDate = dateStr;
    const mIdx = new Date(dateStr + "T00:00:00").getMonth();
    if (mIdx >= 0 && mIdx <= 3) state.currentMonthIdx = mIdx;

    const sched = window.getDaySchedule(dateStr);
    // Auto-select first deep work block for convenience
    const defaultBlock = sched.blocks.find((b) => b.cat === "dsa") || sched.blocks[0];
    state.selectedBlockId = defaultBlock ? defaultBlock.id : null;

    renderCalendar();
    renderTimeline();
    renderInspector(defaultBlock);
    renderStats();
  }

  // Event Listeners
  document.getElementById("prev-month").addEventListener("click", () => {
    if (state.currentMonthIdx > 0) {
      state.currentMonthIdx--;
      renderCalendar();
    }
  });

  document.getElementById("next-month").addEventListener("click", () => {
    if (state.currentMonthIdx < MONTHS.length - 1) {
      state.currentMonthIdx++;
      renderCalendar();
    }
  });

  monthPills.forEach((p) => {
    p.addEventListener("click", () => {
      state.currentMonthIdx = Number(p.dataset.month);
      renderCalendar();
    });
  });

  document.getElementById("prev-day-btn").addEventListener("click", () => {
    selectDate(shiftDate(state.selectedDate, -1));
  });

  document.getElementById("next-day-btn").addEventListener("click", () => {
    selectDate(shiftDate(state.selectedDate, 1));
  });

  toggleCutBtn.addEventListener("click", () => {
    const currentlyCut = isDayCut(state.selectedDate);
    state.manualCuts[state.selectedDate] = !currentlyCut;
    localStorage.setItem("grinder_manual_cuts", JSON.stringify(state.manualCuts));
    renderCalendar();
    renderTimeline();
    renderStats();
  });

  simTodayInput.value = state.simToday;
  simTodayInput.addEventListener("change", () => {
    state.simToday = simTodayInput.value;
    localStorage.setItem("grinder_sim_today", state.simToday);
    renderCalendar();
    renderTimeline();
    renderStats();
  });

  document.getElementById("reset-sim-today").addEventListener("click", () => {
    state.simToday = "";
    simTodayInput.value = "";
    localStorage.removeItem("grinder_sim_today");
    renderCalendar();
    renderTimeline();
    renderStats();
  });

  wbInput.addEventListener("input", () => {
    state.whiteboards[state.selectedDate] = wbInput.value;
    localStorage.setItem("grinder_whiteboards", JSON.stringify(state.whiteboards));
  });

  // Init
  const today = getEffectiveToday();
  const initialDate = today >= START_DATE && today <= END_DATE ? today : START_DATE;
  selectDate(initialDate);
})();
