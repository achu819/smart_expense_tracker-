const KEY = "smartExpenseTrackerWeb_v1";

const seed = {
  user: { name: "Demo User", currency: "₹", dark: false },
  income: [
    {id:1, date:"2026-08-01", source:"Pocket Money", amount:12000},
    {id:2, date:"2026-08-05", source:"Part-time", amount:5000}
  ],
  expenses: [
    {id:3, date:"2026-08-02", category:"Food", note:"College canteen", amount:450, method:"UPI", priority:"Essential"},
    {id:4, date:"2026-08-04", category:"Transport", note:"Bus", amount:300, method:"Cash", priority:"Essential"},
    {id:5, date:"2026-08-08", category:"Shopping", note:"Stationery", amount:800, method:"Card", priority:"Important"},
    {id:6, date:"2026-08-12", category:"Entertainment", note:"Movie", amount:500, method:"UPI", priority:"Optional"},
    {id:7, date:"2026-08-17", category:"Food", note:"Dinner", amount:650, method:"UPI", priority:"Essential"}
  ],
  budgets: [
    {id:8, category:"Food", limit:3000},
    {id:9, category:"Transport", limit:2000},
    {id:10, category:"Shopping", limit:2500},
    {id:11, category:"Entertainment", limit:1500}
  ],
  bills: [
    {id:12, name:"Mobile Recharge", amount:299, due:"2026-08-28", type:"Bill", status:"Pending"},
    {id:13, name:"Laptop EMI", amount:2200, due:"2026-09-05", type:"EMI", status:"Pending"},
    {id:14, name:"Internet", amount:699, due:"2026-09-10", type:"Bill", status:"Pending"}
  ],
  savings: [
    {id:15, name:"Emergency Fund", target:20000, saved:6500, deadline:"2026-12-31"},
    {id:16, name:"New Earphones", target:4000, saved:1800, deadline:"2026-10-15"}
  ],
  events: [],
  nextId: 100
};

let db = load();
let currentPage = "dashboard";

function load(){
  try { return JSON.parse(localStorage.getItem(KEY)) || structuredClone(seed); }
  catch { return structuredClone(seed); }
}
function save(){ localStorage.setItem(KEY, JSON.stringify(db)); }
function money(n){ return `${db.user.currency}${Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:0})}`; }
function esc(s){ return String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m])); }
function today(){ return new Date().toISOString().slice(0,10); }
function monthExpenses(){ return db.expenses.filter(x=>x.date?.slice(0,7)===today().slice(0,7)); }
function totalIncome(){ return db.income.reduce((a,x)=>a+Number(x.amount),0); }
function totalExpenses(){ return monthExpenses().reduce((a,x)=>a+Number(x.amount),0); }
function totalBudget(){ return db.budgets.reduce((a,x)=>a+Number(x.limit),0); }
function balance(){ return totalIncome()-totalExpenses(); }
function allCategories(){ return [...new Set(db.expenses.map(x=>x.category))].sort(); }
function badgeForSpend(){
  const e=totalExpenses(), b=totalBudget();
  if(!b) return ["No Budget","Set a budget to start"];
  if(e>=b) return ["Budget Breaker","Budget limit reached"];
  if(e>=b*.9) return ["Careful Spender","90% of budget used"];
  if(e>=b*.8) return ["Smart Watcher","80% of budget used"];
  return ["Money Manager","You're within budget"];
}
function healthScore(){
  const b=totalBudget()||1, e=totalExpenses();
  const budget=Math.max(0,30-Math.min(30,e/b*30));
  const savings=totalIncome()?Math.min(25,(balance()/totalIncome())*25):0;
  const bills=Math.max(0,20-db.bills.filter(x=>x.status==="Pending").length*3);
  const trend=e<b?.15:0;
  const goals=db.savings.length?Math.min(10,db.savings.reduce((a,x)=>a+(x.saved/x.target)*10,0)/db.savings.length):0;
  return Math.round(Math.max(0,Math.min(100,budget+savings+bills+trend+goals)));
}
function daysUntil(date){
  return Math.ceil((new Date(date+"T00:00:00")-new Date(today()+"T00:00:00"))/86400000);
}
function toast(msg){
  const el=document.getElementById("toast"); el.textContent=msg; el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),2200);
}

