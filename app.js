(() => {
  const START_DATE = "2027-01-04";
  const END_DATE = "2027-04-15";
  const PX_PER_HOUR = 64;

  const MONTHS = [
    { year: 2027, month: 0, name: "January 2027" },
    { year: 2027, month: 1, name: "February 2027" },
    { year: 2027, month: 2, name: "March 2027" },
    { year: 2027, month: 3, name: "April 2027" }
  ];

  // State
  const state = {
    selectedDate: localStorage.getItem("grinder_selected_date") || START_DATE,
    currentMonthIdx: 0,
    selectedBlockId: null,
    activeTab: localStorage.getItem("grinder_active_tab") || "inspector",
    simToday: localStorage.getItem("grinder_sim_today") || "",
    manualCuts: JSON.parse(localStorage.getItem("grinder_manual_cuts") || "{}"),
    checkedTasks: JSON.parse(localStorage.getItem("grinder_checked_tasks") || "{}"),
    notes: JSON.parse(localStorage.getItem("grinder_notes") || "{}"),
    whiteboards: JSON.parse(localStorage.getItem("grinder_whiteboards") || "{}"),
    customSchedules: JSON.parse(localStorage.getItem("grinder_custom_schedules") || "{}"),
    aiChat: JSON.parse(localStorage.getItem("grinder_ai_chat") || "[]")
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

  const tabInspector = document.getElementById("tab-inspector");
  const tabAi = document.getElementById("tab-ai");
  const panelInspector = document.getElementById("panel-inspector");
  const panelAi = document.getElementById("panel-ai");

  const inspEmpty = document.getElementById("inspector-empty");
  const inspContent = document.getElementById("inspector-content");
  const inspTime = document.getElementById("insp-time");
  const inspCategory = document.getElementById("insp-category");
  const inspTitle = document.getElementById("insp-title");
  const inspSummary = document.getElementById("insp-summary");
  const inspTaskList = document.getElementById("insp-task-list");
  const blockNotesInput = document.getElementById("block-notes-input");

  const aiChatLog = document.getElementById("ai-chat-log");
  const aiForm = document.getElementById("ai-form");
  const aiPromptInput = document.getElementById("ai-prompt-input");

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
    return dateStr < getEffectiveToday();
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

  function getEffectiveSchedule(dateStr) {
    if (state.customSchedules[dateStr]) {
      return JSON.parse(JSON.stringify(state.customSchedules[dateStr]));
    }
    return window.getDaySchedule(dateStr);
  }

  function saveCustomSchedule(dateStr, sched) {
    sched.blocks.sort((a, b) => a.start - b.start);
    state.customSchedules[dateStr] = sched;
    localStorage.setItem("grinder_custom_schedules", JSON.stringify(state.customSchedules));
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
      calGrid.appendChild(document.createElement("div"));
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

    let cutCount = 0;
    let cursor = START_DATE;
    for (let i = 0; i < 102; i++) {
      if (isDayCut(cursor)) cutCount++;
      cursor = shiftDate(cursor, 1);
    }
    statCompleted.textContent = cutCount;

    const sched = getEffectiveSchedule(state.selectedDate);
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
    const sched = getEffectiveSchedule(state.selectedDate);
    const dObj = new Date(state.selectedDate + "T00:00:00");

    selectedDateTitle.textContent = dObj.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    dayTypeBadge.textContent = state.customSchedules[state.selectedDate]
      ? `${sched.dayType} · AI EDITED`
      : sched.dayType;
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

    // 24:00 end marker
    const endRow = document.createElement("div");
    endRow.className = "hour-row";
    endRow.style.top = `${24 * PX_PER_HOUR}px`;
    endRow.style.height = "28px";
    endRow.style.borderBottom = "none";
    endRow.innerHTML = `<span class="hour-label">24:00</span><div class="hour-line"></div>`;
    timeline24h.appendChild(endRow);

    sched.blocks.forEach((b) => {
      const el = document.createElement("div");
      const topPx = b.start * PX_PER_HOUR + 1;
      const heightPx = Math.max((b.end - b.start) * PX_PER_HOUR - 2, 16);
      const isCompact = heightPx < 34;

      el.className = `time-block cat-${b.cat} ${isCompact ? "compact" : ""}`;
      if (state.selectedBlockId === b.id) el.classList.add("active-block");

      el.style.top = `${topPx}px`;
      el.style.height = `${heightPx}px`;

      const timeRange = `${fmtHour(b.start)} – ${fmtHour(b.end === 24 ? 0 : b.end)}`;

      el.innerHTML = `
        <div class="block-top">
          <span class="block-title">${b.title}</span>
          <span class="block-time">${timeRange}</span>
        </div>
        ${!isCompact ? `<div class="block-sub">${b.sub}</div>` : ""}
      `;

      el.addEventListener("click", () => {
        state.selectedBlockId = b.id;
        switchRightTab("inspector");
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

  function switchRightTab(tab) {
    state.activeTab = tab;
    localStorage.setItem("grinder_active_tab", tab);
    if (tab === "ai") {
      tabAi.classList.add("active");
      tabInspector.classList.remove("active");
      panelAi.classList.remove("hidden");
      panelInspector.classList.add("hidden");
    } else {
      tabInspector.classList.add("active");
      tabAi.classList.remove("active");
      panelInspector.classList.remove("hidden");
      panelAi.classList.add("hidden");
    }
  }

  // --- INBUILT AI SCHEDULE ENGINE ---
  function parseTimeStr(str) {
    const m = str.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) : 0;
    const mer = m[3] ? m[3].toLowerCase() : null;
    if (mer === "pm" && h < 12) h += 12;
    if (mer === "am" && h === 12) h = 0;
    return Math.min(24, Math.max(0, h + min / 60));
  }

  function detectCategory(text) {
    const t = text.toLowerCase();
    if (/dsa|leetcode|algo|graph|tree|dp|contest/.test(t)) return "dsa";
    if (/sem|math|ai|ml|system|uml|tableau|vis|exam/.test(t)) return "sem4";
    if (/backend|sql|dbms|prisma|docker|k8s|kubernetes|redis|node|project|mock|react/.test(t)) return "backend";
    if (/gym|badminton|run|workout|sleep|nap/.test(t)) return "fitness";
    if (/gf|dinner|lunch|break|chill/.test(t)) return "life";
    return "backend";
  }

  function findBlock(blocks, query) {
    const q = query.toLowerCase().trim();
    return blocks.find(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.cat.toLowerCase() === q ||
        (q === "sem4" && b.cat === "sem4") ||
        (q === "sem 4" && b.cat === "sem4") ||
        (q === "backend" && b.cat === "backend") ||
        (q === "gf" && b.id === "gf")
    );
  }

  function appendAiMsg(text, who, skipSave = false) {
    const div = document.createElement("div");
    div.className = `ai-msg ${who}`;
    div.textContent = text;
    aiChatLog.appendChild(div);
    aiChatLog.scrollTop = aiChatLog.scrollHeight;
    if (!skipSave) {
      state.aiChat.push({ text, who });
      if (state.aiChat.length > 50) state.aiChat.shift();
      localStorage.setItem("grinder_ai_chat", JSON.stringify(state.aiChat));
    }
  }

  function renderAiHistory() {
    state.aiChat.forEach((m) => appendAiMsg(m.text, m.who, true));
  }

  function runAIScheduler(prompt) {
    const p = prompt.trim();
    const low = p.toLowerCase();
    const dateStr = state.selectedDate;
    let sched = getEffectiveSchedule(dateStr);

    if (low === "reset" || low.includes("reset day") || low.includes("reset today")) {
      delete state.customSchedules[dateStr];
      localStorage.setItem("grinder_custom_schedules", JSON.stringify(state.customSchedules));
      renderTimeline();
      renderStats();
      return "Reset today's timetable back to your default Grinder OS schedule.";
    }

    // 1. No classes today -> convert 09:00-17:00 to deep work + badminton
    if (low.includes("no class") || low.includes("class cancel") || low.includes("classes cancel")) {
      const cur = window.DAILY_CURRICULUM[dateStr] || { dsa: ["DSA Practice"], sem4: ["Sem 4"], night: ["Backend"] };
      sched.dayType = "FREE DAY (NO CLASSES)";
      sched.blocks = sched.blocks.filter((b) => b.id !== "class-am" && b.id !== "class-pm");
      sched.blocks.push(
        { id: "ai-dsa-am", start: 9.0, end: 12.75, title: "AI Added: DSA Deep Dive", sub: cur.dsa[0], cat: "dsa", tasks: cur.dsa },
        { id: "ai-be-pm", start: 13.25, end: 15.75, title: "AI Added: Backend / Project Sprint", sub: cur.night[0], cat: "backend", tasks: cur.night },
        { id: "ai-badminton", start: 15.75, end: 17.0, title: "Badminton (1h 15m)", sub: "15:45 – 17:00", cat: "fitness", tasks: ["1h 15m badminton"] }
      );
      saveCustomSchedule(dateStr, sched);
      renderTimeline();
      renderStats();
      return "Converted 09:00–17:00 class hours into a DSA Deep Dive (09:00–12:45), Backend Sprint (13:15–15:45), and Badminton (15:45–17:00).";
    }

    // 2. Exam cram mode
    if (low.includes("exam cram") || low.includes("exam mode")) {
      sched.dayType = "EXAM CRAM MODE";
      sched.blocks.forEach((b) => {
        if (b.id === "dsa-eve" || b.id === "dsa-mega") {
          b.title = "Quick DSA Streak (30m) + Exam Prep";
          b.cat = "sem4";
          b.sub = "1-2 quick problems, then 100% Sem 4 Exam revision";
          b.tasks = ["Solve 1-2 quick DSA problems", "Switch to Sem 4 Exam Past Papers"];
        }
        if (b.id === "night" || b.id === "night-cont") {
          b.title = "Sem 4 Exam Revision";
          b.cat = "sem4";
          b.sub = "Formula sheets & past-year questions";
          b.tasks = ["Revise weak Sem 4 derivations", "Finish formula cheat-sheet"];
        }
      });
      saveCustomSchedule(dateStr, sched);
      renderTimeline();
      renderStats();
      return "Switched evening & night blocks to Exam Cram Mode while keeping a 30-min DSA streak.";
    }

    // 3. Sleep till 07:30 / skipped gym
    if (low.includes("skipped gym") || low.includes("skip gym") || low.includes("sleep till")) {
      const targetTime = parseTimeStr((low.match(/sleep till\s+([\d:apm\s]+)/i) || [])[1] || "07:30") || 7.5;
      sched.blocks = sched.blocks.filter((b) => b.id !== "gym");
      const sleep = sched.blocks.find((b) => b.id === "sleep-am");
      if (sleep) {
        sleep.end = targetTime;
        sleep.title = `Sleep (Extended till ${fmtHour(targetTime)})`;
        sleep.sub = `01:30 – ${fmtHour(targetTime)} recovery`;
      }
      saveCustomSchedule(dateStr, sched);
      renderTimeline();
      renderStats();
      return `Removed Gym and extended Sleep until ${fmtHour(targetTime)}.`;
    }

    // 4. Swap X and Y
    const swapMatch = low.match(/swap\s+(.+?)\s+(?:and|with|↔)\s+(.+)/i);
    if (swapMatch) {
      const b1 = findBlock(sched.blocks, swapMatch[1]);
      const b2 = findBlock(sched.blocks, swapMatch[2]);
      if (b1 && b2) {
        const [s1, e1] = [b1.start, b1.end];
        b1.start = b2.start;
        b1.end = b2.end;
        b2.start = s1;
        b2.end = e1;
        saveCustomSchedule(dateStr, sched);
        renderTimeline();
        return `Swapped "${b1.title}" and "${b2.title}".`;
      }
      return "Could not find both blocks to swap. Try names like 'DSA', 'Sem 4', 'Backend', or 'GF'.";
    }

    // 5. Move / Shift X to HH:MM
    const moveMatch = low.match(/(?:move|shift)\s+(.+?)\s+to\s+([\d:apm\s]+)/i);
    if (moveMatch) {
      const b = findBlock(sched.blocks, moveMatch[1]);
      const newStart = parseTimeStr(moveMatch[2]);
      if (b && newStart !== null) {
        const dur = b.end - b.start;
        b.start = newStart;
        b.end = Math.min(24, newStart + dur);
        saveCustomSchedule(dateStr, sched);
        renderTimeline();
        return `Moved "${b.title}" to ${fmtHour(b.start)} – ${fmtHour(b.end === 24 ? 0 : b.end)}.`;
      }
      return "Couldn't match that block or time. Try: 'Move DSA to 19:00'.";
    }

    // 6. Add <title> from HH:MM to HH:MM
    const addRangeMatch = p.match(/add\s+(.+?)\s+(?:from\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:to|-)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
    if (addRangeMatch) {
      const title = addRangeMatch[1].trim();
      const s = parseTimeStr(addRangeMatch[2]);
      const e = parseTimeStr(addRangeMatch[3]);
      if (s !== null && e !== null && e > s) {
        sched.blocks.push({
          id: "ai-" + Date.now(),
          start: s,
          end: e,
          title,
          sub: "Added by Inbuilt AI",
          cat: detectCategory(title),
          tasks: [title]
        });
        saveCustomSchedule(dateStr, sched);
        renderTimeline();
        renderStats();
        return `Added "${title}" from ${fmtHour(s)} to ${fmtHour(e)}.`;
      }
    }

    // 7. Remove / Skip / Delete X
    const remMatch = low.match(/(?:remove|delete|skip|cancel)\s+(.+)/i);
    if (remMatch) {
      const target = findBlock(sched.blocks, remMatch[1]);
      if (target) {
        sched.blocks = sched.blocks.filter((b) => b.id !== target.id);
        saveCustomSchedule(dateStr, sched);
        renderTimeline();
        renderStats();
        return `Removed "${target.title}" from today's schedule.`;
      }
    }

    return `Try commands like: "No classes today", "Exam cram mode", "Move DSA to 19:00", "Swap DSA and Sem 4", "Add Kubernetes Lab from 16:00 to 17:30", or "Reset day".`;
  }

  function selectDate(dateStr) {
    state.selectedDate = dateStr;
    localStorage.setItem("grinder_selected_date", dateStr);
    const mIdx = new Date(dateStr + "T00:00:00").getMonth();
    if (mIdx >= 0 && mIdx <= 3) state.currentMonthIdx = mIdx;

    const sched = getEffectiveSchedule(dateStr);
    const defaultBlock = sched.blocks.find((b) => b.cat === "sem4" || b.cat === "dsa") || sched.blocks[0];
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

  tabInspector.addEventListener("click", () => switchRightTab("inspector"));
  tabAi.addEventListener("click", () => switchRightTab("ai"));

  aiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = aiPromptInput.value.trim();
    if (!q) return;
    appendAiMsg(q, "user");
    aiPromptInput.value = "";
    const reply = runAIScheduler(q);
    appendAiMsg(reply, "bot");
  });

  document.querySelectorAll(".ai-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.dataset.prompt;
      appendAiMsg(q, "user");
      const reply = runAIScheduler(q);
      appendAiMsg(reply, "bot");
    });
  });

  document.getElementById("ai-reset-day").addEventListener("click", () => {
    const reply = runAIScheduler("reset day");
    appendAiMsg(reply, "bot");
  });

  // Init
  renderAiHistory();
  switchRightTab(state.activeTab);
  const initialDate =
    state.selectedDate >= START_DATE && state.selectedDate <= END_DATE
      ? state.selectedDate
      : START_DATE;
  selectDate(initialDate);
})();
