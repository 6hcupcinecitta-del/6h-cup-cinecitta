import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, ADMIN_EMAIL } from "./config.js";

const connection = document.querySelector("#connection");
const clientReady = SUPABASE_URL.startsWith("https://") && SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_");
let supabase = null, teams = [], matches = [], session = null;

const teamName = id => teams.find(t => t.id === id)?.name || "Da definire";
const groupTeams = g => teams.filter(t => t.group_name === g);
function standings(group) {
  const rows = groupTeams(group).map(t => ({id:t.id,name:t.name,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}));
  for (const m of matches.filter(x => x.stage === "group" && x.group_name === group && x.status === "finished" && x.home_goals !== null && x.away_goals !== null)) {
    const h=rows.find(x=>x.id===m.home_team_id), a=rows.find(x=>x.id===m.away_team_id); if(!h||!a) continue;
    h.p++;a.p++;h.gf+=m.home_goals;h.ga+=m.away_goals;a.gf+=m.away_goals;a.ga+=m.home_goals;
    if(m.home_goals>m.away_goals){h.w++;h.pts+=3;a.l++} else if(m.home_goals<m.away_goals){a.w++;a.pts+=3;h.l++} else {h.d++;a.d++;h.pts++;a.pts++}
  }
  return rows.sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.name.localeCompare(b.name));
}
function table(group) {
  const rows=standings(group);
  return `<table class="standings"><thead><tr><th>#</th><th>SQUADRA</th><th>PG</th><th>DR</th><th>PT</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(r.name)}</td><td>${r.p}</td><td>${r.gf-r.ga}</td><td class="pts">${r.pts}</td></tr>`).join("")}</tbody></table>`;
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function matchCard(m) {
  const live=m.status==="live", done=m.status==="finished";
  const score=done||live ? `${m.home_goals ?? 0} - ${m.away_goals ?? 0}` : "VS";
  return `<div class="match"><span class="team">${escapeHtml(teamName(m.home_team_id))}</span><span class="score">${score}</span><span class="team">${escapeHtml(teamName(m.away_team_id))}</span><span class="scheduled">${live?'<b class="live-label">● LIVE</b>':done?'TERMINATA':'IN PROGRAMMA'}</span></div>`;
}
function render() {
  for(const g of ["A","B"]){document.querySelector(`#standings-${g}`).innerHTML=table(g);document.querySelector(`#matches-${g}`).innerHTML=matches.filter(m=>m.stage==="group"&&m.group_name===g).sort((a,b)=>a.match_number-b.match_number).map(matchCard).join("")||'<p class="muted">Partite non ancora disponibili.</p>';}
  const a=standings("A"),b=standings("B");
  const sf1=matches.find(m=>m.id==="SF1"),sf2=matches.find(m=>m.id==="SF2"),fin=matches.find(m=>m.id==="FINAL");
  const q=(m,home,away)=>m?{...m,home_team_id:m.home_team_id||home,away_team_id:m.away_team_id||away}:null;
  const sem1=q(sf1,a[0]?.id,b[1]?.id),sem2=q(sf2,b[0]?.id,a[1]?.id);
  const winner=m=>m&&m.status==="finished"&&m.home_goals!==null&&m.away_goals!==null?(m.home_goals>m.away_goals?m.home_team_id:m.away_goals>m.home_goals?m.away_team_id:null):null;
  const finalMatch=q(fin,winner(sem1),winner(sem2));
  document.querySelector("#knockouts").innerHTML=[
    ["SEMIFINALE 1",sem1],["SEMIFINALE 2",sem2],["GRAN FINALE",finalMatch]
  ].map(([title,m])=>`<article class="knockout"><h3>${title}</h3>${m?matchCard(m):'<div class="match"><span>Da definire</span><span class="score">VS</span><span>Da definire</span></div>'}</article>`).join("");
  renderEditor();
}
async function loadData(){
  const [tr,mr]=await Promise.all([supabase.from("teams").select("*"),supabase.from("matches").select("*")]);
  if(tr.error||mr.error){connection.textContent="Errore nel caricamento: controlla le policy SQL.";console.error(tr.error,mr.error);return;}
  teams=tr.data||[];matches=mr.data||[];connection.textContent="AGGIORNAMENTO LIVE ATTIVO";render();
}
function renderEditor(){
  const box=document.querySelector("#editor-box"); if(!session){box.hidden=true;return;} box.hidden=false;
  document.querySelector("#signed-in").textContent=`Accesso: ${session.user.email}`;
  const a=standings("A"),b=standings("B");
  const sf1=matches.find(m=>m.id==="SF1"),sf2=matches.find(m=>m.id==="SF2");
  const winner=m=>m&&m.status==="finished"&&m.home_goals!==null&&m.away_goals!==null?(m.home_goals>m.away_goals?m.home_team_id:m.away_goals>m.home_goals?m.away_team_id:null):null;
  const derived=matches.map(m=>m.id==="SF1"?{...m,home_team_id:m.home_team_id||a[0]?.id,away_team_id:m.away_team_id||b[1]?.id}:m.id==="SF2"?{...m,home_team_id:m.home_team_id||b[0]?.id,away_team_id:m.away_team_id||a[1]?.id}:m.id==="FINAL"?{...m,home_team_id:m.home_team_id||winner(sf1),away_team_id:m.away_team_id||winner(sf2)}:m);
  document.querySelector("#editor-list").innerHTML=derived.slice().sort((a,b)=>a.match_number-b.match_number).map(m=>{
    const label=m.stage==="group"?`Girone ${m.group_name} · ${m.id}`:m.id==="FINAL"?"Finale":m.id==="SF1"?"Semifinale 1":"Semifinale 2";
    return `<div class="edit-row" data-id="${m.id}"><span>${label}<br><small>${escapeHtml(teamName(m.home_team_id))} – ${escapeHtml(teamName(m.away_team_id))}</small></span><input aria-label="Gol squadra casa" type="number" min="0" max="99" value="${m.home_goals??""}" placeholder="0"><input aria-label="Gol squadra ospite" type="number" min="0" max="99" value="${m.away_goals??""}" placeholder="0"><select aria-label="Stato partita"><option value="scheduled" ${m.status==="scheduled"?"selected":""}>Programmata</option><option value="live" ${m.status==="live"?"selected":""}>Live</option><option value="finished" ${m.status==="finished"?"selected":""}>Terminata</option></select><button data-save="${m.id}">SALVA</button></div>`;
  }).join("");
  document.querySelectorAll("[data-save]").forEach(btn=>btn.addEventListener("click",()=>saveMatch(btn.dataset.save,btn)));
}
async function saveMatch(id,btn){
  const row=btn.closest(".edit-row"),inputs=row.querySelectorAll("input"),status=row.querySelector("select").value;
  const home=inputs[0].value===""?null:Number(inputs[0].value),away=inputs[1].value===""?null:Number(inputs[1].value);
  if((home===null)!==(away===null)){alert("Inserisci entrambi i punteggi oppure lascia entrambi vuoti.");return;}
  if(status==="finished"&&(home===null||away===null)){alert("Per terminare una partita inserisci entrambi i punteggi.");return;}
  btn.disabled=true;btn.textContent="…";
  const {error}=await supabase.from("matches").update({home_goals:home,away_goals:away,status}).eq("id",id);
  btn.disabled=false;btn.textContent="SALVA";
  if(error){alert("Non è stato possibile salvare. Verifica di aver eseguito lo script SQL per l'area organizzatori.");console.error(error);}else await loadData();
}
document.querySelector("#login-form").addEventListener("submit",async e=>{
  e.preventDefault();const email=document.querySelector("#admin-email").value.trim().toLowerCase(),msg=document.querySelector("#login-message");
  if(email!==ADMIN_EMAIL){msg.textContent="Questa email non è autorizzata.";return;}
  const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin}});
  msg.textContent=error?`Errore: ${error.message}`:"Link di accesso inviato. Controlla la posta e apri il link da questo dispositivo.";
});
document.querySelector("#logout").addEventListener("click",()=>supabase.auth.signOut());
async function start(){
  if(!clientReady){connection.textContent="Configura prima config.js con URL e publishable key Supabase.";return;}
  supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
  const {data}=await supabase.auth.getSession();session=data.session;
  if(session?.user?.email?.toLowerCase()!==ADMIN_EMAIL.toLowerCase()){if(session)await supabase.auth.signOut();session=null;}
  document.querySelector("#login-box").hidden=!!session;
  await loadData();
  supabase.channel("matches-live").on("postgres_changes",{event:"*",schema:"public",table:"matches"},loadData).subscribe();
  supabase.auth.onAuthStateChange((_event,s)=>{session=s?.user?.email?.toLowerCase()===ADMIN_EMAIL.toLowerCase()?s:null;document.querySelector("#login-box").hidden=!!session;renderEditor();});
}
start();