const nav = [
 ["dashboard","⌂","Dashboard"],["income","↗","Income"],["expenses","↘","Expenses"],
 ["budget","◫","Budget"],["bills","◷","Bills & EMI"],["savings","♡","Savings"],
 ["analytics","◔","Analytics"],["health","✦","Financial Health"],["simulator","⌁","Can I Afford?"],
 ["calendar","▦","Calendar"],["events","◆","Event Budget"],["achievements","★","Achievements"],["settings","⚙","Settings"]
];

function render(){
  document.body.classList.toggle("dark",db.user.dark);
  document.getElementById("app").innerHTML = `
  <div class="shell">
    <aside class="sidebar">
      <div class="brand"><div class="logo">₹</div><div><b>Smart Expense</b><span>Financial Manager</span></div></div>
      <nav>${nav.map(n=>`<button class="${currentPage===n[0]?'active':''}" onclick="go('${n[0]}')"><i>${n[1]}</i>${n[2]}</button>`).join("")}</nav>
      <div class="side-bottom">
        <div class="mini-health"><span>Financial Health</span><strong>${healthScore()}/100</strong><div class="progress"><em style="width:${healthScore()}%"></em></div></div>
        <button class="profile" onclick="go('settings')"><span class="avatar">${esc((db.user.name||"D")[0].toUpperCase())}</span><span><b>${esc(db.user.name)}</b><small>Personal account</small></span>⚙</button>
      </div>
    </aside>
    <main class="main">
      <header class="topbar">
        <div><span class="eyebrow">SMART PERSONAL EXPENSE TRACKER</span><h1>${nav.find(x=>x[0]===currentPage)?.[2]||"Dashboard"}</h1></div>
        <div class="top-actions"><button class="icon-btn" onclick="toggleTheme()" title="Theme">☾</button><button class="primary" onclick="openQuickAdd()">＋ Add transaction</button></div>
      </header>
      <section class="content">${page()}</section>
    </main>
  </div>
  <div id="toast" class="toast"></div>
  <div id="modal"></div>`;
}

function go(p){ currentPage=p; render(); }

function page(){
 switch(currentPage){
  case "dashboard": return dashboard();
  case "income": return incomePage();
  case "expenses": return expensePage();
  case "budget": return budgetPage();
  case "bills": return billsPage();
  case "savings": return savingsPage();
  case "analytics": return analyticsPage();
  case "health": return healthPage();
  case "simulator": return simulatorPage();
  case "calendar": return calendarPage();
  case "events": return eventsPage();
  case "achievements": return achievementsPage();
  case "settings": return settingsPage();
  default: return dashboard();
 }
}

function dashboard(){
 const e=totalExpenses(), i=totalIncome(), b=totalBudget(), bal=balance(), pct=b?Math.min(100,e/b*100):0;
 const [badge,msg]=badgeForSpend();
 const upcoming=[...db.bills].filter(x=>x.status==="Pending").sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4);
 return `
 <div class="hero">
   <div><span class="pill">August 2026 • ${badge}</span><h2>Good to see you, ${esc(db.user.name.split(" ")[0])} 👋</h2><p>Keep an eye on your spending and stay ahead of your goals.</p></div>
   <div class="hero-score"><span>Health score</span><strong>${healthScore()}</strong><small>/100</small></div>
 </div>
 <div class="stats">
   ${stat("Total Income",money(i),"↗","positive")}
   ${stat("Total Expenses",money(e),"↘","negative")}
   ${stat("Balance",money(bal),bal>=0?"↑":"↓",bal>=0?"positive":"negative")}
   ${stat("Remaining Budget",money(Math.max(0,b-e)),"◫","accent")}
 </div>
 <div class="grid two">
   <div class="card budget-card"><div class="card-head"><div><span class="label">Monthly spending</span><h3>${money(e)} <small>of ${money(b)}</small></h3></div><span class="ring">${Math.round(pct)}%</span></div>
    <div class="progress big"><em style="width:${pct}%"></em></div><div class="between"><span>${pct<80?"You're on track":"Watch your spending"}</span><b>${money(Math.max(0,b-e))} left</b></div>
   </div>
   <div class="card"><div class="card-head"><div><span class="label">Recommended daily spending</span><h3>${money(Math.max(0,(b-e)/Math.max(1,new Date().getDate())))} <small>/ day</small></h3></div><span class="soft-icon">⌁</span></div>
    <p class="muted">Based on your remaining budget and the days already elapsed this month.</p>
   </div>
 </div>
 <div class="grid two">
  <div class="card"><div class="card-head"><h3>Spending by category</h3><button class="text-btn" onclick="go('analytics')">View analytics →</button></div>${categoryBars()}</div>
  <div class="card"><div class="card-head"><h3>Upcoming payments</h3><button class="text-btn" onclick="go('bills')">View all →</button></div>${upcoming.length?upcoming.map(billRow).join(""):`<div class="empty">No upcoming bills 🎉</div>`}</div>
 </div>
 <div class="card"><div class="card-head"><h3>Recent transactions</h3><button class="text-btn" onclick="go('expenses')">View all →</button></div>${transactionTable(monthExpenses().slice().reverse().slice(0,5))}</div>`;
}
function stat(title,val,icon,cls){return `<div class="stat card"><span class="label">${title}</span><div><strong>${val}</strong><span class="stat-icon ${cls}">${icon}</span></div><small>${title==="Balance"?"Income minus expenses":"This month"}</small></div>`}

