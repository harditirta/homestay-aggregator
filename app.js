import { CHANNELS, addDays, bookingNet, findConflicts, isoDate, nightsBetween, occupancy, platformRate } from "./core.js";

const STORE = "stayflow-mvp-v1";
const today = isoDate();
const money = new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR", maximumFractionDigits: 0 });
const id = () => crypto.randomUUID();
const slug = (value) => value.toLowerCase().replaceAll(".", "-").replaceAll(" ", "-");
const fmt = (date, options = { day: "numeric", month: "short" }) => new Intl.DateTimeFormat("en-MY", options).format(new Date(`${date}T00:00:00`));

function seed() {
  const properties = [
    { id: "p1", name: "Medini Skyline Suite", code: "MED-01", address: "Medini, Iskandar Puteri", capacity: 4, defaultRate: 280, status: "Active", checkIn: "15:00", checkOut: "11:00", adjustments: { Airbnb: { percent: 0, roundTo: 1 }, Agoda: { percent: 15, roundTo: 1 }, "Booking.com": { percent: 12, roundTo: 1 } } },
    { id: "p2", name: "Puteri Harbour Loft", code: "PHL-02", address: "Puteri Harbour, Johor", capacity: 3, defaultRate: 320, status: "Active", checkIn: "15:00", checkOut: "11:00", adjustments: { Airbnb: { percent: 0 }, Agoda: { percent: 14 }, "Booking.com": { percent: 12 } } },
    { id: "p3", name: "Eco Botanic Retreat", code: "EBR-03", address: "Eco Botanic, Johor", capacity: 6, defaultRate: 420, status: "Active", checkIn: "15:00", checkOut: "11:00", adjustments: { Airbnb: { percent: 0 }, Agoda: { percent: 15 }, "Booking.com": { percent: 13 } } }
  ];
  const bookings = [
    { id: "b1", propertyId: "p1", source: "Airbnb", guest: "Sarah Lim", reference: "HM4K92", checkIn: addDays(today, 0), checkOut: addDays(today, 3), guests: 2, gross: 930, commission: 140, cleaningFee: 60, taxes: 0, status: "Confirmed", payment: "Received", notes: "Late arrival", checklist: { Agoda: false, "Booking.com": true }, createdAt: new Date().toISOString() },
    { id: "b2", propertyId: "p2", source: "Booking.com", guest: "Kenji Mori", reference: "BC90217", checkIn: addDays(today, 2), checkOut: addDays(today, 5), guests: 2, gross: 1080, commission: 162, cleaningFee: 60, taxes: 0, status: "Confirmed", payment: "Pending", notes: "", checklist: { Airbnb: true, Agoda: true }, createdAt: new Date().toISOString() },
    { id: "b3", propertyId: "p3", source: "Agoda", guest: "Nur Aina", reference: "AG11208", checkIn: addDays(today, 5), checkOut: addDays(today, 7), guests: 5, gross: 920, commission: 138, cleaningFee: 80, taxes: 0, status: "Confirmed", payment: "Pending", notes: "Baby cot requested", checklist: { Airbnb: false, "Booking.com": false }, createdAt: new Date().toISOString() },
    { id: "b4", propertyId: "p1", source: "Direct", guest: "David Tan", reference: "DIR-021", checkIn: addDays(today, 8), checkOut: addDays(today, 11), guests: 3, gross: 840, commission: 0, cleaningFee: 60, taxes: 0, status: "Confirmed", payment: "Deposit", notes: "", checklist: { Airbnb: true, Agoda: true, "Booking.com": true }, createdAt: new Date().toISOString() }
  ];
  return {
    properties,
    bookings,
    rates: [
      { id: "r1", propertyId: "p1", start: today, end: addDays(today, 6), amount: 280, minimumStay: 2, note: "Base rate", checklist: { Airbnb: true, Agoda: false, "Booking.com": true } },
      { id: "r2", propertyId: "p2", start: today, end: addDays(today, 6), amount: 320, minimumStay: 2, note: "Base rate", checklist: { Airbnb: true, Agoda: true, "Booking.com": true } },
      { id: "r3", propertyId: "p3", start: today, end: addDays(today, 6), amount: 420, minimumStay: 2, note: "Weekend season", checklist: { Airbnb: false, Agoda: false, "Booking.com": false } }
    ],
    tasks: [
      { id: "t1", propertyId: "p1", bookingId: "b1", title: "Confirm Agoda calendar blocked", due: today, assignee: "Hardi", status: "Pending", priority: "High" },
      { id: "t2", propertyId: "p1", bookingId: "b1", title: "Checkout inspection & cleaning", due: addDays(today, 3), assignee: "Manager 2", status: "Pending", priority: "Normal" },
      { id: "t3", propertyId: "p2", bookingId: "b2", title: "Send check-in information", due: addDays(today, 1), assignee: "Hardi", status: "In progress", priority: "Normal" },
      { id: "t4", propertyId: "p3", bookingId: "b3", title: "Prepare baby cot", due: addDays(today, 4), assignee: "Manager 2", status: "Pending", priority: "Normal" }
    ],
    feeds: [
      { propertyId: "p1", platform: "Airbnb", status: "Healthy", lastSync: new Date().toISOString() },
      { propertyId: "p2", platform: "Booking.com", status: "Healthy", lastSync: new Date().toISOString() },
      { propertyId: "p3", platform: "Agoda", status: "Needs review", lastSync: new Date(Date.now() - 4 * 3600000).toISOString() }
    ],
    audit: [{ id: id(), action: "Workspace created with sample portfolio", user: "System", at: new Date().toISOString() }]
  };
}

