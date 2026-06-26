/* =========================================================
   HEMP — Hospital Equipment Maintenance Portal
   Vanilla JS application logic. Data persists in localStorage.
   ========================================================= */
(function(){
  "use strict";

  const STORAGE_KEY = "hemp_data_v1";

  const FUNCTION_PRESETS = {
    "ECG Machine": "Records the heart's electrical activity through skin electrodes and prints/displays the waveform (electrocardiogram) used to detect rhythm and conduction abnormalities.",
    "Ventilator": "Provides mechanical respiratory support by delivering controlled volumes/pressures of air-oxygen mixture to patients who cannot breathe adequately on their own.",
    "Infusion Pump": "Delivers fluids, medications or nutrients into a patient's circulatory system at precisely controlled rates and volumes.",
    "Patient Monitor": "Continuously displays vital signs — heart rate, SpO2, blood pressure, temperature and respiration — and raises alarms on abnormal readings.",
    "Other": ""
  };

  /* ---------------- Data layer ---------------- */
  function loadData(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(raw) return JSON.parse(raw);
    }catch(e){ console.warn("Could not parse stored data", e); }
    return null;
  }

  function saveData(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
  }

  function freshDB(){
    return { seq:{eq:0, cm:0, pm:0}, equipment:[], pmLogs:[], complaints:[] };
  }

  function nextId(prefix){
    const key = prefix.toLowerCase();
    DB.seq[key] = (DB.seq[key]||0) + 1;
    return prefix.toUpperCase() + "-" + String(DB.seq[key]).padStart(4,"0");
  }

  let DB = loadData() || freshDB();

  /* ---------------- Date helpers ---------------- */
  function todayISO(){ return new Date().toISOString().slice(0,10); }
  function fmtDate(iso){
    if(!iso) return "—";
    const d = new Date(iso + "T00:00:00");
    if(isNaN(d)) return "—";
    return d.toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" });
  }
  function addMonths(iso, months){
    const d = new Date(iso + "T00:00:00");
    d.setMonth(d.getMonth() + Number(months||3));
    return d.toISOString().slice(0,10);
  }
  function daysBetween(isoA, isoB){
    const a = new Date(isoA + "T00:00:00");
    const b = new Date(isoB + "T00:00:00");
    return Math.round((b - a) / 86400000);
  }

  /* ---------------- Derived helpers ---------------- */
  function nextPMDate(eq){
    const base = eq.lastPM || eq.installDate;
    return addMonths(base, eq.frequencyMonths || 3);
  }
  function pmUrgency(eq){
    const due = nextPMDate(eq);
    const diff = daysBetween(todayISO(), due);
    if(diff < 0) return "overdue";
    if(diff <= 7) return "soon";
    return "upcoming";
  }
  function statusBadgeClass(status){
    if(status === "Working") return "ok";
    if(status === "Under Repair") return "warn";
    if(status === "Out of Service") return "danger";
    return "neutral";
  }
  function vitalStripSVG(status){
    let cls = "ok", path;
    if(status === "Under Repair"){ cls = "warn"; path = "M0 10 H10 L14 3 L18 17 L22 10 H30 L33 6 L36 14 L40 10 H46"; }
    else if(status === "Out of Service"){ cls = "danger"; path = "M0 10 H46"; }
    else { path = "M0 10 H8 L11 2 L15 18 L19 10 H27 L30 2 L34 18 L38 10 H46"; }
    return `<svg class="vital-strip ${cls}" viewBox="0 0 46 20" xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`;
  }
  function getEq(id){ return DB.equipment.find(e => e.id === id); }

  /* ---------------- Seed demo data ---------------- */
  function seedDemoData(){
    DB = freshDB();
    const today = todayISO();
    const demo = [
      { name:"ECG Machine — Cardiology 2", type:"ECG Machine", model:"Philips PageWriter TC30", serial:"SN-44213", department:"Cardiology, 2nd Floor", installDate:addMonths(today,-30), frequencyMonths:3, lastPM:addMonths(today,-1), status:"Working" },
      { name:"Ventilator — ICU Bed 4", type:"Ventilator", model:"Draeger Evita V300", serial:"SN-77891", department:"ICU", installDate:addMonths(today,-18), frequencyMonths:1, lastPM:addMonths(today,-2), status:"Under Repair" },
      { name:"Infusion Pump — ICU Bed 2", type:"Infusion Pump", model:"B.Braun Infusomat Space", serial:"SN-10042", department:"ICU", installDate:addMonths(today,-9), frequencyMonths:2, lastPM:addMonths(today,-1), status:"Working" },
      { name:"Patient Monitor — Ward C", type:"Patient Monitor", model:"Mindray uMEC12", serial:"SN-55310", department:"General Ward C", installDate:addMonths(today,-45), frequencyMonths:3, lastPM:addMonths(today,-4), status:"Working" },
      { name:"Ventilator — OT 1", type:"Ventilator", model:"GE Carescape R860", serial:"SN-90871", department:"Operation Theatre 1", installDate:addMonths(today,-60), frequencyMonths:1, lastPM:addMonths(today,-1), status:"Out of Service" },
      { name:"ECG Machine — Emergency", type:"ECG Machine", model:"Schiller Cardiovit AT-1", serial:"SN-22456", department:"Emergency Ward", installDate:addMonths(today,-12), frequencyMonths:3, lastPM:addMonths(today,-2), status:"Working" },
      { name:"Infusion Pump — Oncology 1", type:"Infusion Pump", model:"Alaris GP", serial:"SN-66120", department:"Oncology Day Care", installDate:addMonths(today,-24), frequencyMonths:2, lastPM:addMonths(today,-3), status:"Working" },
      { name:"Patient Monitor — ICU Bed 1", type:"Patient Monitor", model:"Philips IntelliVue MX450", serial:"SN-88732", department:"ICU", installDate:addMonths(today,-6), frequencyMonths:3, lastPM:addMonths(today,0), status:"Working" }
    ];
    demo.forEach(d=>{
      const id = nextId("EQ");
      DB.equipment.push(Object.assign({
        id, function: FUNCTION_PRESETS[d.type] || "", createdAt: today
      }, d));
    });

    const e1 = DB.equipment[0], e2 = DB.equipment[1], e3 = DB.equipment[4];
    DB.pmLogs.push({ id:nextId("PM"), equipmentId:e1.id, date:addMonths(today,-1), technician:"R. Sharma", notes:"Cleaned electrodes, calibrated trace, replaced paper roll.", createdAt:addMonths(today,-1) });

    const c1id = nextId("CM");
    DB.complaints.push({
      id:c1id, equipmentId:e2.id, dateReported:addMonths(today,0), reportedBy:"Staff Nurse, ICU",
      issue:"Ventilator triggers a low pressure alarm intermittently during patient cycling.", priority:"Critical",
      status:"In Repair", repair:null, createdAt:today
    });
    const c2id = nextId("CM");
    DB.complaints.push({
      id:c2id, equipmentId:e3.id, dateReported:addMonths(today,0), reportedBy:"OT Technician",
      issue:"Display panel flickers and shuts off randomly during operation.", priority:"High",
      status:"Resolved", createdAt:today,
      repair:{ date:today, technician:"K. Iyer", work:"Replaced internal power supply board and re-seated display ribbon cable.", parts:"Power supply board", cost:4200, downtimeHours:6 }
    });
    e3.status = "Out of Service";
    e2.status = "Under Repair";

    saveData();
  }

  if(DB.equipment.length === 0){ seedDemoData(); }

  /* ---------------- DOM refs ---------------- */
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const els = {
    nav: $("#mainNav"),
    views: $$(".view"),
    todayDate: $("#todayDate"),
    globalSearch: $("#globalSearch"),
    navToggle: $("#navToggle"),
    sidebar: $(".sidebar"),

    heroBanner: $("#heroBanner"),
    heroHeadline: $("#heroHeadline"),
    heroSub: $("#heroSub"),
    statGrid: $("#statGrid"),
    typeBars: $("#typeBars"),
    alertList: $("#alertList"),

    equipmentTbody: $("#equipmentTbody"),
    equipmentEmpty: $("#equipmentEmpty"),
    filterType: $("#filterType"),
    filterStatus: $("#filterStatus"),
    addEquipmentBtn: $("#addEquipmentBtn"),

    pmTbody: $("#pmTbody"),
    pmEmpty: $("#pmEmpty"),
    pmHistoryTbody: $("#pmHistoryTbody"),
    pmHistoryEmpty: $("#pmHistoryEmpty"),
    pmTabs: $("#pmTabs"),
    logPmBtn: $("#logPmBtn"),

    complaintsTbody: $("#complaintsTbody"),
    complaintsEmpty: $("#complaintsEmpty"),
    complaintTabs: $("#complaintTabs"),
    addComplaintBtn: $("#addComplaintBtn"),

    reportEquipmentSelect: $("#reportEquipmentSelect"),
    generateEquipmentReportBtn: $("#generateEquipmentReportBtn"),
    generateFleetReportBtn: $("#generateFleetReportBtn"),
    reportOutput: $("#reportOutput"),
    reportContent: $("#reportContent"),
    printReportBtn: $("#printReportBtn"),

    toast: $("#toast"),
    seedBtn: $("#seedBtn")
  };

  let state = { pmFilter:"all", complaintFilter:"all", searchTerm:"" };

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function showToast(msg){
    els.toast.textContent = msg;
    els.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=> els.toast.classList.remove("is-visible"), 2400);
  }

  /* ---------------- Navigation ---------------- */
  function setView(name){
    els.views.forEach(v => v.classList.toggle("is-active", v.dataset.view === name));
    $$(".nav-item").forEach(b => b.classList.toggle("is-active", b.dataset.view === name));
    els.sidebar.classList.remove("is-open");
    if(name === "dashboard") renderDashboard();
    if(name === "equipment") renderEquipmentTable();
    if(name === "pm") renderPM();
    if(name === "complaints") renderComplaints();
    if(name === "reports") renderReportSelectors();
  }
  els.nav.addEventListener("click", e=>{
    const btn = e.target.closest(".nav-item");
    if(btn) setView(btn.dataset.view);
  });
  els.navToggle.addEventListener("click", ()=> els.sidebar.classList.toggle("is-open"));

  /* ---------------- Modals ---------------- */
  function openModal(id){ $("#"+id).classList.add("is-open"); }
  function closeModal(id){ $("#"+id).classList.remove("is-open"); }
  $$("[data-close-modal]").forEach(btn=>{
    btn.addEventListener("click", ()=> closeModal(btn.dataset.closeModal));
  });
  $$(".modal-overlay").forEach(ov=>{
    ov.addEventListener("click", e=>{ if(e.target === ov) ov.classList.remove("is-open"); });
  });

  /* ---------------- Dashboard ---------------- */
  function renderDashboard(){
    const total = DB.equipment.length;
    const working = DB.equipment.filter(e=>e.status==="Working").length;
    const underRepair = DB.equipment.filter(e=>e.status==="Under Repair").length;
    const outOfService = DB.equipment.filter(e=>e.status==="Out of Service").length;
    const pmDueSoon = DB.equipment.filter(e=> ["overdue","soon"].includes(pmUrgency(e))).length;
    const openComplaints = DB.complaints.filter(c=>c.status!=="Resolved").length;

    els.statGrid.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total equipment</div>
        <div class="stat-value">${total}</div>
        <div class="stat-foot">Across all departments</div>
      </div>
      <div class="stat-card tone-ok">
        <div class="stat-label">Operational</div>
        <div class="stat-value">${working}</div>
        <div class="stat-foot">${total? Math.round(working/total*100):0}% of fleet</div>
      </div>
      <div class="stat-card tone-warn">
        <div class="stat-label">PM due / overdue</div>
        <div class="stat-value">${pmDueSoon}</div>
        <div class="stat-foot">Within next 7 days or overdue</div>
      </div>
      <div class="stat-card tone-danger">
        <div class="stat-label">Open complaints</div>
        <div class="stat-value">${openComplaints}</div>
        <div class="stat-foot">${outOfService} unit(s) out of service</div>
      </div>`;

    // hero tone
    els.heroBanner.classList.remove("is-warn","is-danger");
    if(outOfService > 0 || DB.complaints.some(c=>c.status!=="Resolved" && c.priority==="Critical")){
      els.heroBanner.classList.add("is-danger");
      els.heroHeadline.textContent = "Some equipment needs immediate attention.";
      els.heroSub.textContent = `${outOfService} device(s) out of service and ${openComplaints} open complaint(s) across the hospital.`;
    } else if(pmDueSoon > 0 || underRepair > 0){
      els.heroBanner.classList.add("is-warn");
      els.heroHeadline.textContent = "A few devices need scheduled attention this week.";
      els.heroSub.textContent = `${pmDueSoon} preventive maintenance task(s) due soon, ${underRepair} unit(s) under repair.`;
    } else {
      els.heroHeadline.textContent = "All monitored equipment is reporting normally.";
      els.heroSub.textContent = "Live overview of ECGs, ventilators, infusion pumps and patient monitors across the hospital.";
    }

    // type breakdown bars
    const types = ["ECG Machine","Ventilator","Infusion Pump","Patient Monitor","Other"];
    const max = Math.max(1, ...types.map(t=> DB.equipment.filter(e=>e.type===t).length));
    els.typeBars.innerHTML = types.map(t=>{
      const count = DB.equipment.filter(e=>e.type===t).length;
      if(count===0 && t==="Other") return "";
      return `<div class="bar-row">
        <span class="bar-label">${t}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${(count/max*100)}%"></span></span>
        <span class="bar-count">${count}</span>
      </div>`;
    }).join("");

    // alerts
    const alerts = [];
    DB.equipment.forEach(e=>{
      const u = pmUrgency(e);
      if(u==="overdue") alerts.push({tone:"danger", main:`${e.name}`, sub:`PM overdue since ${fmtDate(nextPMDate(e))}`});
      else if(u==="soon") alerts.push({tone:"warn", main:`${e.name}`, sub:`PM due ${fmtDate(nextPMDate(e))}`});
      if(e.status==="Out of Service") alerts.push({tone:"danger", main:`${e.name}`, sub:"Currently out of service"});
    });
    DB.complaints.filter(c=>c.status!=="Resolved").forEach(c=>{
      const eq = getEq(c.equipmentId);
      alerts.push({tone: c.priority==="Critical"||c.priority==="High" ? "danger":"warn", main:`${eq?eq.name:"Unknown equipment"}`, sub:`Open complaint (${c.priority}): ${c.issue.slice(0,60)}${c.issue.length>60?"…":""}`});
    });

    els.alertList.innerHTML = alerts.length
      ? alerts.slice(0,12).map(a=>`<li class="alert-item ${a.tone}"><span class="alert-dot"></span><div><div class="alert-main">${escapeHTML(a.main)}</div><div class="alert-sub">${escapeHTML(a.sub)}</div></div></li>`).join("")
      : `<li class="alert-empty">Nothing needs attention right now.</li>`;
  }

  function escapeHTML(str){
    return String(str).replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m]));
  }

  /* ---------------- Equipment Registry ---------------- */
  function filteredEquipment(){
    const type = els.filterType.value;
    const status = els.filterStatus.value;
    const term = state.searchTerm.trim().toLowerCase();
    return DB.equipment.filter(e=>{
      if(type && e.type !== type) return false;
      if(status && e.status !== status) return false;
      if(term){
        const hay = [e.id, e.name, e.serial, e.department, e.model].join(" ").toLowerCase();
        if(!hay.includes(term)) return false;
      }
      return true;
    }).sort((a,b)=> a.name.localeCompare(b.name));
  }

  function renderEquipmentTable(){
    const list = filteredEquipment();
    els.equipmentEmpty.hidden = list.length !== 0;
    els.equipmentTbody.innerHTML = list.map(e=>{
      const due = nextPMDate(e);
      const urgency = pmUrgency(e);
      const dueBadge = urgency === "overdue" ? `<span class="badge danger">Overdue</span>`
        : urgency === "soon" ? `<span class="badge warn">${fmtDate(due)}</span>`
        : `<span class="badge neutral">${fmtDate(due)}</span>`;
      return `<tr data-id="${e.id}">
        <td>${vitalStripSVG(e.status)}</td>
        <td class="cell-id">${e.id}</td>
        <td class="cell-name"><strong>${escapeHTML(e.name)}</strong><span>${escapeHTML(e.type)} · ${escapeHTML(e.model||"—")}</span></td>
        <td>${escapeHTML(e.department)}</td>
        <td>${fmtDate(e.installDate)}</td>
        <td><span class="badge ${statusBadgeClass(e.status)}">${e.status}</span></td>
        <td>${dueBadge}</td>
        <td class="row-actions">
          <button class="btn-link" data-action="view" data-id="${e.id}">View</button>
          <button class="btn-link" data-action="edit" data-id="${e.id}">Edit</button>
          <button class="btn-link danger" data-action="delete" data-id="${e.id}">Delete</button>
        </td>
      </tr>`;
    }).join("");
  }

  els.filterType.addEventListener("change", renderEquipmentTable);
  els.filterStatus.addEventListener("change", renderEquipmentTable);
  els.globalSearch.addEventListener("input", e=>{
    state.searchTerm = e.target.value;
    renderEquipmentTable();
    const equipView = $('.view[data-view="equipment"]');
    if(state.searchTerm && !equipView.classList.contains("is-active")) setView("equipment");
  });

  els.equipmentTbody.addEventListener("click", e=>{
    const btn = e.target.closest("[data-action]");
    if(!btn) return;
    const id = btn.dataset.id;
    const eq = getEq(id);
    if(btn.dataset.action === "view") openDetail(eq);
    if(btn.dataset.action === "edit") openEquipmentForm(eq);
    if(btn.dataset.action === "delete"){
      if(confirm(`Remove "${eq.name}" and all its maintenance history? This cannot be undone.`)){
        DB.equipment = DB.equipment.filter(x=>x.id!==id);
        DB.pmLogs = DB.pmLogs.filter(x=>x.equipmentId!==id);
        DB.complaints = DB.complaints.filter(x=>x.equipmentId!==id);
        saveData();
        renderEquipmentTable();
        showToast("Equipment removed.");
      }
    }
  });

  /* ---- Add/Edit equipment form ---- */
  const eqForm = $("#equipmentForm");
  const eqFields = {
    id: $("#eqId"), name: $("#eqName"), type: $("#eqType"), model: $("#eqModel"),
    serial: $("#eqSerial"), dept: $("#eqDept"), status: $("#eqStatus"),
    installDate: $("#eqInstallDate"), lastPM: $("#eqLastPM"), frequency: $("#eqFrequency"),
    func: $("#eqFunction")
  };

  els.addEquipmentBtn.addEventListener("click", ()=> openEquipmentForm(null));

  function openEquipmentForm(eq){
    $("#equipmentModalTitle").textContent = eq ? "Edit equipment" : "Add equipment";
    eqFields.id.value = eq ? eq.id : "";
    eqFields.name.value = eq ? eq.name : "";
    eqFields.type.value = eq ? eq.type : "";
    eqFields.model.value = eq ? eq.model : "";
    eqFields.serial.value = eq ? eq.serial : "";
    eqFields.dept.value = eq ? eq.department : "";
    eqFields.status.value = eq ? eq.status : "Working";
    eqFields.installDate.value = eq ? eq.installDate : todayISO();
    eqFields.lastPM.value = eq ? (eq.lastPM||"") : "";
    eqFields.frequency.value = eq ? eq.frequencyMonths : 3;
    eqFields.func.value = eq ? eq.function : "";
    openModal("equipmentModal");
  }

  eqFields.type.addEventListener("change", ()=>{
    if(!eqFields.func.value.trim()){
      eqFields.func.value = FUNCTION_PRESETS[eqFields.type.value] || "";
    }
  });

  eqForm.addEventListener("submit", e=>{
    e.preventDefault();
    const id = eqFields.id.value;
    const payload = {
      name: eqFields.name.value.trim(),
      type: eqFields.type.value,
      model: eqFields.model.value.trim(),
      serial: eqFields.serial.value.trim(),
      department: eqFields.dept.value.trim(),
      status: eqFields.status.value,
      installDate: eqFields.installDate.value,
      lastPM: eqFields.lastPM.value || null,
      frequencyMonths: Number(eqFields.frequency.value) || 3,
      function: eqFields.func.value.trim()
    };
    if(id){
      const eq = getEq(id);
      Object.assign(eq, payload);
      showToast("Equipment updated.");
    } else {
      payload.id = nextId("EQ");
      payload.createdAt = todayISO();
      DB.equipment.push(payload);
      showToast("Equipment added.");
    }
    saveData();
    closeModal("equipmentModal");
    renderEquipmentTable();
    renderDashboard();
  });

  /* ---- Equipment detail modal ---- */
  function openDetail(eq){
    $("#detailTitle").textContent = eq.name;
    const pmHistory = DB.pmLogs.filter(p=>p.equipmentId===eq.id).sort((a,b)=> b.date.localeCompare(a.date));
    const complaintHistory = DB.complaints.filter(c=>c.equipmentId===eq.id).sort((a,b)=> b.dateReported.localeCompare(a.dateReported));
    $("#detailBody").innerHTML = `
      <div class="detail-grid">
        <div class="detail-item"><div class="dt-label">Equipment ID</div><div class="dt-value">${eq.id}</div></div>
        <div class="detail-item"><div class="dt-label">Status</div><div class="dt-value"><span class="badge ${statusBadgeClass(eq.status)}">${eq.status}</span></div></div>
        <div class="detail-item"><div class="dt-label">Type</div><div class="dt-value">${escapeHTML(eq.type)}</div></div>
        <div class="detail-item"><div class="dt-label">Model</div><div class="dt-value">${escapeHTML(eq.model||"—")}</div></div>
        <div class="detail-item"><div class="dt-label">Serial number</div><div class="dt-value">${escapeHTML(eq.serial||"—")}</div></div>
        <div class="detail-item"><div class="dt-label">Department / location</div><div class="dt-value">${escapeHTML(eq.department)}</div></div>
        <div class="detail-item"><div class="dt-label">Installation date</div><div class="dt-value">${fmtDate(eq.installDate)}</div></div>
        <div class="detail-item"><div class="dt-label">Next PM due</div><div class="dt-value">${fmtDate(nextPMDate(eq))}</div></div>
      </div>
      <div class="detail-section">
        <h3>Function &amp; working principle</h3>
        <div class="detail-function">${escapeHTML(eq.function || "Not documented yet.")}</div>
      </div>
      <div class="detail-section">
        <h3>PM history (${pmHistory.length})</h3>
        ${pmHistory.length ? `<table class="data-table"><thead><tr><th>Date</th><th>Technician</th><th>Notes</th></tr></thead><tbody>${
          pmHistory.map(p=>`<tr><td>${fmtDate(p.date)}</td><td>${escapeHTML(p.technician)}</td><td>${escapeHTML(p.notes||"—")}</td></tr>`).join("")
        }</tbody></table>` : `<p class="empty-state">No PM logged yet.</p>`}
      </div>
      <div class="detail-section">
        <h3>Complaints &amp; repairs (${complaintHistory.length})</h3>
        ${complaintHistory.length ? `<table class="data-table"><thead><tr><th>Reported</th><th>Issue</th><th>Status</th></tr></thead><tbody>${
          complaintHistory.map(c=>`<tr><td>${fmtDate(c.dateReported)}</td><td>${escapeHTML(c.issue)}</td><td><span class="badge ${c.status==='Resolved'?'ok':c.status==='In Repair'?'warn':'danger'}">${c.status}</span></td></tr>`).join("")
        }</tbody></table>` : `<p class="empty-state">No complaints logged yet.</p>`}
      </div>`;
    openModal("detailModal");
  }

  /* ---------------- PM Schedule ---------------- */
  function pmListWithMeta(){
    return DB.equipment.map(e=> ({ eq:e, due: nextPMDate(e), urgency: pmUrgency(e) }))
      .sort((a,b)=> a.due.localeCompare(b.due));
  }

  els.pmTabs.addEventListener("click", e=>{
    const btn = e.target.closest(".tab");
    if(!btn) return;
    state.pmFilter = btn.dataset.pmFilter;
    $$("#pmTabs .tab").forEach(t=> t.classList.toggle("is-active", t===btn));
    renderPM();
  });

  function renderPM(){
    let list = pmListWithMeta();
    if(state.pmFilter !== "all") list = list.filter(x=> x.urgency === state.pmFilter);
    els.pmEmpty.hidden = list.length !== 0;
    els.pmTbody.innerHTML = list.map(({eq,due,urgency})=>{
      const badge = urgency==="overdue" ? `<span class="badge danger">Overdue ${Math.abs(daysBetween(todayISO(),due))}d</span>`
        : urgency==="soon" ? `<span class="badge warn">Due in ${daysBetween(todayISO(),due)}d</span>`
        : `<span class="badge ok">Upcoming</span>`;
      return `<tr>
        <td class="cell-name"><strong>${escapeHTML(eq.name)}</strong><span>${eq.id}</span></td>
        <td>${escapeHTML(eq.department)}</td>
        <td>Every ${eq.frequencyMonths} mo.</td>
        <td>${fmtDate(eq.lastPM)}</td>
        <td>${fmtDate(due)}</td>
        <td>${badge}</td>
        <td class="row-actions"><button class="btn-link" data-pm-quick="${eq.id}">Log PM</button></td>
      </tr>`;
    }).join("");

    const history = DB.pmLogs.slice().sort((a,b)=> b.date.localeCompare(a.date));
    els.pmHistoryEmpty.hidden = history.length !== 0;
    els.pmHistoryTbody.innerHTML = history.map(p=>{
      const eq = getEq(p.equipmentId);
      return `<tr><td>${fmtDate(p.date)}</td><td>${eq?escapeHTML(eq.name):"—"}</td><td>${escapeHTML(p.technician)}</td><td>${escapeHTML(p.notes||"—")}</td></tr>`;
    }).join("");
  }

  els.pmTbody.addEventListener("click", e=>{
    const btn = e.target.closest("[data-pm-quick]");
    if(!btn) return;
    openPMForm(btn.dataset.pmQuick);
  });

  function fillEquipmentSelect(selectEl){
    selectEl.innerHTML = DB.equipment.slice().sort((a,b)=>a.name.localeCompare(b.name))
      .map(e=> `<option value="${e.id}">${escapeHTML(e.name)} (${e.id})</option>`).join("");
  }

  els.logPmBtn.addEventListener("click", ()=> openPMForm());

  function openPMForm(preselectId){
    fillEquipmentSelect($("#pmEquipmentSelect"));
    if(preselectId) $("#pmEquipmentSelect").value = preselectId;
    $("#pmDate").value = todayISO();
    $("#pmTech").value = "";
    $("#pmNotes").value = "";
    openModal("pmModal");
  }

  $("#pmForm").addEventListener("submit", e=>{
    e.preventDefault();
    const equipmentId = $("#pmEquipmentSelect").value;
    const date = $("#pmDate").value;
    DB.pmLogs.push({ id:nextId("PM"), equipmentId, date, technician:$("#pmTech").value.trim(), notes:$("#pmNotes").value.trim(), createdAt: todayISO() });
    const eq = getEq(equipmentId);
    if(eq && date >= (eq.lastPM||"")) eq.lastPM = date;
    saveData();
    closeModal("pmModal");
    renderPM();
    renderDashboard();
    showToast("PM record saved.");
  });

  /* ---------------- Complaints & Repairs ---------------- */
  els.complaintTabs.addEventListener("click", e=>{
    const btn = e.target.closest(".tab");
    if(!btn) return;
    state.complaintFilter = btn.dataset.cFilter;
    $$("#complaintTabs .tab").forEach(t=> t.classList.toggle("is-active", t===btn));
    renderComplaints();
  });

  function renderComplaints(){
    let list = DB.complaints.slice().sort((a,b)=> b.dateReported.localeCompare(a.dateReported));
    if(state.complaintFilter !== "all") list = list.filter(c=> c.status === state.complaintFilter);
    els.complaintsEmpty.hidden = list.length !== 0;
    els.complaintsTbody.innerHTML = list.map(c=>{
      const eq = getEq(c.equipmentId);
      const statusClass = c.status==="Resolved" ? "ok" : c.status==="In Repair" ? "warn" : "danger";
      const priorityClass = (c.priority==="Critical"||c.priority==="High") ? "danger" : c.priority==="Medium" ? "warn" : "neutral";
      const action = c.status === "Resolved"
        ? `<button class="btn-link" data-view-repair="${c.id}">View repair</button>`
        : `<button class="btn-link" data-repair="${c.id}">Resolve</button>`;
      return `<tr>
        <td class="cell-id">${c.id}</td>
        <td class="cell-name"><strong>${eq?escapeHTML(eq.name):"Unknown"}</strong><span>${eq?eq.department:""}</span></td>
        <td>${fmtDate(c.dateReported)}</td>
        <td>${escapeHTML(c.issue)}</td>
        <td><span class="badge ${priorityClass}">${c.priority}</span></td>
        <td><span class="badge ${statusClass}">${c.status}</span></td>
        <td class="row-actions">${action}</td>
      </tr>`;
    }).join("");
  }

  els.addComplaintBtn.addEventListener("click", ()=>{
    fillEquipmentSelect($("#cmEquipmentSelect"));
    $("#cmDate").value = todayISO();
    $("#cmPriority").value = "Medium";
    $("#cmReportedBy").value = "";
    $("#cmIssue").value = "";
    openModal("complaintModal");
  });

  $("#complaintForm").addEventListener("submit", e=>{
    e.preventDefault();
    const equipmentId = $("#cmEquipmentSelect").value;
    DB.complaints.push({
      id: nextId("CM"), equipmentId, dateReported: $("#cmDate").value,
      reportedBy: $("#cmReportedBy").value.trim(), issue: $("#cmIssue").value.trim(),
      priority: $("#cmPriority").value, status: "Open", repair: null, createdAt: todayISO()
    });
    const eq = getEq(equipmentId);
    if(eq && eq.status === "Working") eq.status = "Under Repair";
    saveData();
    closeModal("complaintModal");
    renderComplaints();
    renderEquipmentTable();
    renderDashboard();
    showToast("Complaint logged.");
  });

  els.complaintsTbody.addEventListener("click", e=>{
    const resolveBtn = e.target.closest("[data-repair]");
    const viewBtn = e.target.closest("[data-view-repair]");
    if(resolveBtn){
      const c = DB.complaints.find(x=>x.id===resolveBtn.dataset.repair);
      $("#repairComplaintId").value = c.id;
      $("#rpDate").value = todayISO();
      $("#rpDowntime").value = "";
      $("#rpTech").value = "";
      $("#rpWork").value = "";
      $("#rpParts").value = "";
      $("#rpCost").value = "";
      $("#rpResultStatus").value = "Working";
      openModal("repairModal");
    }
    if(viewBtn){
      const c = DB.complaints.find(x=>x.id===viewBtn.dataset.viewRepair);
      const eq = getEq(c.equipmentId);
      $("#detailTitle").textContent = `Repair record — ${c.id}`;
      $("#detailBody").innerHTML = `
        <div class="detail-grid">
          <div class="detail-item"><div class="dt-label">Equipment</div><div class="dt-value">${eq?escapeHTML(eq.name):"—"}</div></div>
          <div class="detail-item"><div class="dt-label">Reported</div><div class="dt-value">${fmtDate(c.dateReported)}</div></div>
          <div class="detail-item"><div class="dt-label">Repaired</div><div class="dt-value">${fmtDate(c.repair.date)}</div></div>
          <div class="detail-item"><div class="dt-label">Technician</div><div class="dt-value">${escapeHTML(c.repair.technician)}</div></div>
          <div class="detail-item"><div class="dt-label">Downtime</div><div class="dt-value">${c.repair.downtimeHours||0} hrs</div></div>
          <div class="detail-item"><div class="dt-label">Cost</div><div class="dt-value">₹${c.repair.cost||0}</div></div>
        </div>
        <div class="detail-section"><h3>Issue reported</h3><div class="detail-function">${escapeHTML(c.issue)}</div></div>
        <div class="detail-section"><h3>Work performed</h3><div class="detail-function">${escapeHTML(c.repair.work)}</div></div>
        <div class="detail-section"><h3>Parts replaced</h3><div class="detail-function">${escapeHTML(c.repair.parts||"None")}</div></div>`;
      openModal("detailModal");
    }
  });

  $("#repairForm").addEventListener("submit", e=>{
    e.preventDefault();
    const id = $("#repairComplaintId").value;
    const c = DB.complaints.find(x=>x.id===id);
    c.repair = {
      date: $("#rpDate").value, technician: $("#rpTech").value.trim(), work: $("#rpWork").value.trim(),
      parts: $("#rpParts").value.trim(), cost: Number($("#rpCost").value)||0, downtimeHours: Number($("#rpDowntime").value)||0
    };
    const resultStatus = $("#rpResultStatus").value;
    c.status = resultStatus === "Working" ? "Resolved" : "In Repair";
    const eq = getEq(c.equipmentId);
    if(eq) eq.status = resultStatus;
    saveData();
    closeModal("repairModal");
    renderComplaints();
    renderEquipmentTable();
    renderDashboard();
    showToast("Repair recorded.");
  });

  /* ---------------- Reports ---------------- */
  function renderReportSelectors(){
    fillEquipmentSelect(els.reportEquipmentSelect);
    els.reportOutput.hidden = true;
  }

  els.generateEquipmentReportBtn.addEventListener("click", ()=>{
    const eq = getEq(els.reportEquipmentSelect.value);
    if(!eq) return;
    const pmHistory = DB.pmLogs.filter(p=>p.equipmentId===eq.id).sort((a,b)=> a.date.localeCompare(b.date));
    const complaintHistory = DB.complaints.filter(c=>c.equipmentId===eq.id).sort((a,b)=> a.dateReported.localeCompare(b.dateReported));
    const totalCost = complaintHistory.reduce((sum,c)=> sum + (c.repair? c.repair.cost||0 : 0), 0);

    els.reportContent.innerHTML = `
      <h2>Equipment Service Report</h2>
      <div class="report-meta">Generated ${fmtDate(todayISO())} &middot; HEMP — Hospital Equipment Maintenance Portal</div>

      <h3>Equipment information</h3>
      <div class="report-grid">
        <div><div class="rg-label">Equipment ID</div><div class="rg-value">${eq.id}</div></div>
        <div><div class="rg-label">Name</div><div class="rg-value">${escapeHTML(eq.name)}</div></div>
        <div><div class="rg-label">Type</div><div class="rg-value">${escapeHTML(eq.type)}</div></div>
        <div><div class="rg-label">Model</div><div class="rg-value">${escapeHTML(eq.model||"—")}</div></div>
        <div><div class="rg-label">Serial number</div><div class="rg-value">${escapeHTML(eq.serial||"—")}</div></div>
        <div><div class="rg-label">Department</div><div class="rg-value">${escapeHTML(eq.department)}</div></div>
        <div><div class="rg-label">Installation date</div><div class="rg-value">${fmtDate(eq.installDate)}</div></div>
        <div><div class="rg-label">Current status</div><div class="rg-value">${eq.status}</div></div>
      </div>
      <p><strong>Function &amp; working principle:</strong> ${escapeHTML(eq.function||"Not documented.")}</p>

      <h3>Preventive maintenance history (${pmHistory.length})</h3>
      ${pmHistory.length ? `<table><thead><tr><th>Date</th><th>Technician</th><th>Notes</th></tr></thead><tbody>${
        pmHistory.map(p=>`<tr><td>${fmtDate(p.date)}</td><td>${escapeHTML(p.technician)}</td><td>${escapeHTML(p.notes||"—")}</td></tr>`).join("")
      }</tbody></table>` : `<p>No PM has been performed yet. Next PM due: ${fmtDate(nextPMDate(eq))}.</p>`}

      <h3>Breakdown complaints &amp; repairs (${complaintHistory.length})</h3>
      ${complaintHistory.length ? `<table><thead><tr><th>Reported</th><th>Issue</th><th>Status</th><th>Repaired</th><th>Cost</th></tr></thead><tbody>${
        complaintHistory.map(c=>`<tr><td>${fmtDate(c.dateReported)}</td><td>${escapeHTML(c.issue)}</td><td>${c.status}</td><td>${c.repair?fmtDate(c.repair.date):"—"}</td><td>${c.repair?"₹"+c.repair.cost:"—"}</td></tr>`).join("")
      }</tbody></table><p><strong>Total recorded repair cost:</strong> ₹${totalCost.toFixed(2)}</p>` : `<p>No breakdown complaints recorded.</p>`}
    `;
    els.reportOutput.hidden = false;
    els.reportOutput.scrollIntoView({behavior:"smooth", block:"start"});
  });

  els.generateFleetReportBtn.addEventListener("click", ()=>{
    const total = DB.equipment.length;
    const byStatus = ["Working","Under Repair","Out of Service"].map(s=> ({s, n: DB.equipment.filter(e=>e.status===s).length}));
    const byType = ["ECG Machine","Ventilator","Infusion Pump","Patient Monitor","Other"].map(t=> ({t, n: DB.equipment.filter(e=>e.type===t).length})).filter(x=>x.n>0);
    const overdue = DB.equipment.filter(e=> pmUrgency(e)==="overdue");
    const openComplaints = DB.complaints.filter(c=>c.status!=="Resolved");
    const totalCost = DB.complaints.reduce((sum,c)=> sum + (c.repair? c.repair.cost||0 : 0), 0);

    els.reportContent.innerHTML = `
      <h2>Fleet Summary Report</h2>
      <div class="report-meta">Generated ${fmtDate(todayISO())} &middot; HEMP — Hospital Equipment Maintenance Portal</div>

      <h3>Fleet overview</h3>
      <div class="report-grid">
        <div><div class="rg-label">Total equipment</div><div class="rg-value">${total}</div></div>
        <div><div class="rg-label">Open complaints</div><div class="rg-value">${openComplaints.length}</div></div>
        <div><div class="rg-label">PM overdue</div><div class="rg-value">${overdue.length}</div></div>
        <div><div class="rg-label">Total repair cost recorded</div><div class="rg-value">₹${totalCost.toFixed(2)}</div></div>
      </div>

      <h3>Status breakdown</h3>
      <table><thead><tr><th>Status</th><th>Count</th></tr></thead><tbody>${
        byStatus.map(x=>`<tr><td>${x.s}</td><td>${x.n}</td></tr>`).join("")
      }</tbody></table>

      <h3>Equipment by type</h3>
      <table><thead><tr><th>Type</th><th>Count</th></tr></thead><tbody>${
        byType.map(x=>`<tr><td>${x.t}</td><td>${x.n}</td></tr>`).join("")
      }</tbody></table>

      <h3>Overdue preventive maintenance</h3>
      ${overdue.length ? `<table><thead><tr><th>Equipment</th><th>Department</th><th>Due date</th></tr></thead><tbody>${
        overdue.map(e=>`<tr><td>${escapeHTML(e.name)}</td><td>${escapeHTML(e.department)}</td><td>${fmtDate(nextPMDate(e))}</td></tr>`).join("")
      }</tbody></table>` : `<p>No overdue PM tasks.</p>`}

      <h3>Open complaints</h3>
      ${openComplaints.length ? `<table><thead><tr><th>Equipment</th><th>Reported</th><th>Issue</th><th>Priority</th></tr></thead><tbody>${
        openComplaints.map(c=>{ const eq=getEq(c.equipmentId); return `<tr><td>${eq?escapeHTML(eq.name):"—"}</td><td>${fmtDate(c.dateReported)}</td><td>${escapeHTML(c.issue)}</td><td>${c.priority}</td></tr>`; }).join("")
      }</tbody></table>` : `<p>No open complaints.</p>`}
    `;
    els.reportOutput.hidden = false;
    els.reportOutput.scrollIntoView({behavior:"smooth", block:"start"});
  });

  els.printReportBtn.addEventListener("click", ()=> window.print());

  /* ---------------- Misc ---------------- */
  els.seedBtn.addEventListener("click", ()=>{
    if(confirm("This replaces all current data with fresh demo data. Continue?")){
      seedDemoData();
      renderAll();
      showToast("Demo data restored.");
    }
  });

  function renderAll(){
    renderDashboard();
    renderEquipmentTable();
    renderPM();
    renderComplaints();
    renderReportSelectors();
  }

  function tick(){
    els.todayDate.textContent = new Date().toLocaleDateString("en-IN", { weekday:"long", day:"2-digit", month:"long", year:"numeric" });
  }

  /* ---------------- Init ---------------- */
  tick();
  renderAll();
})();