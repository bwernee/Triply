(function () {
  "use strict";

  const STORAGE_TRIPS = "triply_trips";
  let currency = localStorage.getItem("triply_currency") || "USD";
  let activeView = "home";
  let activeDayIndex = 0;
  let dragPayload = null;

  const plannerState = {
    days: [
      { activities: [] },
      { activities: [] },
      { activities: [] },
    ],
  };

  const DEFAULT_TRIP_COVER =
    "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80";

  let plannerMeta = {
    coverImage: DEFAULT_TRIP_COVER,
    tripLabel: "My trip",
  };

  function uid() {
    return "a_" + Math.random().toString(36).slice(2, 11);
  }

  function formatMoney(usd) {
    if (currency === "PHP") {
      const p = Math.round(usd * TRIPLY_CONFIG.PHP_PER_USD);
      return "₱" + p.toLocaleString();
    }
    return (
      "$" +
      usd.toLocaleString(undefined, { maximumFractionDigits: 0 })
    );
  }

  function syncCurrencyUI() {
    document.querySelectorAll(".curr-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.currency === currency);
    });
    const prefPhp = document.getElementById("pref-php");
    if (prefPhp) prefPhp.checked = currency === "PHP";
    document.querySelectorAll("[data-budget-display]").forEach((el) => {
      el.textContent = "~ " + formatMoney(1240);
    });
    updateBudgetPanel();
    renderTrips();
  }

  function navigate(view, opts) {
    if (!view) return;
    activeView = view;
    document.querySelectorAll(".view").forEach((v) => {
      const isActive = v.dataset.view === view;
      v.classList.toggle("active", isActive);
      v.hidden = !isActive;
    });
    document.querySelectorAll(".main-nav .nav-link, .mobile-drawer .nav-link").forEach((link) => {
      const match = link.dataset.nav === view;
      link.classList.toggle("active", match);
    });
    closeMobileDrawer();
    if (view === "planner" && opts && opts.focus) {
      window.requestAnimationFrame(() => document.getElementById("add-activity-btn")?.focus());
    }
    if (view === "explore") renderExplore();
    if (view === "trips") renderTrips();
    if (view === "profile") updateProfileStats();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openMobileDrawer() {
    const d = document.getElementById("mobile-drawer");
    const btn = document.querySelector(".mobile-menu-btn");
    d.hidden = false;
    btn?.setAttribute("aria-expanded", "true");
  }

  function closeMobileDrawer() {
    const d = document.getElementById("mobile-drawer");
    const btn = document.querySelector(".mobile-menu-btn");
    d.hidden = true;
    btn?.setAttribute("aria-expanded", "false");
  }

  function cardHTML(dest, extraClass) {
    const stars = "★".repeat(Math.floor(dest.rating)) + (dest.rating % 1 >= 0.5 ? "½" : "");
    const budgetLabel =
      dest.budget === "low" ? "Economy" : dest.budget === "mid" ? "Comfort" : "Luxury";
    return `
      <article class="dest-card stagger-item ${extraClass || ""}" data-dest-id="${dest.id}" tabindex="0">
        <div class="dest-card-image" style="background-image:url('${dest.image}')"></div>
        <div class="dest-card-body">
          <span class="dest-badge">${dest.continent}</span>
          <h3>${dest.name}</h3>
          <div class="dest-meta">
            <span>${dest.country}</span>
            <span class="dest-stars" title="${dest.rating}">${stars}</span>
            <span>${dest.rating}</span>
          </div>
          <p class="muted" style="margin:0.5rem 0 0;font-size:0.85rem">${dest.tagline}</p>
          <p class="muted" style="margin:0.35rem 0 0;font-size:0.8rem">From ${formatMoney(dest.estUSD)} · ${budgetLabel}</p>
        </div>
      </article>
    `;
  }

  function renderFeatured() {
    const el = document.getElementById("featured-destinations");
    if (!el) return;
    el.innerHTML = DESTINATIONS.map((d) => cardHTML(d)).join("");
    el.querySelectorAll(".dest-card").forEach((c) => {
      c.addEventListener("click", () => {
        seedPlannerFromDestination(DESTINATIONS.find((x) => x.id === c.dataset.destId));
        navigate("planner");
      });
      c.addEventListener("keydown", (e) => {
        if (e.key === "Enter") c.click();
      });
    });
    observeStagger(el);
  }

  function renderPopularChips() {
    const el = document.getElementById("popular-chips");
    if (!el) return;
    const picks = ["paris", "tokyo", "seoul", "newyork", "bali", "rome"];
    el.innerHTML = picks
      .map((id) => {
        const d = DESTINATIONS.find((x) => x.id === id);
        return `<button type="button" class="pop-chip stagger-item" data-popular="${id}">Popular in ${d.name}</button>`;
      })
      .join("");
    el.querySelectorAll(".pop-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = DESTINATIONS.find((x) => x.id === btn.dataset.popular);
        seedPlannerFromDestination(d);
        navigate("planner");
      });
    });
    observeStagger(el);
  }

  function renderSampleTokyo() {
    const list = document.getElementById("sample-tokyo-list");
    if (!list) return;
    list.innerHTML = SAMPLE_TOKYO_STEPS.map((s) => `<li>${s}</li>`).join("");
  }

  function filterDestinations() {
    const cont = document.getElementById("filter-continent")?.value || "all";
    const bud = document.getElementById("filter-budget")?.value || "all";
    const pop = document.getElementById("filter-pop")?.value || "all";
    return DESTINATIONS.filter((d) => {
      if (cont !== "all" && d.continent !== cont) return false;
      if (bud !== "all" && d.budget !== bud) return false;
      if (pop !== "all" && d.popularity !== pop) return false;
      return true;
    });
  }

  function renderExplore() {
    const grid = document.getElementById("explore-grid");
    if (!grid) return;
    const list = filterDestinations();
    grid.innerHTML = list.length
      ? list.map((d) => cardHTML(d)).join("")
      : `<p class="muted">No destinations match these filters.</p>`;
    grid.querySelectorAll(".dest-card").forEach((c) => {
      c.addEventListener("click", () => {
        seedPlannerFromDestination(DESTINATIONS.find((x) => x.id === c.dataset.destId));
        navigate("planner");
      });
    });
    observeStagger(grid);
  }

  function setPlannerCoverFromDest(dest) {
    if (dest) {
      plannerMeta.coverImage = dest.image;
      plannerMeta.tripLabel = dest.name;
    }
  }

  function seedPlannerFromDestination(dest) {
    if (!dest) return;
    setPlannerCoverFromDest(dest);
    plannerState.days.forEach((day) => (day.activities = []));
    const picks = dest.attractions.slice(0, 3);
    picks.forEach((title, i) => {
      plannerState.days[i % 3].activities.push({
        id: uid(),
        title,
        type: "attraction",
        category: i === 0 ? "hotel" : i === 1 ? "food" : "transport",
        cost: 20 + i * 15,
      });
    });
    plannerState.days[0].activities.push({
      id: uid(),
      title: `${dest.name} — city transport`,
      type: "transport",
      category: "transport",
      cost: 35,
    });
    renderPlanner();
    updateBudgetPanel();
    renderPlannerMap();
  }

  function applyTemplate(name) {
    const destId = name === "paris" ? "paris" : "tokyo";
    const d = DESTINATIONS.find((x) => x.id === destId);
    if (d) setPlannerCoverFromDest(d);
    plannerState.days.forEach((day) => (day.activities = []));
    const list = name === "paris" ? TEMPLATE_PARIS_ACTIVITIES : TEMPLATE_TOKYO_ACTIVITIES;
    list.forEach((item, i) => {
      plannerState.days[i % 3].activities.push({
        id: uid(),
        title: item.title,
        type: item.type,
        category: item.category,
        cost: item.cost,
      });
    });
    activeDayIndex = 0;
    renderPlanner();
    updateBudgetPanel();
    renderPlannerMap();
  }

  function activityCardHTML(act, dayIndex, indexInDay) {
    const typeLabel =
      act.type === "food" ? "Food" : act.type === "transport" ? "Transport" : "Attraction";
    return `
      <div class="activity-card"
        draggable="true"
        data-activity-id="${act.id}"
        data-day-index="${dayIndex}"
        data-index-in-day="${indexInDay}">
        <span class="activity-type">${typeLabel}</span>
        <div class="activity-title">${escapeHtml(act.title)}</div>
        <div class="activity-cost">${formatMoney(act.cost)} · ${act.category}</div>
      </div>
    `;
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function renderPlanner() {
    const tabs = document.getElementById("day-tabs");
    const panels = document.getElementById("day-panels");
    if (!tabs || !panels) return;

    tabs.innerHTML = [0, 1, 2]
      .map(
        (i) => `
      <button type="button" role="tab" class="day-tab ${i === activeDayIndex ? "active" : ""}"
        data-day-tab="${i}" data-day-drop="${i}" aria-selected="${i === activeDayIndex}">Day ${i + 1}</button>
    `
      )
      .join("");

    const cols = [0, 1, 2]
      .map((dayIndex) => {
        const acts = plannerState.days[dayIndex].activities;
        const mobile = dayIndex === activeDayIndex ? "mobile-active" : "";
        const cards =
          acts.length === 0
            ? `<p class="muted empty-drop" style="font-size:0.8rem;margin:0">Drop activities here</p>`
            : acts.map((a, j) => activityCardHTML(a, dayIndex, j)).join("");
        return `
        <div class="day-column ${mobile}" data-day-index="${dayIndex}" data-day-drop="${dayIndex}">
          <h4>Day ${dayIndex + 1}</h4>
          <div class="activity-list">${cards}</div>
        </div>`;
      })
      .join("");

    panels.innerHTML = `<div class="day-columns">${cols}</div>`;

    tabs.querySelectorAll(".day-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeDayIndex = +btn.dataset.dayTab;
        renderPlanner();
      });
    });

    updateBudgetPanel();
    renderPlannerMap();
  }

  function findActivityById(id) {
    for (let d = 0; d < plannerState.days.length; d++) {
      const idx = plannerState.days[d].activities.findIndex((a) => a.id === id);
      if (idx !== -1) return { dayIndex: d, index: idx, act: plannerState.days[d].activities[idx] };
    }
    return null;
  }

  function moveActivity(activityId, toDay, toIndex) {
    const found = findActivityById(activityId);
    if (!found) return;
    const fromDay = found.dayIndex;
    const fromIdx = found.index;
    const [removed] = plannerState.days[fromDay].activities.splice(fromIdx, 1);
    const list = plannerState.days[toDay].activities;
    let insertAt = Math.min(Math.max(0, toIndex), list.length);
    if (fromDay === toDay && fromIdx < insertAt) {
      insertAt -= 1;
    }
    list.splice(insertAt, 0, removed);
    renderPlanner();
  }

  function clearDragOverUI() {
    document.querySelectorAll(".day-column.drag-over, .day-tab.drag-over").forEach((el) =>
      el.classList.remove("drag-over")
    );
  }

  function setupDragDropDelegation() {
    const panels = document.getElementById("day-panels");
    const tabs = document.getElementById("day-tabs");
    if (!panels || !tabs) return;

    panels.addEventListener("dragstart", (e) => {
      const card = e.target.closest(".activity-card");
      if (!card) return;
      card.classList.add("dragging");
      dragPayload = {
        id: card.dataset.activityId,
        fromDay: +card.dataset.dayIndex,
        fromIndex: +card.dataset.indexInDay,
      };
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", card.dataset.activityId);
    });

    panels.addEventListener("dragend", (e) => {
      const card = e.target.closest(".activity-card");
      if (card) card.classList.remove("dragging");
      dragPayload = null;
      clearDragOverUI();
    });

    panels.addEventListener("dragover", (e) => {
      const col = e.target.closest(".day-column");
      const card = e.target.closest(".activity-card");
      if (col) {
        e.preventDefault();
        col.classList.add("drag-over");
        e.dataTransfer.dropEffect = "move";
      } else if (card) {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
      }
    });

    panels.addEventListener("dragleave", (e) => {
      const col = e.target.closest(".day-column");
      if (col && !col.contains(e.relatedTarget)) col.classList.remove("drag-over");
    });

    panels.addEventListener("drop", (e) => {
      const card = e.target.closest(".activity-card");
      const col = e.target.closest(".day-column");
      const id = dragPayload?.id || e.dataTransfer.getData("text/plain");
      if (!id) return;

      if (card) {
        e.preventDefault();
        e.stopPropagation();
        const toDay = +card.closest(".day-column").dataset.dayIndex;
        const toIndex = +card.dataset.indexInDay;
        moveActivity(id, toDay, toIndex);
        clearDragOverUI();
        return;
      }

      if (col && !card) {
        e.preventDefault();
        const day = +col.dataset.dayIndex;
        const targetLen = plannerState.days[day].activities.length;
        moveActivity(id, day, targetLen);
        clearDragOverUI();
      }
    });

    tabs.addEventListener("dragover", (e) => {
      const tab = e.target.closest(".day-tab");
      if (!tab) return;
      e.preventDefault();
      tab.classList.add("drag-over");
      e.dataTransfer.dropEffect = "move";
    });

    tabs.addEventListener("dragleave", (e) => {
      const tab = e.target.closest(".day-tab");
      if (tab && !tab.contains(e.relatedTarget)) tab.classList.remove("drag-over");
    });

    tabs.addEventListener("drop", (e) => {
      const tab = e.target.closest(".day-tab");
      if (!tab) return;
      e.preventDefault();
      tab.classList.remove("drag-over");
      const id = dragPayload?.id || e.dataTransfer.getData("text/plain");
      if (!id) return;
      const day = +tab.dataset.dayDrop;
      activeDayIndex = day;
      const targetLen = plannerState.days[day].activities.length;
      moveActivity(id, day, targetLen);
    });
  }

  function sumCategories() {
    const totals = { hotel: 0, food: 0, transport: 0, other: 0 };
    let total = 0;
    plannerState.days.forEach((day) => {
      day.activities.forEach((a) => {
        total += a.cost;
        const c = totals[a.category] !== undefined ? a.category : "other";
        totals[c] += a.cost;
      });
    });
    return { totals, total };
  }

  function updateBudgetPanel() {
    const { totals, total } = sumCategories();
    const el = document.getElementById("budget-total");
    if (el) el.textContent = formatMoney(total);

    const br = document.getElementById("budget-breakdown");
    if (br) {
      br.innerHTML = ["hotel", "food", "transport"]
        .map(
          (k) => `
        <div class="budget-row"><span>${k.charAt(0).toUpperCase() + k.slice(1)}</span><span>${formatMoney(totals[k])}</span></div>
      `
        )
        .join("");
    }

    const daily = document.getElementById("budget-daily");
    if (daily) {
      const lines = plannerState.days.map((d, i) => {
        const daySum = d.activities.reduce((s, a) => s + a.cost, 0);
        return `<div class="budget-daily-row"><span>Day ${i + 1}</span><span>${formatMoney(daySum)}</span></div>`;
      });
      daily.innerHTML = `<strong style="color:var(--text)">Daily breakdown</strong>${lines.join("")}`;
    }
  }

  const MAP_POSITIONS = [
    { l: 22, t: 38 },
    { l: 48, t: 28 },
    { l: 62, t: 52 },
    { l: 38, t: 62 },
    { l: 72, t: 40 },
    { l: 55, t: 68 },
  ];

  function setupMapZoomPan(container) {
    const inner = container.querySelector(".map-pan-zoom-inner");
    const panLayer = container.querySelector(".map-pan-zoom");
    if (!inner || !panLayer) return;

    const state = { zoom: 1, panX: 0, panY: 0, drag: false, sx: 0, sy: 0, spx: 0, spy: 0 };

    function apply() {
      inner.style.setProperty("--map-zoom", String(state.zoom));
      inner.style.setProperty("--pan-x", `${state.panX}px`);
      inner.style.setProperty("--pan-y", `${state.panY}px`);
    }

    function zoomBy(delta) {
      state.zoom = Math.min(1.48, Math.max(0.85, state.zoom + delta));
      apply();
    }

    container.querySelector(".map-zoom-in")?.addEventListener("click", (e) => {
      e.stopPropagation();
      zoomBy(0.12);
    });
    container.querySelector(".map-zoom-out")?.addEventListener("click", (e) => {
      e.stopPropagation();
      zoomBy(-0.12);
    });

    panLayer.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        zoomBy(e.deltaY > 0 ? -0.05 : 0.05);
      },
      { passive: false }
    );

    function onMove(e) {
      if (!state.drag) return;
      state.panX = state.spx + (e.clientX - state.sx);
      state.panY = state.spy + (e.clientY - state.sy);
      apply();
    }

    function onUp() {
      state.drag = false;
      inner.classList.remove("map-pan-zoom-inner--dragging");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    }

    panLayer.addEventListener("mousedown", (e) => {
      if (e.target.closest(".map-pin") || e.target.closest(".map-zoom-tools")) return;
      state.drag = true;
      state.sx = e.clientX;
      state.sy = e.clientY;
      state.spx = state.panX;
      state.spy = state.panY;
      inner.classList.add("map-pan-zoom-inner--dragging");
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });

    apply();
  }

  function renderInteractiveMap(container, pinData, footerText, mapOpts) {
    if (!container) return;
    const positions = MAP_POSITIONS;
    const zoomPan = !!(mapOpts && mapOpts.zoomPan);
    const pins = pinData.length
      ? pinData.slice(0, positions.length).map((label, i) => ({
          l: positions[i % positions.length].l,
          t: positions[i % positions.length].t,
          label,
        }))
      : [{ l: 50, t: 48, label: "Add activities to plot your route" }];

    let pinsHtml = "";
    pins.forEach((pin) => {
      pinsHtml += `<div class="map-pin-wrap" style="left:${pin.l}%;top:${pin.t}%">
        <button type="button" class="map-pin" aria-expanded="false" aria-label="Place: ${escapeHtml(pin.label)}"></button>
        <div class="map-popup" role="tooltip">${escapeHtml(pin.label)}</div>
      </div>`;
    });

    if (zoomPan) {
      container.innerHTML = `
        <div class="map-pan-zoom" tabindex="0" aria-label="Drag map to pan. Scroll or use buttons to zoom.">
          <div class="map-pan-zoom-inner" style="--map-zoom:1;--pan-x:0px;--pan-y:0px">
            ${pinsHtml}
          </div>
        </div>
        <div class="map-zoom-tools" role="toolbar" aria-label="Map zoom controls">
          <button type="button" class="map-zoom-in" aria-label="Zoom in">+</button>
          <button type="button" class="map-zoom-out" aria-label="Zoom out">−</button>
        </div>
        <div class="map-card-float">${footerText}</div>
      `;
      setupMapZoomPan(container);
    } else {
      container.innerHTML = `${pinsHtml}<div class="map-card-float">${footerText}</div>`;
    }

    container.querySelectorAll(".map-pin-wrap").forEach((wrap) => {
      const btn = wrap.querySelector(".map-pin");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = wrap.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        container.querySelectorAll(".map-pin-wrap").forEach((w) => {
          if (w !== wrap) {
            w.classList.remove("is-open");
            w.querySelector(".map-pin")?.setAttribute("aria-expanded", "false");
          }
        });
      });
    });
  }

  function plannerActivityLabels() {
    const labels = [];
    plannerState.days.forEach((day) => {
      day.activities.forEach((a) => labels.push(a.title));
    });
    return labels;
  }

  function renderPlannerMap() {
    const labels = plannerActivityLabels();
    const count = labels.length;
    const footer =
      count > 0
        ? `${count} stop${count > 1 ? "s" : ""} · Hover pins · Scroll or ± to zoom · Drag to pan`
        : "Add stops to plot pins · Scroll or buttons to zoom";
    renderInteractiveMap(
      document.getElementById("planner-map"),
      labels,
      footer,
      { zoomPan: true }
    );
    const leg = document.getElementById("map-legend");
    if (leg) {
      leg.innerHTML = `
        <span><span class="map-dot"></span> Saved places</span>
        <span class="muted">Hover or tap pins · Zoom & pan</span>
      `;
    }
  }

  function renderHomeMapPreview() {
    renderInteractiveMap(
      document.getElementById("home-map-preview"),
      ["Shibuya", "teamLab", "Tsukiji market", "Golden Gai"],
      "Tokyo preview · hover a pin"
    );
  }

  function getTrips() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_TRIPS) || "[]");
    } catch {
      return [];
    }
  }

  function saveTrips(trips) {
    localStorage.setItem(STORAGE_TRIPS, JSON.stringify(trips));
  }

  function reorderTrips(fromId, toId) {
    const trips = getTrips();
    const fromIdx = trips.findIndex((t) => t.id === fromId);
    const toIdx = trips.findIndex((t) => t.id === toId);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
    const [moved] = trips.splice(fromIdx, 1);
    trips.splice(toIdx, 0, moved);
    saveTrips(trips);
    renderTrips();
  }

  function bindTripsReorder() {
    const grid = document.getElementById("trips-grid");
    if (!grid) return;
    let dragFromId = null;

    grid.querySelectorAll(".trip-card-grip").forEach((grip) => {
      grip.addEventListener("dragstart", (e) => {
        dragFromId = grip.dataset.tripId;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", dragFromId);
        grip.closest(".trip-card")?.classList.add("trip-card--dragging");
      });
      grip.addEventListener("dragend", () => {
        dragFromId = null;
        grid.querySelectorAll(".trip-card").forEach((c) => {
          c.classList.remove("trip-card--dragging", "trip-card--drop-target");
        });
      });
    });

    grid.querySelectorAll(".trip-card").forEach((card) => {
      card.addEventListener("dragover", (e) => {
        if (!dragFromId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (card.dataset.tripId !== dragFromId) {
          card.classList.add("trip-card--drop-target");
        }
      });
      card.addEventListener("dragleave", () => {
        card.classList.remove("trip-card--drop-target");
      });
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        card.classList.remove("trip-card--drop-target");
        const fromId = e.dataTransfer.getData("text/plain") || dragFromId;
        const toId = card.dataset.tripId;
        if (fromId && toId && fromId !== toId) {
          reorderTrips(fromId, toId);
        }
      });
    });
  }

  function renderTrips() {
    const trips = getTrips();
    const empty = document.getElementById("trips-empty");
    const grid = document.getElementById("trips-grid");
    if (!empty || !grid) return;
    if (trips.length === 0) {
      empty.hidden = false;
      grid.innerHTML = "";
    } else {
      empty.hidden = true;
      grid.innerHTML = trips
        .map(
          (t) => `
        <article class="trip-card stagger-item" role="listitem" data-trip-id="${t.id}">
          <div class="trip-card-grip" draggable="true" role="button" tabindex="0" data-trip-id="${t.id}" aria-label="Drag to reorder: ${escapeHtml(t.name)}">⋮⋮</div>
          <div class="trip-card-cover" style="background-image:url('${String(t.coverImage || DEFAULT_TRIP_COVER).replace(/'/g, "%27")}')"></div>
          <div class="trip-card-body">
            <h3>${escapeHtml(t.name)}</h3>
            <p class="muted" style="margin:0;font-size:0.85rem">${new Date(t.created).toLocaleDateString()} · ${formatMoney(t.totalUSD)}</p>
            <div class="trip-card-actions">
              <button type="button" class="btn btn-primary btn-sm btn-glow load-trip" data-trip-id="${t.id}">Open</button>
              <button type="button" class="btn btn-ghost btn-sm del-trip" data-trip-id="${t.id}">Delete</button>
            </div>
          </div>
        </article>
      `
        )
        .join("");
      grid.querySelectorAll(".load-trip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const trip = trips.find((x) => x.id === btn.dataset.tripId);
          if (trip) {
            plannerState.days = JSON.parse(JSON.stringify(trip.days));
            plannerMeta.coverImage = trip.coverImage || DEFAULT_TRIP_COVER;
            plannerMeta.tripLabel = trip.tripLabel || trip.name;
            navigate("planner");
          }
        });
      });
      grid.querySelectorAll(".del-trip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = trips.filter((x) => x.id !== btn.dataset.tripId);
          saveTrips(next);
          renderTrips();
          updateProfileStats();
        });
      });
      observeStagger(grid);
      bindTripsReorder();
    }
  }

  function saveCurrentTrip() {
    const { total } = sumCategories();
    const name = prompt("Name this trip:", "My itinerary");
    if (!name || !name.trim()) return;
    const trips = getTrips();
    trips.unshift({
      id: uid(),
      name: name.trim(),
      created: Date.now(),
      totalUSD: total,
      coverImage: plannerMeta.coverImage || DEFAULT_TRIP_COVER,
      tripLabel: plannerMeta.tripLabel || name.trim(),
      days: JSON.parse(JSON.stringify(plannerState.days)),
    });
    saveTrips(trips);
    renderTrips();
    updateProfileStats();
    const btn = document.getElementById("save-trip-btn");
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = "Saved ✓";
      btn.classList.add("loading-shimmer");
      setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove("loading-shimmer");
      }, 1200);
    }
  }

  function updateProfileStats() {
    const n = getTrips().length;
    const el = document.getElementById("profile-trip-count");
    if (el) el.textContent = String(n);
  }

  function setupReveal() {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
  }

  function observeStagger(parent) {
    const items = parent.querySelectorAll(".stagger-item");
    items.forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.07}s`;
    });
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) en.target.classList.add("visible");
        });
      },
      { threshold: 0.05 }
    );
    items.forEach((el) => obs.observe(el));
  }

  function setupModal() {
    const backdrop = document.getElementById("modal-backdrop");
    const modal = document.getElementById("activity-modal");
    const form = document.getElementById("activity-form");
    const cancel = document.getElementById("modal-cancel");

    function open() {
      backdrop.hidden = false;
      modal.hidden = false;
      requestAnimationFrame(() => {
        backdrop.classList.add("open");
        modal.classList.add("open");
      });
    }

    function close() {
      backdrop.classList.remove("open");
      modal.classList.remove("open");
      setTimeout(() => {
        backdrop.hidden = true;
        modal.hidden = true;
      }, 200);
    }

    document.getElementById("add-activity-btn")?.addEventListener("click", open);
    cancel?.addEventListener("click", close);
    backdrop?.addEventListener("click", close);

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const title = String(fd.get("title") || "").trim();
      if (!title) return;
      const type = fd.get("type") || "attraction";
      const category = fd.get("category") || "food";
      const cost = Math.max(0, parseFloat(fd.get("cost")) || 0);
      plannerState.days[activeDayIndex].activities.push({
        id: uid(),
        title,
        type,
        category,
        cost,
      });
      form.reset();
      close();
      renderPlanner();
    });
  }

  function heroSearch() {
    const input = document.getElementById("hero-search");
    const q = (input?.value || "").toLowerCase().trim();
    if (!q) {
      navigate("explore");
      renderExplore();
      return;
    }
    const matches = DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        d.id.includes(q)
    );
    const match =
      matches.find(
        (d) =>
          d.name.toLowerCase() === q ||
          d.id === q ||
          d.country.toLowerCase() === q
      ) || matches[0];
    if (match) {
      seedPlannerFromDestination(match);
      navigate("planner");
    } else {
      navigate("explore");
      renderExplore();
    }
  }

  function setupSearchAutocomplete() {
    const input = document.getElementById("hero-search");
    const list = document.getElementById("search-suggestions");
    if (!input || !list) return;

    function showSuggestions() {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
        return;
      }
      const matches = DESTINATIONS.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.country.toLowerCase().includes(q) ||
          d.id.includes(q)
      ).slice(0, 6);
      if (!matches.length) {
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
        return;
      }
      list.innerHTML = matches
        .map(
          (d) => `
        <button type="button" role="option" class="search-suggestion" data-dest-id="${d.id}">
          <span class="search-suggestion-img" style="background-image:url('${d.image}')" aria-hidden="true"></span>
          <span><strong>${escapeHtml(d.name)}</strong><br><small>${escapeHtml(d.country)} · ★ ${d.rating}</small></span>
        </button>
      `
        )
        .join("");
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
      list.querySelectorAll(".search-suggestion").forEach((btn) => {
        btn.addEventListener("click", () => {
          const dest = DESTINATIONS.find((x) => x.id === btn.dataset.destId);
          if (dest) {
            input.value = dest.name;
            list.hidden = true;
            input.setAttribute("aria-expanded", "false");
            seedPlannerFromDestination(dest);
            navigate("planner");
          }
        });
      });
    }

    input.addEventListener("input", showSuggestions);
    input.addEventListener("focus", showSuggestions);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".hero-search")) {
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
      }
    });
  }

  function setupMapPopupClose() {
    document.addEventListener("click", () => {
      document.querySelectorAll(".map-pin-wrap.is-open").forEach((w) => {
        w.classList.remove("is-open");
        w.querySelector(".map-pin")?.setAttribute("aria-expanded", "false");
      });
    });
  }

  function initNavHandlers() {
    document.body.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-nav]");
      if (nav) {
        e.preventDefault();
        const view = nav.dataset.nav;
        if (nav.dataset.focusPlanner) navigate("planner", { focus: true });
        else navigate(view);
      }
    });

    document.querySelector(".theme-toggle")?.addEventListener("click", () => {
      document.body.classList.toggle("dark-mode");
      const isDark = document.body.classList.contains("dark-mode");
      localStorage.setItem("triply_theme", isDark ? "dark" : "light");
      document.querySelector(".theme-toggle")?.setAttribute(
        "aria-label",
        isDark ? "Toggle light mode" : "Toggle dark mode"
      );
    });

    document.querySelectorAll(".curr-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currency = btn.dataset.currency;
        localStorage.setItem("triply_currency", currency);
        syncCurrencyUI();
      });
    });

    document.getElementById("filter-continent")?.addEventListener("change", renderExplore);
    document.getElementById("filter-budget")?.addEventListener("change", renderExplore);
    document.getElementById("filter-pop")?.addEventListener("change", renderExplore);
    document.getElementById("filter-reset")?.addEventListener("click", () => {
      document.getElementById("filter-continent").value = "all";
      document.getElementById("filter-budget").value = "all";
      document.getElementById("filter-pop").value = "all";
      renderExplore();
    });

    document.getElementById("hero-search-btn")?.addEventListener("click", heroSearch);
    document.getElementById("hero-search")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") heroSearch();
    });

    document.getElementById("save-trip-btn")?.addEventListener("click", saveCurrentTrip);

    document.querySelectorAll("[data-load-sample]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTemplate(btn.dataset.loadSample === "paris" ? "paris" : "tokyo");
        navigate("planner");
      });
    });

    document.querySelector(".mobile-menu-btn")?.addEventListener("click", () => {
      const d = document.getElementById("mobile-drawer");
      if (d.hidden) openMobileDrawer();
      else closeMobileDrawer();
    });

    document.getElementById("pref-php")?.addEventListener("change", (e) => {
      currency = e.target.checked ? "PHP" : "USD";
      localStorage.setItem("triply_currency", currency);
      syncCurrencyUI();
    });

    document.getElementById("pref-budget")?.addEventListener("change", (e) => {
      localStorage.setItem("triply_pref_budget", e.target.checked ? "1" : "0");
    });
  }

  function restoreTheme() {
    const t = localStorage.getItem("triply_theme");
    if (t === "dark") document.body.classList.add("dark-mode");
    const isDark = document.body.classList.contains("dark-mode");
    document.querySelector(".theme-toggle")?.setAttribute(
      "aria-label",
      isDark ? "Toggle light mode" : "Toggle dark mode"
    );
  }

  function restorePrefs() {
    if (currency === "PHP") {
      const p = document.getElementById("pref-php");
      if (p) p.checked = true;
    }
    const b = localStorage.getItem("triply_pref_budget");
    const pb = document.getElementById("pref-budget");
    if (pb && b === "0") pb.checked = false;
  }

  function init() {
    restoreTheme();
    renderFeatured();
    renderPopularChips();
    renderSampleTokyo();
    renderExplore();
    renderPlanner();
    setupDragDropDelegation();
    renderTrips();
    renderHomeMapPreview();
    setupReveal();
    setupModal();
    initNavHandlers();
    setupSearchAutocomplete();
    setupMapPopupClose();
    syncCurrencyUI();
    restorePrefs();
    updateProfileStats();

    document.querySelectorAll(".view").forEach((v) => {
      v.hidden = !v.classList.contains("active");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