let state = JSON.parse(localStorage.getItem(STORE) || "null") || seed();
let view = "dashboard";
const content = document.querySelector("#content");
const propertyName = (propertyId) => state.properties.find((p) => p.id === propertyId)?.name || "Unknown";
const save = (action) => {
  if (action) state.audit.unshift({ id: id(), action, user: "Hardi T.", at: new Date().toISOString() });
  localStorage.setItem(STORE, JSON.stringify(state));
};
const pendingBookingChecks = () => state.bookings.flatMap((booking) => Object.entries(booking.checklist || {}).filter(([, done]) => !done).map(([channel]) => ({ booking, channel })));
const pendingRateChecks = () => state.rates.flatMap((rate) => Object.entries(rate.checklist || {}).filter(([, done]) => !done).map(([channel]) => ({ rate, channel })));

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message; toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2400);
}

function render() {
  document.querySelectorAll("#nav button").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  const titles = { dashboard: "Good afternoon", calendar: "Unified bookings", rates: "Nightly rate calendar", tasks: "Operations", properties: "Your properties", reports: "Performance report" };
  document.querySelector("#page-title").textContent = titles[view];
  content.innerHTML = ({ dashboard: renderDashboard, calendar: renderCalendar, rates: renderRates, tasks: renderTasks, properties: renderProperties, reports: renderReports })[view]();
  bindViewActions();
}

function renderDashboard() {
  const active = state.bookings.filter((b) => b.status !== "Cancelled" && b.checkOut > today);
  const monthRevenue = state.bookings.filter((b) => b.status !== "Cancelled" && b.checkIn.slice(0, 7) === today.slice(0, 7)).reduce((sum, b) => sum + bookingNet(b), 0);
  const actions = pendingBookingChecks().length + pendingRateChecks().length;
  const upcoming = active.sort((a, b) => a.checkIn.localeCompare(b.checkIn)).slice(0, 5);
  return `<div class="stats">
    ${stat("Portfolio occupancy", `${Math.round(state.properties.reduce((sum,p)=>sum+occupancy(state.bookings,p.id,today,addDays(today,30)),0)/state.properties.length)}%`, "Next 30 days")}
    ${stat("Net revenue", money.format(monthRevenue), "This month")}
    ${stat("Upcoming stays", active.length, "Across 3 homes")}
    ${stat("Needs attention", actions, actions ? "Action required" : "All clear", actions ? "attention" : "ok")}
  </div><div class="dashboard-grid"><div class="panel"><div class="panel-head"><div><h2>Upcoming stays</h2><p>Your next arrivals across all properties</p></div><button class="text-btn" data-go="calendar">View calendar →</button></div><div class="booking-list">
  ${upcoming.map(bookingRow).join("") || '<div class="empty">No upcoming bookings</div>'}</div></div>
  <div class="panel"><div class="panel-head"><div><h2>Action centre</h2><p>Complete these to protect inventory</p></div><span class="badge attention">${actions} open</span></div><div class="action-list">
  ${pendingBookingChecks().slice(0,3).map(({booking,channel})=>actionCard("!",`Block ${channel}`,`${propertyName(booking.propertyId)} · ${fmt(booking.checkIn)}–${fmt(booking.checkOut)}`,`data-check-booking="${booking.id}" data-channel="${channel}"`)).join("")}
  ${pendingRateChecks().slice(0,2).map(({rate,channel})=>actionCard("RM",`Publish ${channel} rate`,`${propertyName(rate.propertyId)} · ${money.format(platformRate(rate.amount,state.properties.find(p=>p.id===rate.propertyId).adjustments[channel]))}`,`data-check-rate="${rate.id}" data-channel="${channel}"`)).join("")}
  ${actions ? "" : '<div class="empty">Everything is verified.</div>'}</div></div></div>`;
}

