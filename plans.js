/* Reading plans. No streaks, badges, or other gamification — progress is
   tracked simply as which days are marked done, with no pressure mechanics
   attached. (Mood-based scripture journeys now live in the AI chat instead
   of a dedicated screen — see chat.js's journey-request handling.) */

// ---- Reading plans ----
function getPlanProgress() {
  return JSON.parse(localStorage.getItem("cornerstone_plan_progress") || "{}");
}
function savePlanProgress(p) {
  localStorage.setItem("cornerstone_plan_progress", JSON.stringify(p));
}

function renderPlansList() {
  const el = document.getElementById("plans-list");
  const progress = getPlanProgress();
  el.innerHTML = READING_PLANS.map(plan => {
    const done = (progress[plan.id] || []).length;
    const pct = Math.round((done / plan.days) * 100);
    return `
    <div class="card">
      <div class="badge">${plan.category}</div>
      <h3 style="margin:8px 0 4px">${plan.title}</h3>
      <p style="color:var(--text-muted);margin:0 0 12px">${plan.description}</p>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px">
        <span style="font-size:0.85rem;color:var(--text-muted)">${done}/${plan.days} days</span>
        <button class="btn btn-primary btn-sm" onclick="openPlan('${plan.id}')">${done > 0 ? "Continue" : "Start"}</button>
      </div>
    </div>`;
  }).join("");
}

function openPlan(planId) {
  const plan = READING_PLANS.find(p => p.id === planId);
  const progress = getPlanProgress();
  const doneRefs = progress[planId] || [];
  const el = document.getElementById("plan-detail");
  document.getElementById("plan-detail-title").textContent = plan.title;
  el.innerHTML = plan.refs.map((ref, i) => {
    const v = VERSES.find(x => x.ref === ref);
    const isDone = doneRefs.includes(ref);
    return `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div><div class="verse-ref">Day ${i+1} · ${ref}</div><p class="verse-block" style="font-size:1rem;margin:8px 0">${v ? v.text : ""}</p></div>
        <button class="btn btn-sm ${isDone ? "btn-primary" : ""}" onclick="togglePlanDay('${planId}','${ref}')">${isDone ? "✓ Done" : "Mark Done"}</button>
      </div>
    </div>`;
  }).join("");
  document.getElementById("plans-list-view").classList.add("hidden-view");
  document.getElementById("plan-detail-view").classList.remove("hidden-view");
}

function togglePlanDay(planId, ref) {
  const progress = getPlanProgress();
  if (!progress[planId]) progress[planId] = [];
  const idx = progress[planId].indexOf(ref);
  if (idx >= 0) progress[planId].splice(idx, 1);
  else progress[planId].push(ref);
  savePlanProgress(progress);
  openPlan(planId);
  renderPlansList();
}

function backToPlansList() {
  document.getElementById("plans-list-view").classList.remove("hidden-view");
  document.getElementById("plan-detail-view").classList.add("hidden-view");
}