function categoryBars(){
 const arr=allCategories().map(c=>[c,monthExpenses().filter(x=>x.category===c).reduce((a,x)=>a+Number(x.amount),0)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 if(!arr.length)return `<div class="empty">Add expenses to see your category breakdown.</div>`;
 const max=Math.max(...arr.map(x=>x[1]));
 return arr.slice(0,6).map(([c,v])=>`<div class="bar-row"><div><span>${esc(c)}</span><b>${money(v)}</b></div><div class="bar"><i style="width:${v/max*100}%"></i></div></div>`).join("");
}
function transactionTable(rows){
 if(!rows.length)return `<div class="empty">No transactions yet.</div>`;
 return `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Category</th><th>Note</th><th>Method</th><th>Amount</th><th></th></tr></thead><tbody>${rows.map(x=>`<tr><td>${x.date}</td><td><span class="tag">${esc(x.category)}</span></td><td>${esc(x.note||"—")}</td><td>${esc(x.method||"—")}</td><td class="amount negative-text">−${money(x.amount)}</td><td><button class="dots" onclick="deleteItem('expenses',${x.id})">⋮</button></td></tr>`).join("")}</tbody></table></div>`;
}
function billRow(x){const d=daysUntil(x.due);return `<div class="list-row"><span class="date-box">${new Date(x.due+"T00:00:00").getDate()}</span><div class="grow"><b>${esc(x.name)}</b><small>${esc(x.type)} • ${d<0?"Overdue":d===0?"Due today":"Due in "+d+" days"}</small></div><strong>${money(x.amount)}</strong><button class="check" onclick="markBill(${x.id})">${x.status==="Paid"?"✓":"○"}</button></div>`}

function incomePage(){
 return `<div class="page-intro"><div><p class="muted">Track every source of money coming in.</p></div><button class="primary" onclick="openIncome()">＋ Add income</button></div>
 <div class="stats">${stat("This month",money(totalIncome()),"↗","positive")}${stat("Income entries",db.income.length,"#","accent")}</div>
 <div class="card"><div class="card-head"><h3>Income history</h3></div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Source</th><th>Amount</th><th></th></tr></thead><tbody>${db.income.slice().reverse().map(x=>`<tr><td>${x.date}</td><td>${esc(x.source)}</td><td class="amount positive-text">+${money(x.amount)}</td><td><button class="danger-link" onclick="deleteItem('income',${x.id})">Delete</button></td></tr>`).join("")}</tbody></table></div></div>`;
}
function expensePage(){
 return `<div class="page-intro"><div><p class="muted">Categorize, search and understand your spending.</p></div><button class="primary" onclick="openExpense()">＋ Add expense</button></div>
 <div class="card filters"><input id="expenseSearch" placeholder="Search expenses..." oninput="filterExpenses()"><select id="catFilter" onchange="filterExpenses()"><option value="">All categories</option>${allCategories().map(c=>`<option>${esc(c)}</option>`).join("")}</select></div>
 <div class="card" id="expenseTable">${transactionTable(db.expenses.slice().reverse())}</div>`;
}
function filterExpenses(){
 const q=document.getElementById("expenseSearch").value.toLowerCase(), c=document.getElementById("catFilter").value;
 const rows=db.expenses.slice().reverse().filter(x=>(x.note+x.category+x.method).toLowerCase().includes(q)&&(!c||x.category===c));
 document.getElementById("expenseTable").innerHTML=transactionTable(rows);
}
function budgetPage(){
 const total=totalBudget(), used=totalExpenses();
 return `<div class="page-intro"><div><p class="muted">Set category limits and get alerts at 80%, 90% and 100%.</p></div><button class="primary" onclick="openBudget()">＋ Add budget</button></div>
 <div class="grid cards-4">${db.budgets.map(x=>{let spent=monthExpenses().filter(e=>e.category===x.category).reduce((a,e)=>a+Number(e.amount),0),p=Math.min(100,spent/x.limit*100);return `<div class="card budget-tile"><span class="label">${esc(x.category)}</span><h3>${money(spent)} <small>/ ${money(x.limit)}</small></h3><div class="progress"><em style="width:${p}%"></em></div><div class="between"><span>${Math.round(p)}% used</span><button class="danger-link" onclick="deleteItem('budgets',${x.id})">Remove</button></div>${p>=100?'<div class="alert danger">🔴 Limit reached</div>':p>=90?'<div class="alert warn">🟠 90% reached</div>':p>=80?'<div class="alert">🟡 80% reached</div>':''}</div>`}).join("")}</div>
 <div class="card"><div class="card-head"><h3>Budget summary</h3></div><div class="summary-line"><span>Total budget</span><b>${money(total)}</b></div><div class="summary-line"><span>Spent</span><b>${money(used)}</b></div><div class="summary-line"><span>Remaining</span><b>${money(Math.max(0,total-used))}</b></div></div>`;
}
function billsPage(){
 return `<div class="page-intro"><div><p class="muted">Never miss a recurring bill or EMI.</p></div><button class="primary" onclick="openBill()">＋ Add bill / EMI</button></div>
 <div class="grid two"><div class="card"><div class="card-head"><h3>Upcoming</h3></div>${db.bills.sort((a,b)=>a.due.localeCompare(b.due)).map(billRow).join("")||`<div class="empty">No bills added.</div>`}</div>
 <div class="card"><div class="card-head"><h3>EMI stress indicator</h3><span class="soft-icon">%</span></div>${(()=>{let emi=db.bills.filter(x=>x.type==="EMI").reduce((a,x)=>a+Number(x.amount),0),p=totalIncome()?emi/totalIncome()*100:0;return `<h2>${p.toFixed(1)}%</h2><div class="progress big"><em style="width:${Math.min(100,p*3)}%"></em></div><p class="muted">Estimated EMI payments as a share of monthly income.</p>`})()}</div></div>`;
}
function savingsPage(){
 return `<div class="page-intro"><div><p class="muted">Build savings goals and track your progress.</p></div><button class="primary" onclick="openSavings()">＋ Add savings goal</button></div>
 <div class="grid two">${db.savings.map(x=>{let p=Math.min(100,x.saved/x.target*100);let need=Math.max(0,x.target-x.saved);return `<div class="card"><div class="card-head"><div><span class="label">Savings goal</span><h3>${esc(x.name)}</h3></div><span class="ring">${Math.round(p)}%</span></div><div class="progress big"><em style="width:${p}%"></em></div><div class="between"><span>${money(x.saved)} saved</span><b>${money(x.target)}</b></div><p class="muted">${money(need)} remaining • Deadline ${x.deadline}</p><button class="secondary full" onclick="contribute(${x.id})">＋ Add contribution</button></div>`}).join("")||`<div class="card empty">Create your first savings goal.</div>`}</div>`;
}
function analyticsPage(){
 const e=totalExpenses(), methods={}; db.expenses.forEach(x=>methods[x.method]=(methods[x.method]||0)+Number(x.amount));
 const cats=allCategories().map(c=>[c,monthExpenses().filter(x=>x.category===c).reduce((a,x)=>a+Number(x.amount),0)]).filter(x=>x[1]);
 return `<div class="grid two"><div class="card"><div class="card-head"><h3>Category analysis</h3></div>${categoryBars()}</div><div class="card"><div class="card-head"><h3>Payment methods</h3></div>${Object.entries(methods).map(([k,v])=>`<div class="summary-line"><span>${esc(k)}</span><b>${money(v)} <small>${e?(v/e*100).toFixed(0):0}%</small></b></div>`).join("")}</div></div>
 <div class="card"><div class="card-head"><h3>Priority breakdown</h3></div>${["Essential","Important","Optional"].map(p=>{let v=monthExpenses().filter(x=>x.priority===p).reduce((a,x)=>a+Number(x.amount),0);return `<div class="bar-row"><div><span>${p}</span><b>${money(v)}</b></div><div class="bar"><i style="width:${e?v/e*100:0}%"></i></div></div>`}).join("")}</div>`;
}
function healthPage(){
 const s=healthScore(), advice=s>=80?"Excellent! Keep your current habits and continue building savings.":s>=60?"You're doing well. Watch discretionary spending and upcoming bills.":"Focus on your budget, savings and upcoming payments this month.";
 return `<div class="health-hero card"><div class="health-circle"><strong>${s}</strong><span>/100</span></div><div><span class="pill">Financial Health</span><h2>${s>=80?"Excellent":s>=60?"Good":"Needs attention"}</h2><p>${advice}</p></div></div>
 <div class="grid cards-4">${[['Budget Adherence',30],['Savings',25],['Bills',20],['Trend',15]].map(([n,max])=>`<div class="card"><span class="label">${n}</span><h2>${Math.round(max*s/100)}<small>/${max}</small></h2><div class="progress"><em style="width:${s}%"></em></div></div>`).join("")}</div>`;
}
function simulatorPage(){
 return `<div class="grid two"><div class="card"><span class="label">WHAT-IF SIMULATOR</span><h2>Can I afford this?</h2><p class="muted">Check how a purchase would affect your remaining budget.</p><label>Purchase amount<input id="simAmount" type="number" placeholder="e.g. 1500" oninput="runSim()"></label><label>Purchase category<select id="simCat" onchange="runSim()">${allCategories().map(c=>`<option>${esc(c)}</option>`).join("")}<option>Other</option></select></label><div id="simResult" class="sim-result">Enter an amount to see the impact.</div></div>
 <div class="card"><h3>Current position</h3><div class="summary-line"><span>Monthly income</span><b>${money(totalIncome())}</b></div><div class="summary-line"><span>Spent</span><b>${money(totalExpenses())}</b></div><div class="summary-line"><span>Budget left</span><b>${money(Math.max(0,totalBudget()-totalExpenses()))}</b></div><div class="summary-line"><span>Account balance</span><b>${money(balance())}</b></div></div></div>`;
}
function runSim(){const a=Number(document.getElementById("simAmount").value||0), left=totalBudget()-totalExpenses()-a, bal=balance()-a;document.getElementById("simResult").innerHTML=a?`${left>=0?'<b>✓ Looks affordable</b>':'<b>⚠ This would exceed your budget</b>'}<span>Budget after purchase: ${money(left)}</span><span>Balance after purchase: ${money(bal)}</span>`:"Enter an amount to see the impact."}
function calendarPage(){
 const items=[...db.income.map(x=>({...x,label:x.source,type:"Income",sign:"+"})),...db.expenses.map(x=>({...x,label:x.note||x.category,type:"Expense",sign:"−"})),...db.bills.map(x=>({...x,label:x.name,type:x.type,sign:""}))].sort((a,b)=>a.date?.localeCompare(b.date||"")||a.due?.localeCompare(b.due||""));
 return `<div class="card"><div class="card-head"><h3>Financial calendar</h3><span class="pill">${items.length} entries</span></div>${items.map(x=>`<div class="calendar-row"><span>${x.date||x.due}</span><span class="tag">${esc(x.type)}</span><div class="grow"><b>${esc(x.label)}</b></div><strong class="${x.sign==="+"?"positive-text":x.sign==="−"?"negative-text":""}">${x.sign}${x.amount?money(x.amount):money(x.amount)}</strong></div>`).join("")}</div>`;
}
function eventsPage(){
 return `<div class="page-intro"><div><p class="muted">Create isolated budgets for trips, festivals, birthdays or college events.</p></div><button class="primary" onclick="openEvent()">＋ New event budget</button></div>
 <div class="grid two">${db.events.map(x=>{let p=x.budget?x.spent/x.budget*100:0;return `<div class="card"><div class="card-head"><h3>${esc(x.name)}</h3><button class="danger-link" onclick="deleteItem('events',${x.id})">Delete</button></div><div class="summary-line"><span>Budget</span><b>${money(x.budget)}</b></div><div class="summary-line"><span>Spent</span><b>${money(x.spent)}</b></div><div class="progress"><em style="width:${Math.min(100,p)}%"></em></div><small>${Math.round(p)}% used</small></div>`}).join("")||`<div class="card empty">No event budgets yet.</div>`}</div>`;
}
function achievementsPage(){
 const achievements=[
  ["First Step","Add your first expense",db.expenses.length>=1],
  ["Budget Builder","Create a budget",db.budgets.length>=1],
  ["Bill Watcher","Add a bill or EMI",db.bills.length>=1],
  ["Saver","Create a savings goal",db.savings.length>=1],
  ["Track Star","Record 5 expenses",db.expenses.length>=5],
  ["Budget Guardian","Stay under your total budget",totalExpenses()<=totalBudget()&&totalBudget()>0]
 ];
 return `<div class="hero"><div><span class="pill">GAMIFICATION</span><h2>Your progress</h2><p>Small consistent actions add up.</p></div><div class="hero-score"><strong>${achievements.filter(x=>x[2]).length}</strong><span> / ${achievements.length} badges</span></div></div>
 <div class="grid cards-3">${achievements.map(x=>`<div class="card achievement ${x[2]?'unlocked':''}"><div class="badge">${x[2]?'★':'☆'}</div><h3>${x[0]}</h3><p>${x[1]}</p><span class="pill">${x[2]?'Unlocked':'Locked'}</span></div>`).join("")}</div>`;
}
function settingsPage(){
 return `<div class="grid two"><div class="card"><h3>Profile</h3><label>Display name<input id="userName" value="${esc(db.user.name)}"></label><label>Currency<select id="currency"><option ${db.user.currency==="₹"?"selected":""}>₹</option><option ${db.user.currency==="$"?"selected":""}>$</option><option ${db.user.currency==="€"?"selected":""}>€</option><option ${db.user.currency==="£"?"selected":""}>£</option></select></label><button class="primary" onclick="saveSettings()">Save changes</button></div>
 <div class="card"><h3>Preferences</h3><div class="setting-row"><div><b>Dark mode</b><small>Switch the app appearance</small></div><button class="switch ${db.user.dark?'on':''}" onclick="toggleTheme()"><i></i></button></div><div class="setting-row"><div><b>Demo data</b><small>Reset this browser to sample data</small></div><button class="secondary" onclick="resetData()">Reset</button></div></div></div>
 <div class="card"><h3>About this web version</h3><p class="muted">This web app is based on the feature set of your Java Smart Personal Expense Tracker. Data is stored locally in this browser, so it works without a backend and is easy to deploy as a static website.</p></div>`;
}

function openQuickAdd(){openExpense();}
function modal(title,body){document.getElementById("modal").innerHTML=`<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal"><div class="card-head"><h3>${title}</h3><button class="dots" onclick="closeModal()">×</button></div>${body}</div></div>`}
function closeModal(){document.getElementById("modal").innerHTML=""}
function formActions(){return `<div class="form-actions"><button class="secondary" onclick="closeModal()">Cancel</button><button class="primary" type="submit">Save</button></div>`}
function openExpense(){modal("Add expense",`<form onsubmit="addExpense(event)"><label>Date<input id="fDate" type="date" value="${today()}" required></label><label>Category<select id="fCat"><option>Food</option><option>Transport</option><option>Shopping</option><option>Entertainment</option><option>Education</option><option>Health</option><option>Utilities</option><option>Other</option></select></label><label>Note<input id="fNote" placeholder="What did you spend on?"></label><label>Amount<input id="fAmount" type="number" min="1" step="0.01" required></label><div class="form-grid"><label>Payment method<select id="fMethod"><option>UPI</option><option>Cash</option><option>Card</option><option>Bank Transfer</option></select></label><label>Priority<select id="fPriority"><option>Essential</option><option>Important</option><option>Optional</option></select></label></div>${formActions()}</form>`)}
function addExpense(e){e.preventDefault();db.expenses.push({id:db.nextId++,date:fDate.value,category:fCat.value,note:fNote.value,amount:Number(fAmount.value),method:fMethod.value,priority:fPriority.value});save();closeModal();render();toast("Expense added ✓")}
function openIncome(){modal("Add income",`<form onsubmit="addIncome(event)"><label>Date<input id="iDate" type="date" value="${today()}" required></label><label>Source<input id="iSource" placeholder="Salary, pocket money..." required></label><label>Amount<input id="iAmount" type="number" min="1" step=".01" required></label>${formActions()}</form>`)}
function addIncome(e){e.preventDefault();db.income.push({id:db.nextId++,date:iDate.value,source:iSource.value,amount:Number(iAmount.value)});save();closeModal();render();toast("Income added ✓")}
function openBudget(){modal("Create budget",`<form onsubmit="addBudget(event)"><label>Category<select id="bCat">${["Food","Transport","Shopping","Entertainment","Education","Health","Utilities","Other"].map(x=>`<option>${x}</option>`).join("")}</select></label><label>Monthly limit<input id="bAmount" type="number" min="1" required></label>${formActions()}</form>`)}
function addBudget(e){e.preventDefault();db.budgets.push({id:db.nextId++,category:bCat.value,limit:Number(bAmount.value)});save();closeModal();render();toast("Budget created ✓")}
function openBill(){modal("Add bill / EMI",`<form onsubmit="addBill(event)"><label>Name<input id="billName" required placeholder="Electricity, EMI..."></label><div class="form-grid"><label>Amount<input id="billAmount" type="number" min="1" required></label><label>Due date<input id="billDue" type="date" required></label></div><label>Type<select id="billType"><option>Bill</option><option>EMI</option><option>Subscription</option></select></label>${formActions()}</form>`)}
function addBill(e){e.preventDefault();db.bills.push({id:db.nextId++,name:billName.value,amount:Number(billAmount.value),due:billDue.value,type:billType.value,status:"Pending"});save();closeModal();render();toast("Payment reminder added ✓")}
function openSavings(){modal("New savings goal",`<form onsubmit="addSavings(event)"><label>Goal name<input id="sName" required placeholder="Emergency fund"></label><div class="form-grid"><label>Target amount<input id="sTarget" type="number" min="1" required></label><label>Already saved<input id="sSaved" type="number" min="0" value="0"></label></div><label>Deadline<input id="sDeadline" type="date" required></label>${formActions()}</form>`)}
function addSavings(e){e.preventDefault();db.savings.push({id:db.nextId++,name:sName.value,target:Number(sTarget.value),saved:Number(sSaved.value),deadline:sDeadline.value});save();closeModal();render();toast("Savings goal created ✓")}
function contribute(id){const x=db.savings.find(x=>x.id===id);modal("Add contribution",`<form onsubmit="addContribution(event,${id})"><p class="muted">${esc(x.name)} • ${money(x.saved)} of ${money(x.target)}</p><label>Contribution amount<input id="contrib" type="number" min="1" required></label>${formActions()}</form>`)}
function addContribution(e,id){e.preventDefault();const x=db.savings.find(x=>x.id===id);x.saved=Math.min(x.target,x.saved+Number(contrib.value));save();closeModal();render();toast("Savings updated ✓")}
function openEvent(){modal("New event budget",`<form onsubmit="addEvent(event)"><label>Event name<input id="eName" required placeholder="Onam, trip, hackathon..."></label><label>Budget<input id="eBudget" type="number" min="1" required></label>${formActions()}</form>`)}
function addEvent(e){e.preventDefault();db.events.push({id:db.nextId++,name:eName.value,budget:Number(eBudget.value),spent:0});save();closeModal();render();toast("Event budget created ✓")}
function deleteItem(type,id){if(!confirm("Delete this item?"))return;db[type]=db[type].filter(x=>x.id!==id);save();render();toast("Deleted")}
function markBill(id){const x=db.bills.find(x=>x.id===id);x.status=x.status==="Paid"?"Pending":"Paid";save();render();toast(x.status==="Paid"?"Marked as paid ✓":"Marked as pending")}
function toggleTheme(){db.user.dark=!db.user.dark;save();render();}
function saveSettings(){db.user.name=document.getElementById("userName").value.trim()||"Demo User";db.user.currency=document.getElementById("currency").value;save();render();toast("Settings saved ✓")}
function resetData(){if(confirm("Reset all web-app data to the demo data?")){db=structuredClone(seed);save();render();toast("Demo data restored")}}

render();