function stat(label, value, note, badge = "delta") { return `<div class="stat"><div class="stat-top"><span>${label}</span><span class="${badge}">${note}</span></div><strong>${value}</strong></div>`; }
function bookingRow(b) { return `<div class="booking-row"><div class="date-tile"><strong>${fmt(b.checkIn,{day:"numeric"})}</strong><small>${fmt(b.checkIn,{month:"short"})}</small></div><div><h3>${b.guest}</h3><small>${propertyName(b.propertyId)} · ${nightsBetween(b.checkIn,b.checkOut)} nights</small></div><div><span class="badge ${slug(b.source)}">${b.source}</span></div><div><strong>${money.format(b.gross)}</strong><small>${b.status}</small></div></div>`; }
function actionCard(icon,title,detail,attrs){return `<div class="action-card"><div class="action-icon">${icon}</div><div><strong>${title}</strong><p>${detail}</p><button ${attrs}>Mark verified</button></div></div>`;}

function renderCalendar() {
  const days = Array.from({length:7},(_,i)=>addDays(today,i));
  return `<div class="toolbar"><div class="filters"><select id="booking-property-filter"><option value="">All properties</option>${propertyOptions()}</select><select id="booking-source-filter"><option value="">All sources</option>${[...CHANNELS,"Direct"].map(x=>`<option>${x}</option>`).join("")}</select></div><button class="primary" data-add-booking>＋ Add booking</button></div>
  <div class="calendar-strip">${days.map(date=>`<div class="day ${date===today?"today":""}"><div class="day-head"><span>${fmt(date,{weekday:"short"})}</span><strong>${fmt(date,{day:"numeric",month:"short"})}</strong></div>${state.bookings.filter(b=>b.status!=="Cancelled"&&b.checkIn<=date&&b.checkOut>date).map(b=>`<div class="event ${slug(b.source)}" title="${b.guest}">${b.guest}<br><small>${propertyName(b.propertyId)}</small></div>`).join("")}</div>`).join("")}</div>
  <div class="panel" style="margin-top:18px"><div class="panel-head"><div><h2>All reservations</h2><p>Imported and manually entered bookings</p></div></div><div class="table-wrap"><table><thead><tr><th>Guest</th><th>Property</th><th>Stay</th><th>Source</th><th>Value</th><th>Sync status</th></tr></thead><tbody id="booking-table">${bookingTableRows(state.bookings)}</tbody></table></div></div>`;
}
function bookingTableRows(bookings){return bookings.sort((a,b)=>a.checkIn.localeCompare(b.checkIn)).map(b=>`<tr data-property="${b.propertyId}" data-source="${b.source}"><td><strong>${b.guest}</strong><br><small>${b.reference||"No reference"}</small></td><td>${propertyName(b.propertyId)}</td><td>${fmt(b.checkIn)} – ${fmt(b.checkOut)}<br><small>${nightsBetween(b.checkIn,b.checkOut)} nights</small></td><td><span class="badge ${slug(b.source)}">${b.source}</span></td><td>${money.format(b.gross)}</td><td><span class="badge ${Object.values(b.checklist||{}).every(Boolean)?"ok":"attention"}">${Object.values(b.checklist||{}).every(Boolean)?"Verified":"Action required"}</span></td></tr>`).join("");}

function renderRates() {
  return `<div class="toolbar"><div class="filters"><select id="rate-property-filter"><option value="">All properties</option>${propertyOptions()}</select><span class="badge attention">${pendingRateChecks().length} publishing actions</span></div><button class="primary" data-add-rate>＋ Set rate</button></div>
  <div class="panel"><div class="panel-head"><div><h2>Master and channel rates</h2><p>Recommended prices; OTA publishing remains manual</p></div></div><div class="table-wrap"><table><thead><tr><th>Property / dates</th><th>Master</th><th>Airbnb</th><th>Agoda</th><th>Booking.com</th><th>Minimum stay</th><th>Publishing</th></tr></thead><tbody>${state.rates.map(rateRow).join("")}</tbody></table></div></div>`;
}
function rateRow(r){const p=state.properties.find(x=>x.id===r.propertyId);const done=Object.values(r.checklist).filter(Boolean).length;return `<tr data-rate-property="${r.propertyId}"><td><strong>${p.name}</strong><br><small>${fmt(r.start)} – ${fmt(r.end)} · ${r.note||"Custom rate"}</small></td><td class="rate-amount">${money.format(r.amount)}</td>${CHANNELS.map(c=>`<td>${money.format(platformRate(r.amount,p.adjustments[c]))}<br><small>${p.adjustments[c].percent>=0?"+":""}${p.adjustments[c].percent||0}%</small></td>`).join("")}<td>${r.minimumStay} night${r.minimumStay>1?"s":""}</td><td><span class="badge ${done===3?"ok":"attention"}">${done}/3 verified</span><div class="progress"><span style="width:${done/3*100}%"></span></div></td></tr>`;}

function renderTasks(){return `<div class="toolbar"><div class="filters"><select id="task-status"><option value="">All statuses</option><option>Pending</option><option>In progress</option><option>Completed</option></select></div><span class="badge attention">${state.tasks.filter(t=>t.status!=="Completed").length} open</span></div><div class="panel"><div class="panel-head"><div><h2>Operations checklist</h2><p>Arrival, cleaning and inventory work</p></div></div><div class="table-wrap"><table><thead><tr><th>Task</th><th>Property</th><th>Due</th><th>Assigned to</th><th>Priority</th><th>Status</th><th></th></tr></thead><tbody id="task-table">${state.tasks.sort((a,b)=>a.due.localeCompare(b.due)).map(t=>`<tr data-status="${t.status}"><td><strong>${t.title}</strong></td><td>${propertyName(t.propertyId)}</td><td>${fmt(t.due)}${t.due<today&&t.status!=="Completed"?'<br><span class="badge danger">Overdue</span>':""}</td><td>${t.assignee}</td><td>${t.priority}</td><td><span class="badge ${t.status==="Completed"?"ok":"attention"}">${t.status}</span></td><td>${t.status!=="Completed"?`<button class="mini-btn" data-complete-task="${t.id}">Complete</button>`:"✓"}</td></tr>`).join("")}</tbody></table></div></div>`;}

function renderProperties(){return `<div class="property-grid">${state.properties.map((p,i)=>`<article class="panel property-card"><div class="property-art"></div><div class="property-body"><span class="badge ok">${p.status}</span><h2>${p.name}</h2><small>${p.address}</small><div class="listing-tags">${CHANNELS.map(c=>`<span class="badge ${slug(c)}">${c}</span>`).join("")}</div><div class="property-metrics"><div><strong>${money.format(p.defaultRate)}</strong><small>Base nightly rate</small></div><div><strong>${occupancy(state.bookings,p.id,today,addDays(today,30))}%</strong><small>30-day occupancy</small></div></div></div></article>`).join("")}</div><div class="panel" style="margin-top:18px"><div class="panel-head"><div><h2>Calendar feed health</h2><p>Feed URLs are treated as sensitive credentials</p></div></div><table><thead><tr><th>Property</th><th>Platform</th><th>Last checked</th><th>Status</th></tr></thead><tbody>${state.feeds.map(f=>`<tr><td>${propertyName(f.propertyId)}</td><td>${f.platform}</td><td>${new Intl.DateTimeFormat("en-MY",{hour:"numeric",minute:"2-digit"}).format(new Date(f.lastSync))}</td><td><span class="badge ${f.status==="Healthy"?"ok":"attention"}">${f.status}</span></td></tr>`).join("")}</tbody></table></div>`;}

function renderReports(){const total=state.bookings.filter(b=>b.status!=="Cancelled").reduce((s,b)=>s+bookingNet(b),0);const max=Math.max(...state.properties.map(p=>state.bookings.filter(b=>b.propertyId===p.id).reduce((s,b)=>s+bookingNet(b),0)),1);return `<div class="stats">${stat("Total net revenue",money.format(total),"Current records")}${stat("Reservations",state.bookings.length,"All sources")}${stat("Average stay",`${(state.bookings.reduce((s,b)=>s+nightsBetween(b.checkIn,b.checkOut),0)/state.bookings.length).toFixed(1)} nights`,"Portfolio")}${stat("Pending payouts",state.bookings.filter(b=>b.payment!=="Received").length,"Review")}</div><div class="report-grid"><div class="panel"><div class="panel-head"><div><h2>Revenue by property</h2><p>Expected net booking value</p></div></div>${state.properties.map(p=>{const value=state.bookings.filter(b=>b.propertyId===p.id).reduce((s,b)=>s+bookingNet(b),0);return `<div class="bar-row"><span>${p.code}</span><div class="bar"><span style="width:${value/max*100}%"></span></div><strong>${money.format(value)}</strong></div>`}).join("")}</div><div class="panel"><div class="panel-head"><div><h2>Occupancy outlook</h2><p>Next 30 nights</p></div></div>${state.properties.map(p=>{const value=occupancy(state.bookings,p.id,today,addDays(today,30));return `<div class="bar-row"><span>${p.code}</span><div class="bar"><span style="width:${value}%"></span></div><strong>${value}%</strong></div>`}).join("")}</div></div><div class="panel" style="margin-top:18px"><div class="panel-head"><div><h2>Recent activity</h2><p>Who changed what and when</p></div></div>${state.audit.slice(0,8).map(a=>`<div class="booking-row"><div class="avatar">${a.user[0]}</div><div><h3>${a.action}</h3><small>${a.user} · ${new Date(a.at).toLocaleString("en-MY")}</small></div></div>`).join("")}</div>`;}

function propertyOptions(){return state.properties.map(p=>`<option value="${p.id}">${p.name}</option>`).join("");}

function bindViewActions(){
  content.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{view=b.dataset.go;render()});
  content.querySelectorAll("[data-add-booking]").forEach(b=>b.onclick=openBooking);
  content.querySelectorAll("[data-add-rate]").forEach(b=>b.onclick=openRate);
  content.querySelectorAll("[data-check-booking]").forEach(b=>b.onclick=()=>{const booking=state.bookings.find(x=>x.id===b.dataset.checkBooking);booking.checklist[b.dataset.channel]=true;save(`Verified ${b.dataset.channel} availability for ${booking.reference}`);showToast("Availability marked verified");render();});
  content.querySelectorAll("[data-check-rate]").forEach(b=>b.onclick=()=>{const rate=state.rates.find(x=>x.id===b.dataset.checkRate);rate.checklist[b.dataset.channel]=true;save(`Verified ${b.dataset.channel} rate for ${propertyName(rate.propertyId)}`);showToast("Rate marked verified");render();});
  content.querySelectorAll("[data-complete-task]").forEach(b=>b.onclick=()=>{const task=state.tasks.find(x=>x.id===b.dataset.completeTask);task.status="Completed";save(`Completed task: ${task.title}`);showToast("Task completed");render();});
  const pf=content.querySelector("#booking-property-filter"),sf=content.querySelector("#booking-source-filter");
  if(pf&&sf){const filter=()=>content.querySelectorAll("#booking-table tr").forEach(row=>row.hidden=!!((pf.value&&row.dataset.property!==pf.value)||(sf.value&&row.dataset.source!==sf.value)));pf.onchange=sf.onchange=filter;}
  const rf=content.querySelector("#rate-property-filter");if(rf)rf.onchange=()=>content.querySelectorAll("[data-rate-property]").forEach(row=>row.hidden=!!(rf.value&&row.dataset.rateProperty!==rf.value));
  const tf=content.querySelector("#task-status");if(tf)tf.onchange=()=>content.querySelectorAll("#task-table tr").forEach(row=>row.hidden=!!(tf.value&&row.dataset.status!==tf.value));
}

function openBooking(){const form=document.querySelector("#booking-form");form.reset();form.propertyId.innerHTML=propertyOptions();form.checkIn.value=today;form.checkOut.value=addDays(today,1);document.querySelector("#booking-error").textContent="";document.querySelector("#booking-dialog").showModal();}
function openRate(){const form=document.querySelector("#rate-form");form.reset();form.propertyId.innerHTML=propertyOptions();form.start.value=today;form.end.value=addDays(today,6);form.amount.value=state.properties[0].defaultRate;document.querySelector("#rate-dialog").showModal();}

document.querySelector("#booking-form").addEventListener("submit",(event)=>{
  event.preventDefault();const data=Object.fromEntries(new FormData(event.target));
  if(data.checkOut<=data.checkIn){document.querySelector("#booking-error").textContent="Checkout must be after check-in.";return;}
  const booking={id:id(),...data,guests:Number(data.guests),gross:Number(data.gross),commission:Number(data.commission),cleaningFee:0,taxes:0,payment:"Pending",checklist:Object.fromEntries(CHANNELS.filter(c=>c!==data.source).map(c=>[c,false])),createdAt:new Date().toISOString()};
  const conflicts=findConflicts(booking,state.bookings);if(conflicts.length&&!confirm(`Conflict with ${conflicts[0].guest}. Save anyway?`))return;
  state.bookings.push(booking);state.tasks.push({id:id(),propertyId:booking.propertyId,bookingId:booking.id,title:"Prepare for guest arrival",due:addDays(booking.checkIn,-1),assignee:"Manager 2",status:"Pending",priority:"Normal"});save(`Added ${booking.source} booking for ${booking.guest}`);document.querySelector("#booking-dialog").close();showToast("Booking added · platform checks created");render();
});
document.querySelector("#rate-form").addEventListener("submit",(event)=>{event.preventDefault();const data=Object.fromEntries(new FormData(event.target));if(data.end<data.start){showToast("End date must be after start date");return;}const rate={id:id(),...data,amount:Number(data.amount),minimumStay:Number(data.minimumStay),checklist:Object.fromEntries(CHANNELS.map(c=>[c,false]))};state.rates.push(rate);save(`Set ${money.format(rate.amount)} master rate for ${propertyName(rate.propertyId)}`);document.querySelector("#rate-dialog").close();showToast("Master rate saved · 3 publishing actions created");render();});

document.querySelector("#nav").addEventListener("click",e=>{const button=e.target.closest("button[data-view]");if(!button)return;view=button.dataset.view;document.querySelector(".sidebar").classList.remove("open");render();});
document.querySelector("#mobile-menu").onclick=()=>document.querySelector(".sidebar").classList.toggle("open");
document.querySelector("#new-booking").onclick=openBooking;
document.querySelectorAll(".dialog-close").forEach((button)=>button.onclick=()=>button.closest("dialog").close());
document.querySelector("#export-btn").onclick=()=>{const lines=[["Reference","Guest","Property","Source","Check-in","Check-out","Gross","Net","Status"],...state.bookings.map(b=>[b.reference,b.guest,propertyName(b.propertyId),b.source,b.checkIn,b.checkOut,b.gross,bookingNet(b),b.status])];const csv=lines.map(row=>row.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`stayflow-bookings-${today}.csv`;a.click();URL.revokeObjectURL(a.href);showToast("Booking report exported");};
document.querySelector("#today-label").textContent=new Intl.DateTimeFormat("en-MY",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
render();
