var KEY="habits-v2",V=4;
var DN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],ORDER=[1,2,3,4,5,6,0],LET=["S","M","T","W","T","F","S"],PRE=[15,30,45,60],RANGES=[7,30,90];
var $=function(i){return document.getElementById(i)};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function cap(s){s=String(s||"").trim();return s.charAt(0).toUpperCase()+s.slice(1)}
function uid(){return "h"+Date.now().toString(36)+Math.floor(Math.random()*1e3)}
function clone(o){return JSON.parse(JSON.stringify(o))}
function avg(a){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:0}
function pct(a,b){return b?Math.round(a/b*100):0}
var DEF={v:V,tlen:30,focusGoal:60,sound:true,keys:true,lastBackup:"",name:"",anchor:"After my morning routine",onboarded:false,dates:[],reviews:{},habits:[
{id:"read",name:"Read for 15 minutes",min:"Read one page",days:[0,1,2,3,4,5,6],core:true},
{id:"move",name:"Move your body",min:"Walk for five minutes",days:[1,3,5,6],core:false},
{id:"learn",name:"Learn something new",min:"Watch one short lesson",days:[2,4],core:false}],log:{}};
function norm(p){
  var s=Object.assign(clone(DEF),p&&typeof p==="object"?p:{});
  s.habits=(Array.isArray(s.habits)?s.habits:[]).filter(function(h){return h&&typeof h==="object"}).map(function(h){return{id:String(h.id||uid()),name:cap(h.name)||"Untitled habit",min:cap(h.min),days:(Array.isArray(h.days)?h.days:[]).filter(function(d){return d>=0&&d<=6}),core:!!h.core,from:h.from||"",end:h.end||""}});
  s.log=s.log&&typeof s.log==="object"&&!Array.isArray(s.log)?s.log:{};
  Object.keys(s.log).forEach(function(k){if(!s.log[k]||typeof s.log[k]!=="object")delete s.log[k]});
  s.dates=(Array.isArray(s.dates)?s.dates:[]).filter(function(d){return d&&typeof d==="object"}).map(function(d){return{name:cap(d.name)||"Untitled date",date:/^\d{4}-\d\d-\d\d$/.test(d.date)?d.date:""}});
  s.reviews=s.reviews&&typeof s.reviews==="object"?s.reviews:{};
  s.tlen=Math.max(1,Math.min(240,Math.round(+s.tlen)||30));s.sound=s.sound!==false;s.keys=s.keys!==false;
  s.focusGoal=Math.max(5,Math.min(480,Math.round(+s.focusGoal)||60));
  s.name=cap(String(s.name||"")).slice(0,40);s.anchor=cap(String(s.anchor||"")).slice(0,80);
  s.onboarded=p&&typeof p==="object"&&p.onboarded===undefined?!!(p.habits||p.log):!!s.onboarded;
  s.v=V;delete s.skin;return s;
}
function load(){try{var raw=localStorage.getItem(KEY);if(raw)return norm(JSON.parse(raw))}catch(e){}return norm()}
var S=load();
/* Cloud sync is optional. It turns on when config.js defines window.DAILY_FIREBASE_CONFIG. */
var FIREBASE=window.DAILY_FIREBASE_CONFIG||null;
var Y={on:!!FIREBASE,st:FIREBASE?"out":"off",uid:null,saved:null,user:"",msg:"",synced:{},sm:0,busy:false,again:false,fb:null,fbP:null,unsub:null,last:0,refetch:false,dn:""};
try{var ys=JSON.parse(localStorage.getItem("habits-sync-v1")||"null");if(ys){Y.saved=ys.uid||null;Y.synced=ys.synced||{};Y.sm=ys.sm||0}}catch(e){}
function ysave(){try{localStorage.setItem("habits-sync-v1",JSON.stringify({uid:Y.uid||Y.saved,synced:Y.synced,sm:Y.sm}))}catch(e){}}
function canon(o){if(Array.isArray(o))return "["+o.map(canon).join(",")+"]";if(o&&typeof o==="object")return "{"+Object.keys(o).filter(function(k){return k!=="_u"&&k!=="_c"}).sort().map(function(k){return JSON.stringify(k)+":"+canon(o[k])}).join(",")+"}";var j=JSON.stringify(o);return j===undefined?"null":j}
function hs(s){var x=5381;for(var i=0;i<s.length;i++)x=((x<<5)+x+s.charCodeAt(i))|0;return x}
function metaObj(){return{v:V,habits:S.habits,dates:S.dates,reviews:S.reviews,tlen:S.tlen,sound:S.sound,keys:S.keys,lastBackup:S.lastBackup,epoch:S.epoch||0,name:S.name,anchor:S.anchor,onboarded:!!S.onboarded,focusGoal:S.focusGoal}}
function touch(){var n=Date.now();Object.keys(S.log).forEach(function(k){var e=S.log[k],c=hs(canon(e));if(e._c!==c){e._c=c;e._u=n}});var m=hs(canon(metaObj()));if(S._mc!==m){S._mc=m;S._mu=n}}
var pushT;function schedulePush(){if(!Y.on||!Y.uid)return;clearTimeout(pushT);pushT=setTimeout(push,300)}
function flush(){touch();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){$("warn").hidden=false}schedulePush()}
var svT;function save(){clearTimeout(svT);flush()}function saveSoon(){clearTimeout(svT);svT=setTimeout(flush,400)}
try{localStorage.setItem("__t","1");localStorage.removeItem("__t")}catch(e){$("warn").hidden=false}

function dk(d){var m=d.getMonth()+1,x=d.getDate();return d.getFullYear()+"-"+(m<10?"0":"")+m+"-"+(x<10?"0":"")+x}
function parse(k){var a=k.split("-");return new Date(+a[0],+a[1]-1,+a[2])}
function add(d,n){var e=new Date(d);e.setDate(e.getDate()+n);return e}
function mshort(d){return d.toLocaleString("en",{month:"short"})}
function fmtMin(m){return m<60?m+" min":(m/60).toFixed(1)+" h"}
var today=new Date();today.setHours(0,0,0,0);
var sel=dk(today),tab="today",view=new Date(today.getFullYear(),today.getMonth(),1),R=30,ST=0;
function rec(k){var r=S.log[k]||(S.log[k]={});if(!r.done)r.done=[];return r}
function on(h,k){return(!h.from||k>=h.from)&&(!h.end||k<h.end)}
function info(k){
  var r=S.log[k]||{},dn=r.done||[],d=parse(k).getDay();
  var sc=r.rest?[]:S.habits.filter(function(h){return h.days.indexOf(d)>-1&&on(h,k)}),ds=sc.filter(function(h){return dn.indexOf(h.id)>-1}),co=sc.filter(function(h){return h.core});
  var kept=sc.length>0&&(co.length?co.every(function(h){return dn.indexOf(h.id)>-1}):ds.length>0);
  return{sc:sc,ds:ds,r:r,kept:kept,full:sc.length>0&&ds.length===sc.length}
}
function streak(){var d=new Date(today);if(!info(dk(d)).kept)d=add(d,-1);var c=0;for(var i=0;i<800;i++){var f=info(dk(d));if(f.sc.length){if(!f.kept)break;c++}d=add(d,-1)}return c}
function best(){var ks=Object.keys(S.log).sort();if(!ks.length)return 0;var d=parse(ks[0]),b=0,c=0;while(d<=today){var f=info(dk(d));if(f.sc.length){if(f.kept){c++;if(c>b)b=c}else c=0}d=add(d,1)}return b}
function hstreak(h,k){var d=parse(k),c=0,first=true;for(var i=0;i<400;i++){if(h.days.indexOf(d.getDay())>-1&&on(h,dk(d))){var r=S.log[dk(d)]||{};if(!r.rest){var ok=(r.done||[]).indexOf(h.id)>-1;if(ok)c++;else if(!first)break;first=false}}d=add(d,-1)}return c}
function hbest(h){var ks=Object.keys(S.log).sort();if(!ks.length)return 0;var d=parse(ks[0]),b=0,c=0;while(d<=today){if(h.days.indexOf(d.getDay())>-1&&on(h,dk(d))){var r=S.log[dk(d)]||{};if(!r.rest){if((r.done||[]).indexOf(h.id)>-1){c++;if(c>b)b=c}else if(d<today)c=0}}d=add(d,1)}return b}
function hrate(h,keys){var sc=0,ds=0,foc=0;keys.forEach(function(k){var r=S.log[k]||{};foc+=(r.fb||{})[h.id]||0;if(r.rest||!on(h,k)||h.days.indexOf(parse(k).getDay())<0)return;sc++;if((r.done||[]).indexOf(h.id)>-1)ds++});return{sc:sc,ds:ds,foc:foc}}
function days(n){var a=[];for(var i=n-1;i>=0;i--)a.push(dk(add(today,-i)));return a}
function agg(keys){
  var o={sc:0,ds:0,days:0,kept:0,full:0,rest:0,foc:0,ses:0,fdays:0,en:[],enK:[],enN:[],wd:[0,1,2,3,4,5,6].map(function(){return{sc:0,ds:0}})};
  keys.forEach(function(k){
    var f=info(k),r=f.r;o.foc+=r.focus||0;o.ses+=r.sn||0;if(r.focus)o.fdays++;if(r.rest)o.rest++;
    if(r.energy){o.en.push(r.energy);if(f.sc.length)(f.kept?o.enK:o.enN).push(r.energy)}
    if(f.sc.length){o.days++;o.sc+=f.sc.length;o.ds+=f.ds.length;if(f.kept)o.kept++;if(f.full)o.full++;var w=parse(k).getDay();o.wd[w].sc+=f.sc.length;o.wd[w].ds+=f.ds.length}
  });
  return o;
}
function wk(s){var sc=0,ds=0,kp=0,fc=0;for(var q=0;q<7;q++){var d=add(s,q);if(d>today)break;var f=info(dk(d));sc+=f.sc.length;ds+=f.ds.length;if(f.kept)kp++;fc+=f.r.focus||0}return{pc:sc?ds/sc:0,kp:kp,fc:fc}}
function pick(a){return a[parseInt(sel.replace(/-/g,""),10)%a.length]}
function toggle(id,on){var r=rec(sel),i=r.done.indexOf(id);if(on&&i<0)r.done.push(id);if(!on&&i>-1)r.done.splice(i,1);save();renderAll()}
var tt;function toast(msg,undo){var t=$("toast");t.textContent="";t.append(el("span","",msg));if(undo){var b=el("button","","Undo");b.onclick=function(){undo();t.hidden=true};t.append(b)}t.hidden=false;clearTimeout(tt);tt=setTimeout(function(){t.hidden=true},5000)}
function mono(h,ic){var c=el("span","ico");c.innerHTML='<svg class="i" aria-hidden="true"><use href="#i-'+ic+'"/></svg>';var w=el("div","ht");h.replaceWith(w);w.append(c,h)}
document.querySelectorAll("h2[data-i]").forEach(function(h){mono(h,h.dataset.i)});
function tile(l,ic,v,s,c){var t=el("div","tile"+(c?" "+c:"")),h=el("span","tl");h.innerHTML='<svg class="i" aria-hidden="true"><use href="#i-'+ic+'"/></svg>';h.append(l);t.append(h,el("b","",v),el("span","sub",s||""));return t}
function ring(p,c){var n="http://www.w3.org/2000/svg",v=document.createElementNS(n,"svg");v.setAttribute("viewBox","0 0 44 44");v.setAttribute("class","rg");v.setAttribute("aria-hidden","true");[["rgb",1],["rgf"+(c?" "+c:""),Math.max(0,Math.min(1,p||0))]].forEach(function(x){var e=document.createElementNS(n,"circle");e.setAttribute("cx",22);e.setAttribute("cy",22);e.setAttribute("r",18);e.setAttribute("class",x[0]);e.setAttribute("stroke-dasharray",(113.1*x[1])+" 113.1");v.append(e)});return v}
function bars(box,items){box.textContent="";items.forEach(function(x){var b=el("div","bar"+(x.hi?" hi":"")),t=el("div","bt"),i=el("i");i.style.setProperty("--p",x.v);t.title=x.t||"";t.append(i);b.append(t,el("span","",x.l));box.append(b)})}

/* focus timer */
var T={len:S.tlen,left:0,end:0,run:false,label:"",hid:null,msg:"",after:null};T.left=T.len*60;
try{Object.assign(T,JSON.parse(localStorage.getItem("habits-timer")||"{}"))}catch(e){}
if(T.run&&Date.now()>T.end+36e5){T.run=false;T.left=T.len*60;T.label="";T.hid=null}
var TS=0;
function fmt(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function beep(){if(!S.sound)return;try{var c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator();o.connect(c.destination);o.frequency.value=660;o.start();o.stop(c.currentTime+.25)}catch(e){}}
function logFocus(m,hid){var r=rec(dk(today));r.focus=(r.focus||0)+m;r.sn=(r.sn||0)+1;if(hid){r.fb=r.fb||{};r.fb[hid]=(r.fb[hid]||0)+m}save()}
function sync(){if(T.run)T.left=Math.max(0,Math.round((T.end-Date.now())/1000))}
function bank(){var m=Math.floor((T.len*60-T.left)/60);if(m>=1)logFocus(m,T.hid);T.left=T.len*60}
function setLen(m){bank();m=Math.max(1,Math.min(240,Math.round(m)||30));T.len=m;T.left=m*60;T.msg="";T.after=null;S.tlen=m;save();chips();paintT()}
function paintT(){
  if(!T.run||TS!==T.end){TS=T.run?T.end:0;try{localStorage.setItem("habits-timer",JSON.stringify(T))}catch(e){}}
  var tot=T.len*60,es=tot-T.left;
  $("time").textContent=fmt(T.left);document.title=T.run?fmt(T.left)+" · Focus":"Daily habits";
  $("tr").style.strokeDashoffset=String(603.19*(1-(tot?T.left/tot:0)));
  $("tLabel").textContent=T.msg||(T.label?"Focusing on "+T.label:"Pick a length, or start from a habit.");
  $("tStart").textContent=T.run?"Pause":es>0?"Resume":"Start";
  $("tReset").textContent=es>=60?"Stop and log":"Reset";
  $("tTot").textContent=fmtMin((S.log[dk(today)]||{}).focus||0)+" today";
  var d=$("tDone");d.hidden=!T.after;if(T.after)d.textContent="Mark “"+T.after.name+"” as done";
}
function chips(){
  var c=$("chips");c.textContent="";
  PRE.forEach(function(m){var b=el("button","",m+" min");b.setAttribute("aria-pressed",String(T.len===m));b.disabled=T.run;b.onclick=function(){setLen(m)};c.append(b)});
  var i=el("input","num");i.type="number";i.min=1;i.max=240;i.placeholder="Custom";i.disabled=T.run;i.setAttribute("aria-label","Custom length in minutes");
  i.value=PRE.indexOf(T.len)<0?T.len:"";i.onchange=function(){if(i.value)setLen(+i.value)};c.append(i);
}
function startT(){T.msg="";T.after=null;if(!T.run){T.end=Date.now()+T.left*1000;T.run=true}chips();paintT()}
function fin(){T.run=false;logFocus(T.len,T.hid);T.after=T.hid?{id:T.hid,name:T.label}:null;T.hid=null;T.label="";T.left=T.len*60;T.msg="Session complete. Nice work.";beep();renderAll()}
setInterval(function(){if(!T.run)return;sync();if(T.left<=0)fin();else paintT()},500);

/* render */
function renderHead(){
  var h=new Date().getHours(),P={today:[(h<12?"Good morning":h<18?"Good afternoon":"Good evening")+(S.name?", "+S.name:""),new Date().toLocaleDateString("en",{weekday:"long",day:"numeric",month:"long"})+(S.anchor?" · Cue: "+S.anchor:"")],prog:["Progress","Trends, patterns and insights from your habits."],set:["Settings","Habits, key dates and your data."]}[tab];
  $("greet").textContent=P[0];$("sub").textContent=P[1];$("navStreak").textContent=ST+" day streak";
}
function renderTabs(){
  var t=$("tabs");t.textContent="";
  [["today","Today"],["prog","Progress"],["set","Settings"]].forEach(function(x){var b=el("button","",x[1]);if(tab===x[0])b.setAttribute("aria-current","page");b.onclick=function(){tab=x[0];renderAll();scrollTo(0,0)};t.append(b)});
  ["Today","Prog","Set"].forEach(function(n){$("v"+n).hidden=tab!==n.toLowerCase()});
}
function msgFor(f,isT,c){
  var n=f.sc.length,dn=f.ds.length;
  if(!isT)return "Editing a past day. You can fix anything here.";
  if(f.r.rest)return "Rest day. Your streak is paused, not broken.";
  if(!n)return "Nothing scheduled today. Rest is part of the plan.";
  if(f.full)return pick(["Everything done. That’s a day to be proud of.","Day complete. Enjoy your rest, you earned it."]);
  if(f.kept)return "Streak safe. "+(n-dn)+" left, and anything more is a bonus.";
  var y=info(dk(add(today,-1)));
  if(c===0&&dn===0&&y.sc.length&&!y.kept)return "Missed yesterday? Today is the one that matters. Don’t miss twice.";
  if(dn===0)return pick(["Start with the smallest one. Ten minutes counts.","You don’t need motivation, just the first step.","Do the minimum version and you’ve won the day."]);
  return (n-dn)+" to go. Finish the core one to lock in your streak.";
}
function focusOn(h){if(!T.run&&T.hid!==h.id){bank();T.label=h.name;T.hid=h.id}startT()}
function upcoming(){return S.dates.filter(function(d){return d.date&&parse(d.date)>=today}).sort(function(a,b){return a.date<b.date?-1:1})}
function nextMs(c){var m=[3,7,14,21,30,60,100,180,365].filter(function(x){return x>c})[0];return m||Math.ceil((c+1)/100)*100}
function setRing(id,p,C){var e=$(id);p=Math.max(0,Math.min(1,p||0));e.style.strokeDashoffset=String(C*(1-p));if(p>0)e.classList.remove("z");else e.classList.add("z")}
function renderToday(){
  var f=info(sel),isT=sel===dk(today),dt=parse(sel),c=ST,n=f.sc.length,dn=f.ds.length;
  var goal=S.focusGoal||60,fm=f.r.focus||0,nm=nextMs(c);
  setRing("r1",n?dn/n:0,540.35);setRing("r2",fm/goal,402.12);setRing("r3",c/nm,263.89);
  $("lv1").textContent=dn;$("lu1").textContent=n?"of "+n:"none due";
  $("lv2").textContent=fm;$("lu2").textContent="/ "+goal+" min";
  $("lv3").textContent=c;$("lu3").textContent=(c===1?"day":"days")+" · next "+nm;
  $("msg").textContent=msgFor(f,isT,c);
  var nx=f.sc.filter(function(h){return f.ds.indexOf(h)<0}).sort(function(a,b){return Number(!!b.core)-Number(!!a.core)})[0],cta=$("cta");
  cta.hidden=!isT||!nx||!!f.r.rest;
  if(nx){cta.textContent="Start with "+nx.name;cta.onclick=function(){focusOn(nx)}}
  var w=$("week");w.textContent="";
  for(var i=6;i>=0;i--){
    let d=add(today,-i),k=dk(d),g=info(k),b=el("button","wd"+(g.full?" full":g.kept?" kept":g.r.rest?" rest":"")+(k===sel?" sel":""));
    b.append(LET[d.getDay()],el("b","",d.getDate()));b.setAttribute("aria-label",d.toDateString());
    b.onclick=function(){sel=k;renderAll()};w.append(b);
  }
  var mon=add(today,-((today.getDay()+6)%7)),tw=wk(mon),gl=$("glance"),tr=S.log[dk(today)]||{},nu=upcoming()[0];
  gl.textContent="";
  gl.append(tile("Focus today","zap",fmtMin(tr.focus||0),tr.sn?tr.sn+(tr.sn===1?" session":" sessions"):"No sessions yet","c2"),tile("This week","chart",Math.round(tw.pc*100)+"%","Habits completed","c1"),tile("Best streak","flame",best()+" days","Current: "+c,"c3"),nu?tile("Next date","flag",(function(){var d=Math.round((parse(nu.date)-today)/864e5);return d===0?"Today":d===1?"Tomorrow":d+" days"})(),nu.name):tile("Next date","flag","None","Add one in Settings"));
  $("dayTitle").textContent=(isT?"Today · ":"")+DN[dt.getDay()]+" "+dt.getDate()+" "+mshort(dt);
  $("restBtn").textContent=f.r.rest?"Undo rest day":"Rest day";
  var box=$("list");box.textContent="";
  if(!n){var em=el("div","empty");em.append(el("p","meta",f.r.rest?"Rest day. Nothing due, streak safe.":S.habits.length?"Nothing scheduled for this day.":"You have no habits yet."));
    if(!f.r.rest&&!S.habits.filter(function(h){return !h.end}).length){var ab=el("button","pri","Add your first habit");ab.style.marginTop="12px";ab.onclick=function(){tab="set";renderAll();scrollTo(0,0)};em.append(ab)}
    box.append(em)}
  f.sc.forEach(function(h){
    var done=f.ds.indexOf(h)>-1,row=el("div","item"+(done?" done":"")),lb=el("label","il"),cb=el("input","chk");
    cb.type="checkbox";cb.checked=done;cb.setAttribute("aria-label",h.name);
    var tx=el("div"),nm=el("div");nm.append(el("span","nm",h.name));if(h.core)nm.append(el("span","tag","Core"));tx.append(nm);
    var b=[];if(!done&&h.min)b.push("Bad day: "+h.min);var hs=hstreak(h,sel);if(hs>1)b.push(hs+" in a row");
    if(b.length)tx.append(el("div","meta",b.join(" · ")));
    cb.onchange=function(){toggle(h.id,cb.checked)};lb.append(cb,tx);row.append(lb);
    if(isT){var fb=el("button","ghost","Focus");fb.onclick=function(){focusOn(h)};row.append(fb)}
    box.append(row);
  });
  var td=$("todos");td.textContent="";var tds=f.r.todos||[];
  tds.forEach(function(t){
    var row=el("div","todo"+(t.d?" done":"")),cb=el("input","chk sm");cb.type="checkbox";cb.checked=t.d;cb.setAttribute("aria-label",t.t);
    cb.onchange=function(){t.d=cb.checked;save();renderAll()};
    var x=el("button","ghost","Remove");x.onclick=function(){var k=sel,r=rec(k),i=r.todos.indexOf(t);r.todos.splice(i,1);save();renderAll();toast("Task removed",function(){rec(k).todos.splice(i,0,t);save();renderAll()})};
    row.append(cb,el("span","t",t.t),x);td.append(row);
  });
  if(!tds.length)td.append(el("p","meta","Nothing here yet. Add anything that isn’t a daily habit."));
  var en=$("energy");en.textContent="";
  for(let v=1;v<=5;v++){var eb=el("button","",v);eb.setAttribute("aria-pressed",String(f.r.energy===v));eb.onclick=function(){var r=rec(sel);r.energy=r.energy===v?0:v;save();renderAll()};en.append(eb)}
  if(document.activeElement!==$("note"))$("note").value=f.r.note||"";
  var u=$("up");u.textContent="";var l=upcoming().slice(0,5);
  if(!l.length)u.append(el("p","meta","Add exams, deadlines or placement dates in Settings."));
  l.forEach(function(d){var k=Math.round((parse(d.date)-today)/864e5),row=el("div","up"),a=el("div");a.append(el("div","upn",d.name),el("div","meta",parse(d.date).toLocaleDateString("en",{weekday:"short",day:"numeric",month:"short",year:"numeric"})));row.append(a,el("b","",k===0?"Today":k===1?"Tomorrow":k+" days"));u.append(row)});
}
function insights(o,p,a90,ks){
  var L=[],cur=pct(o.ds,o.sc);
  if(p.ds>0&&p.sc>0){var d=cur-pct(p.ds,p.sc);L.push(d>0?"Completion is up "+d+" points compared with the previous "+R+" days.":d<0?"Completion is down "+(-d)+" points compared with the previous "+R+" days. One small adjustment is enough.":"Completion is steady compared with the previous "+R+" days.")}
  var ws=a90.wd.map(function(x,i){return{i:i,sc:x.sc,r:x.sc?x.ds/x.sc:0}}).filter(function(x){return x.sc>=3}).sort(function(a,b){return b.r-a.r});
  if(ws.length>=3&&ws[0].r>ws[ws.length-1].r){var bw=ws[0],ww=ws[ws.length-1];L.push(DN[bw.i]+"s are your strongest day ("+Math.round(bw.r*100)+"%), and "+DN[ww.i]+"s are the weakest ("+Math.round(ww.r*100)+"%).")}
  var hs=S.habits.filter(function(h){return !h.end}).map(function(h){var a=hrate(h,ks);return{h:h,sc:a.sc,r:a.sc?a.ds/a.sc:0}}).filter(function(x){return x.sc>=3}).sort(function(a,b){return a.r-b.r});
  if(hs.length>1&&hs[0].r<hs[hs.length-1].r)L.push(hs[0].h.name+" is your weakest habit at "+Math.round(hs[0].r*100)+"%. Try shrinking its minimum version.");
  if(o.ses>0)L.push("Focus sessions average "+Math.round(o.foc/o.ses)+" minutes, and you focused on "+o.fdays+" of the last "+R+" days.");
  if(o.enK.length&&o.enN.length)L.push("Energy averages "+avg(o.enK).toFixed(1)+" on days you kept your streak and "+avg(o.enN).toFixed(1)+" on days you didn’t. That’s a pattern, not proof.");
  var m=[3,7,14,21,30,60,100].filter(function(x){return x>ST})[0];
  if(m)L.push((m-ST)+(m-ST===1?" more day":" more days")+" to reach a "+m+"-day streak.");
  if(L.length<2)L.unshift("Keep logging for a few more days and personalised insights will appear here.");
  return L.slice(0,6);
}
function renderProg(){
  var ks=days(R),o=agg(ks),p=agg(days(2*R).slice(0,R)),a90=agg(days(90)),mon=add(today,-((today.getDay()+6)%7));
  var rg=$("range");rg.textContent="";RANGES.forEach(function(n){var b=el("button","",n+" days");b.setAttribute("aria-pressed",String(R===n));b.onclick=function(){R=n;renderProg()};rg.append(b)});
  var cons=pct(o.kept,o.days),comp=pct(o.ds,o.sc),dl=comp-pct(p.ds,p.sc),kp=$("kpis");kp.textContent="";
  function kt(l,ic,v,s,c,pr){var t=tile(l,ic,v,s,c+" hasring");t.append(ring(pr,c));return t}
  kp.append(kt("Consistency","target",cons+"%",o.kept+" of "+o.days+" days kept","c1",cons/100),kt("Completion","chart",comp+"%",p.ds>0&&p.sc>0?(dl>=0?"+":"−")+Math.abs(dl)+" pts vs previous "+R+" days":"Habits completed","c2",comp/100),kt("Streak","flame",ST+(ST===1?" day":" days"),"Best: "+best()+" days","c3",ST/nextMs(ST)),tile("Perfect days","check",o.full,"Every habit done"),tile("Focus","zap",fmtMin(o.foc),o.ses?o.ses+" sessions · avg "+Math.round(o.foc/o.ses)+" min":"No sessions logged","c2"),kt("Energy","bat",o.en.length?avg(o.en).toFixed(1)+"/5":"—",o.en.length+" logged "+(o.en.length===1?"day":"days"),"c3",avg(o.en)/5));
  var li=$("ins");li.textContent="";insights(o,p,a90,ks).forEach(function(t){li.append(el("li","",t))});
  var hm=$("hmon"),hg=$("hgrid");hm.textContent="";hg.textContent="";hm.append(el("span"));
  ["M","","W","","F","",""].forEach(function(l){hg.append(el("span","hl",l))});
  var st0=add(mon,-7*15);
  for(var w=0;w<16;w++){
    var ws=add(st0,7*w);hm.append(el("span","",ws.getDate()<=7?mshort(ws):""));
    for(var r=0;r<7;r++){
      var d=add(ws,r),k=dk(d),c=el("i","hx");
      if(d>today)c.className="hx fut";
      else{var f=info(k);c.style.setProperty("--p",f.sc.length?f.ds.length/f.sc.length:0);if(f.r.rest)c.classList.add("rs");if(k===dk(today))c.classList.add("td");c.title=d.toDateString()+": "+(f.r.rest?"Rest day":f.sc.length?f.ds.length+" of "+f.sc.length+" done":"Nothing scheduled")}
      hg.append(c);
    }
  }
  $("monthTitle").textContent=view.toLocaleString("en",{month:"long",year:"numeric"});
  var dw=$("dows");if(!dw.children.length)["M","T","W","T","F","S","S"].forEach(function(l){dw.append(el("div","dow",l))});
  var g=$("cells");g.textContent="";
  var off=(new Date(view.getFullYear(),view.getMonth(),1).getDay()+6)%7,nd=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
  for(var i=0;i<off;i++)g.append(el("div","cell blank"));
  for(let n=1;n<=nd;n++){
    let d=new Date(view.getFullYear(),view.getMonth(),n),k=dk(d),f2=info(k),b=el("button","cell"+(f2.full?" full":"")+(f2.kept&&!f2.full?" kept":"")+(f2.r.rest?" rest":"")+(k===dk(today)?" today":"")+(k===sel?" sel":""),n);
    b.style.setProperty("--p",f2.sc.length?f2.ds.length/f2.sc.length:0);b.setAttribute("aria-label",d.toDateString());
    b.onclick=function(){sel=k;tab="today";renderAll();scrollTo(0,0)};b.disabled=d>today;g.append(b);
  }
  var wi=[];for(var q=11;q>=0;q--){var s=add(mon,-7*q),pc=wk(s).pc;wi.push({v:pc,l:s.getDate()+" "+mshort(s),t:"Week of "+s.getDate()+" "+mshort(s)+": "+Math.round(pc*100)+"%",hi:q===0})}
  bars($("wbars"),wi);
  var bi=-1,bv=-1;ORDER.forEach(function(d,j){var x=a90.wd[d];if(x.sc>=3&&x.ds/x.sc>bv){bv=x.ds/x.sc;bi=j}});
  bars($("dbars"),ORDER.map(function(d,j){var x=a90.wd[d],v=x.sc?x.ds/x.sc:0;return{v:v,l:DN[d].slice(0,3),t:DN[d]+": "+Math.round(v*100)+"%",hi:j===bi}}));
  var k14=days(14),fm=Math.max.apply(null,k14.map(function(k){return (S.log[k]||{}).focus||0}).concat(1));
  bars($("fbars"),k14.map(function(k,j){var m=(S.log[k]||{}).focus||0;return{v:m/fm,l:parse(k).getDate(),t:parse(k).toDateString()+": "+m+" min",hi:j===13}}));
  bars($("ebars"),k14.map(function(k,j){var e=(S.log[k]||{}).energy||0;return{v:e/5,l:parse(k).getDate(),t:parse(k).toDateString()+": "+(e?e+" of 5":"No log"),hi:j===13}}));
  var tb=$("htab");tb.textContent="";var hd=el("div","tr th");["Habit","Completion","Streak","Best","Focus"].forEach(function(x,j){hd.append(el("span",j>1?"xs":"",x))});tb.append(hd);
  S.habits.forEach(function(h){
    var a=hrate(h,ks),rate=pct(a.ds,a.sc),row=el("div","tr"),cp=el("div","cp"),tr=el("div","track"),fi=el("i");
    if(h.end&&!a.sc&&!a.foc)return;
    fi.style.width=rate+"%";tr.append(fi);cp.append(tr,el("span","",a.sc?rate+"%":"—"));
    var X=function(t,l){var s=el("span","xs",t);s.setAttribute("data-l",l);return s};row.append(el("span","n",h.name),cp,X(hstreak(h,dk(today))+" days","Streak"),X(hbest(h)+" days","Best"),X(fmtMin(a.foc),"Focus"));tb.append(row);
  });
  if(!S.habits.length)tb.append(el("p","meta","No habits yet. Add some in Settings."));
  var tw=wk(mon),lw=wk(add(mon,-7)),key=dk(mon),sb=$("wkStats");sb.textContent="";
  [[Math.round(tw.pc*100)+"%","Completed this week"],[Math.round(lw.pc*100)+"%","Completed last week"],[tw.kp,"Days kept this week"],[fmtMin(tw.fc),"Focused this week"]].forEach(function(x){var d=el("div","stat");d.append(el("b","",x[0]),el("span","meta",x[1]));sb.append(d)});
  $("wkOf").textContent="Week of "+mon.getDate()+" "+mshort(mon);
  if(document.activeElement!==$("review"))$("review").value=S.reviews[key]||"";$("review").dataset.key=key;
  var pr=$("past");pr.textContent="";
  for(var z=1;z<=6;z++){var s2=add(mon,-7*z),tx=S.reviews[dk(s2)];if(tx&&tx.trim()){var dv=el("div","pr");dv.append(el("div","meta","Week of "+s2.getDate()+" "+mshort(s2)),el("p","",tx));pr.append(dv)}}
}
function lab(t){return el("label","lab",t)}
function inp(v,fn){var i=el("input");i.type="text";i.value=v;i.maxLength=80;i.onchange=function(){var x=cap(i.value);i.value=x;fn(x);save()};return i}
function bkInfo(){
  var kb=(new Blob([JSON.stringify(S)]).size/1024).toFixed(1),lb=S.lastBackup?Math.round((today-parse(S.lastBackup))/864e5):-1;
  $("dInfo").textContent="Stored on this device"+(Y.uid?" and synced to your account":"")+" · "+kb+" KB · "+(lb<0?"No backup yet":lb===0?"Backed up today":"Last backup "+lb+(lb===1?" day":" days")+" ago");
}
function renderSet(){
  if(document.activeElement!==$("uname"))$("uname").value=S.name||"";
  if(document.activeElement!==$("anchor"))$("anchor").value=S.anchor||"";
  var box=$("hlist");box.textContent="";
  S.habits.forEach(function(h,i){
    var c=el("div","hc"+(h.end?" arch":""));
    if(h.end)c.append(el("p","meta","Archived on "+parse(h.end).toLocaleDateString("en",{day:"numeric",month:"short",year:"numeric"})+". Its history is kept."));
    c.append(lab("Name"),inp(h.name,function(v){h.name=v||"Untitled habit"}),lab("Minimum version for bad days"),inp(h.min||"",function(v){h.min=v}),lab("Days"));
    var ds=el("div","days");
    ORDER.forEach(function(d){var b=el("button","",DN[d].slice(0,3));b.setAttribute("aria-pressed",String(h.days.indexOf(d)>-1));b.onclick=function(){var j=h.days.indexOf(d);if(j>-1)h.days.splice(j,1);else h.days.push(d);save();renderAll()};ds.append(b)});
    c.append(ds);
    var r=el("div","row"),cl=el("label","cl"),cb=el("input","chk sm");cb.type="checkbox";cb.checked=!!h.core;cb.onchange=function(){h.core=cb.checked;save();renderAll()};cl.append(cb,"Core");
    var up=el("button","","Up"),dn=el("button","","Down"),del=el("button","dng","Delete");
    up.disabled=i===0;dn.disabled=i===S.habits.length-1;
    up.onclick=function(){S.habits.splice(i-1,0,S.habits.splice(i,1)[0]);save();renderAll()};
    dn.onclick=function(){S.habits.splice(i+1,0,S.habits.splice(i,1)[0]);save();renderAll()};
    del.onclick=function(){var cp=S.habits.splice(i,1)[0];save();renderAll();toast("Habit deleted",function(){S.habits.splice(i,0,cp);save();renderAll()})};
    var ar=el("button","",h.end?"Archived":"Archive");ar.disabled=!!h.end;
    ar.onclick=function(){h.end=dk(today);save();renderAll();toast("Habit archived",function(){h.end="";save();renderAll()})};
    r.append(cl,up,dn,ar,del);c.append(r);box.append(c);
  });
  var dl=$("dlist");dl.textContent="";
  S.dates.forEach(function(d,i){
    var r=el("div","drow"),n=inp(d.name,function(v){d.name=v||"Untitled date"}),dt=el("input");
    dt.type="date";dt.value=d.date||"";dt.setAttribute("aria-label","Date");dt.onchange=function(){d.date=dt.value;save()};
    var x=el("button","dng","Delete");x.onclick=function(){var cp=S.dates.splice(i,1)[0];save();renderAll();toast("Date deleted",function(){S.dates.splice(i,0,cp);save();renderAll()})};
    r.append(n,dt,x);dl.append(r);
  });
  $("pSound").checked=S.sound;$("pKeys").checked=S.keys;if(document.activeElement!==$("pGoal"))$("pGoal").value=S.focusGoal;bkInfo();
  var ae=document.activeElement;if(!(ae&&ae.closest&&ae.closest(".lk")))renderLooks();
}
function typing(){var a=document.activeElement;return!!(a&&a.type==="text"&&$("vSet").contains(a))}
function renderAll(){ST=streak();renderTabs();renderHead();if(tab==="today")renderToday();else if(tab==="prog")renderProg();else if(!typing())renderSet();chips();paintT();paintSync()}

/* data */
function csv(){
  var hs=S.habits,rows=[["Date","Scheduled","Completed","Kept","Rest day","Focus minutes","Sessions","Energy"].concat(hs.map(function(h){return h.name}),["Note"])];
  Object.keys(S.log).sort().forEach(function(k){var f=info(k),r=f.r;rows.push([k,f.sc.length,f.ds.length,f.kept?"Yes":"No",r.rest?"Yes":"No",r.focus||0,r.sn||0,r.energy||""].concat(hs.map(function(h){return (r.done||[]).indexOf(h.id)>-1?"Yes":f.sc.indexOf(h)>-1?"No":""}),[r.note||""]))});
  return rows.map(function(r){return r.map(function(c){c=String(c);if(/^[=+\-@]/.test(c))c="'"+c;return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(",")}).join("\n");
}
function dlf(name,type,text){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1500)}
function importText(t){
  try{var q=JSON.parse(t);if(!q||typeof q!=="object"||!Array.isArray(q.habits)||!q.log||typeof q.log!=="object")throw 0;var old=S;S=norm(q);Object.keys(S.log).forEach(function(k){delete S.log[k]._c});delete S._mc;save();renderAll();toast("Backup loaded",function(){S=old;save();renderAll()})}
  catch(e){$("bkMsg").textContent="That isn’t a valid backup."}
}

/* wiring */
$("restBtn").onclick=function(){var r=rec(sel);r.rest=!r.rest;save();renderAll()};
$("prev").onclick=function(){view=new Date(view.getFullYear(),view.getMonth()-1,1);renderProg()};
$("next").onclick=function(){view=new Date(view.getFullYear(),view.getMonth()+1,1);renderProg()};
$("note").oninput=function(){rec(sel).note=this.value;saveSoon()};
$("review").oninput=function(){S.reviews[this.dataset.key]=this.value;saveSoon()};
function addTodo(){var i=$("todoIn"),v=cap(i.value);if(!v)return;var r=rec(sel);(r.todos=r.todos||[]).push({t:v,d:false});i.value="";save();renderAll();$("todoIn").focus()}
$("todoAdd").onclick=addTodo;
$("todoIn").onkeydown=function(e){if(e.key==="Enter")addTodo()};
$("tStart").onclick=function(){if(T.run){sync();T.run=false;chips();paintT()}else startT()};
$("tReset").onclick=function(){
  sync();var m=Math.floor((T.len*60-T.left)/60);
  if(m>=1)logFocus(m,T.hid);
  T.run=false;T.left=T.len*60;T.msg=m>=1?"Logged "+m+" min of focus.":"";T.label="";T.hid=null;T.after=null;renderAll();
};
$("tDone").onclick=function(){var id=T.after&&T.after.id;if(!id)return;var r=rec(dk(today));if(r.done.indexOf(id)<0)r.done.push(id);T.after=null;T.msg="";save();renderAll()};
$("addH").onclick=function(){S.habits.push({id:uid(),name:"New habit",min:"",days:[0,1,2,3,4,5,6],core:false,from:dk(today)});save();renderAll()};
$("addD").onclick=function(){S.dates.push({name:"New date",date:""});save();renderAll()};
$("pSound").onchange=function(){S.sound=this.checked;save()};
$("pKeys").onchange=function(){S.keys=this.checked;save()};
$("pGoal").onchange=function(){S.focusGoal=Math.max(5,Math.min(480,Math.round(+this.value)||60));this.value=S.focusGoal;save();renderAll()};
$("pTest").onclick=beep;
$("uname").onchange=function(){S.name=cap(this.value).slice(0,40);this.value=S.name;save();renderHead()};
$("anchor").onchange=function(){S.anchor=cap(this.value).slice(0,80);this.value=S.anchor;save();renderHead()};
$("csvBtn").onclick=function(){dlf("daily-habits-"+dk(today)+".csv","text/csv",csv())};
$("prBtn").onclick=function(){window.print()};
$("bkDl").onclick=function(){dlf("daily-habits-backup-"+dk(today)+".json","application/json",JSON.stringify(S,null,2));S.lastBackup=dk(today);save();bkInfo();$("bkMsg").textContent="Backup downloaded."};
$("bkImp").onclick=function(){$("bkFile").click()};
$("bkFile").onchange=function(){var f=this.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){importText(String(rd.result))};rd.readAsText(f);this.value=""};
$("bkShow").onclick=function(){$("bk").value=JSON.stringify(S);$("bkMsg").textContent="Copy this text and keep it somewhere safe."};
$("bkLoad").onclick=function(){importText($("bk").value)};
var rs=$("reset");
rs.onclick=function(){if(rs.dataset.arm){var old=S;S=norm();S.epoch=Date.now();Y.synced={};Y.sm=0;save();rs.dataset.arm="";rs.textContent="Reset everything";renderAll();if(Y.uid)wipeCloud();openGate();toast(Y.uid?"Everything was reset here and in the cloud":"Everything was reset",function(){S=old;S.epoch=Date.now();Y.synced={};Y.sm=0;save();closeGate();var w=$("welcome");if(w.open)w.close();renderAll()})}else{rs.dataset.arm=1;rs.textContent="Tap again to erase everything";setTimeout(function(){rs.dataset.arm="";rs.textContent="Reset everything"},4000)}};
$("helpBtn").onclick=function(){if($("help").showModal)$("help").showModal()};
$("hClose").onclick=function(){$("help").close()};
$("help").onclick=function(e){if(e.target===this)this.close()};
$("reload").onclick=function(){location.reload()};
addEventListener("error",function(){$("err").hidden=false});
addEventListener("pagehide",flush);
addEventListener("storage",function(e){if(e.key===KEY&&e.newValue){try{S=norm(JSON.parse(e.newValue));renderAll()}catch(x){}}});
addEventListener("keydown",function(e){
  if(e.metaKey||e.ctrlKey||e.altKey||!S.keys||document.querySelector("dialog[open]"))return;
  var t=e.target;if(/INPUT|TEXTAREA|SELECT/.test(t.tagName)&&t.type!=="checkbox")return;
  var k=e.key.toLowerCase(),m={t:"today",p:"prog",s:"set"};
  if(e.key==="?"){$("helpBtn").click();return}
  if(m[k]){tab=m[k];renderAll();return}
  if(/^[1-9]$/.test(k)&&tab==="today"){var f=info(sel),h=f.sc[+k-1];if(h)toggle(h.id,f.ds.indexOf(h)<0)}
});
document.addEventListener("visibilitychange",function(){
  if(document.hidden){flush();return}
  var n=new Date();n.setHours(0,0,0,0);
  if(dk(n)!==dk(today)){today=n;sel=dk(n);view=new Date(n.getFullYear(),n.getMonth(),1);renderAll()}
});

/* ---- cloud sync: Firebase Auth (Google) + Firestore ---- */
var EM={"permission-denied":"Firestore refused the request. Check that the security rules from the README are published.","auth/unauthorized-domain":"Add "+location.hostname+" to Authorized domains in Firebase Authentication settings.","auth/operation-not-allowed":"Turn on Google sign-in in Firebase Authentication.","auth/popup-blocked":"Your browser blocked the sign-in popup. Allow popups for this site and try again."};
async function makeFB(){
  var B="https://www.gstatic.com/firebasejs/10.12.2/";
  var M=await Promise.all([import(B+"firebase-app.js"),import(B+"firebase-auth.js"),import(B+"firebase-firestore.js")]);
  var A=M[1],F=M[2],app=M[0].initializeApp(FIREBASE),auth=A.getAuth(app),db=F.getFirestore(app),uid=null;
  var col=function(){return F.collection(db,"users",uid,"days")},mref=function(){return F.doc(db,"users",uid,"data","meta")};
  return{
    signIn:function(){return A.signInWithPopup(auth,new A.GoogleAuthProvider())},
    signOut:function(){return A.signOut(auth)},
    user:function(){return new Promise(function(res){var un=A.onAuthStateChanged(auth,function(u){un();res(u)})})},
    setUid:function(u){uid=u},
    getMeta:async function(){var s=await F.getDoc(mref());return s.exists()?s.data():null},
    getDays:async function(){var s=await F.getDocs(col()),o={};s.forEach(function(d){Object.assign(o,d.data().days||{})});return o},
    setMeta:function(m){return F.setDoc(mref(),m)},
    setDays:function(mo,days){return F.setDoc(F.doc(db,"users",uid,"days",mo),{days:days},{merge:true})},
    wipeDays:async function(){var s=await F.getDocs(col());await Promise.all(s.docs.map(function(d){return F.deleteDoc(d.ref)}))},
    deleteAccount:async function(){var u=auth.currentUser;await A.reauthenticateWithPopup(u,new A.GoogleAuthProvider());await F.deleteDoc(mref());var s=await F.getDocs(col());await Promise.all(s.docs.map(function(d){return F.deleteDoc(d.ref)}));await A.deleteUser(u)},
    listen:function(onM,onD,onE){
      var u1=F.onSnapshot(mref(),function(s){onM(s.exists()?s.data():null)},onE),u2=F.onSnapshot(col(),function(s){var o={};s.docChanges().forEach(function(c){if(c.type!=="removed")Object.assign(o,c.doc.data().days||{})});onD(o)},onE);
      return function(){u1();u2()};
    }
  };
}
function unionDay(a,b){
  var o=Object.assign({},b,a);
  o.done=Array.from(new Set((a.done||[]).concat(b.done||[])));
  o.focus=Math.max(a.focus||0,b.focus||0);if(!o.focus)delete o.focus;
  o.sn=Math.max(a.sn||0,b.sn||0);if(!o.sn)delete o.sn;
  var fb=Object.assign({},b.fb);Object.keys(a.fb||{}).forEach(function(k){fb[k]=Math.max(fb[k]||0,a.fb[k])});if(Object.keys(fb).length)o.fb=fb;else delete o.fb;
  o.energy=a.energy||b.energy||0;if(!o.energy)delete o.energy;
  o.rest=!!(a.rest||b.rest);if(!o.rest)delete o.rest;
  o.note=a.note&&b.note&&a.note!==b.note?a.note+"\n"+b.note:(a.note||b.note||"");if(!o.note)delete o.note;
  var td=(a.todos||[]).slice();(b.todos||[]).forEach(function(t){if(!td.some(function(x){return x.t===t.t}))td.push(t)});if(td.length)o.todos=td;else delete o.todos;
  return o;
}
function applyDays(map,first){
  var ch=false;
  Object.keys(map||{}).forEach(function(k){
    var r=map[k];if(!r||typeof r!=="object")return;
    var l=S.log[k];
    if(!l){S.log[k]=r;Y.synced[k]=r._u||0;ch=true;return}
    if(canon(l)===canon(r)){l._u=r._u||l._u;Y.synced[k]=r._u||0;return}
    if(first){S.log[k]=unionDay(l,r);ch=true;return}
    if((r._u||0)>(l._u||0)){S.log[k]=r;Y.synced[k]=r._u||0;ch=true}
  });
  return ch;
}
function applyMeta(m,first){
  if(!m)return false;
  var ru=m._u||0;
  if(!(ru>(S._mu||0)||(first&&ru>0)))return false;
  if((m.epoch||0)>(S.epoch||0)){S.log={};Y.synced={};Y.refetch=true}
  var n=norm(Object.assign({},S,{habits:m.habits,dates:m.dates,reviews:Object.assign({},S.reviews,m.reviews),tlen:m.tlen,sound:m.sound,keys:m.keys,lastBackup:m.lastBackup||S.lastBackup,epoch:m.epoch||0,name:m.name!==undefined?m.name:S.name,anchor:m.anchor!==undefined?m.anchor:S.anchor,onboarded:m.onboarded!==undefined?m.onboarded:S.onboarded,focusGoal:m.focusGoal!==undefined?m.focusGoal:S.focusGoal}));
  S=n;S._mu=ru;S._mc=hs(canon(metaObj()));Y.sm=ru;
  return true;
}
function fail(e){
  var c=e&&e.code||"";
  Y.st=(!navigator.onLine||c==="unavailable"||c==="auth/network-request-failed")?"offline":"error";
  Y.msg=Y.st==="offline"?"You’re offline. Changes will sync when you reconnect.":(EM[c]||"Sync problem: "+String(c||(e&&e.message)||e).slice(0,160));
  Y.busy=false;paintSync();clearTimeout(retryT);if(Y.st==="offline")retryT=setTimeout(schedulePush,30000);
}
var retryT;
async function push(){
  if(!Y.fb||!Y.uid)return;
  if(Y.busy){Y.again=true;return}
  Y.busy=true;
  try{
    touch();var by={},cnt=0;
    Object.keys(S.log).forEach(function(k){var e=S.log[k];if((e._u||0)>(Y.synced[k]||0)){var m=k.slice(0,7);(by[m]=by[m]||{})[k]=JSON.parse(JSON.stringify(e));cnt++}});
    var dirty=(S._mu||0)>(Y.sm||0);
    if(cnt||dirty){Y.st="syncing";paintSync()}
    if(dirty){var mu=S._mu,mo=JSON.parse(JSON.stringify(metaObj()));mo._u=mu;await Y.fb.setMeta(mo);Y.sm=mu}
    for(var mm in by){await Y.fb.setDays(mm,by[mm]);Object.keys(by[mm]).forEach(function(k){Y.synced[k]=by[mm][k]._u})}
    ysave();Y.st="synced";Y.last=Date.now();Y.msg="";
  }catch(e){fail(e)}
  Y.busy=false;paintSync();
  if(Y.again){Y.again=false;schedulePush()}
}
async function startSync(interactive){
  if(!Y.on)return;
  try{
    Y.st="syncing";Y.msg="";paintSync();
    if(!Y.fb){if(!Y.fbP)Y.fbP=makeFB();Y.fb=await Y.fbP}
    if(interactive)await Y.fb.signIn();
    var u=await Y.fb.user();
    if(!u){Y.st="out";paintSync();if(!S.onboarded)openGate();return}
    if(Y.saved&&Y.saved!==u.uid&&!confirm("This device has another account’s data. Merge it into "+(u.email||"this account")+"?")){await signOutSync();return}
    var first=Y.saved!==u.uid;
    if(first){Y.synced={};Y.sm=0}
    Y.uid=u.uid;Y.user=u.email||"";Y.saved=u.uid;ysave();Y.fb.setUid(u.uid);
    if(first){var r=await Promise.all([Y.fb.getMeta(),Y.fb.getDays()]);var c1=applyMeta(r[0],true),c2=applyDays(r[1],true);if(c1||c2){flush();renderAll()}}
    if(Y.unsub)Y.unsub();
    Y.unsub=Y.fb.listen(function(m){if(!Y.uid)return;if(applyMeta(m,false)){flush();renderAll();if(Y.refetch){Y.refetch=false;setTimeout(syncNow,600)}}},function(d){if(!Y.uid)return;if(applyDays(d,false)){flush();renderAll()}},fail);
    Y.st="synced";Y.last=Date.now();Y.dn=u.displayName||"";paintSync();flush();closeGate();if(!S.onboarded)openWelcome(Y.dn.split(" ")[0]);
    if(interactive)toast("Signed in. Your data now syncs across devices.");
  }catch(e){
    if(e&&(e.code==="auth/popup-closed-by-user"||e.code==="auth/cancelled-popup-request")){Y.st="out";Y.msg="";paintSync();return}
    Y.fbP=null;fail(e);
  }
}
async function syncNow(){
  if(!Y.uid){startSync(false);return}
  try{
    Y.st="syncing";paintSync();
    var r=await Promise.all([Y.fb.getMeta(),Y.fb.getDays()]);
    var c1=applyMeta(r[0],false),c2=applyDays(r[1],false);if(c1||c2){flush();renderAll()}
    await push();
  }catch(e){fail(e)}
}
async function signOutSync(clear){
  if(clear&&Y.uid&&Y.fb){
    clearTimeout(pushT);Y.busy=false;await push();
    if(Y.st!=="synced"){Y.msg="Couldn’t sync your latest changes, so this device wasn’t cleared. Try again when you’re online.";paintSync();return}
  }
  try{if(Y.unsub){Y.unsub();Y.unsub=null}if(Y.fb)await Y.fb.signOut()}catch(e){}
  Y.uid=null;Y.user="";Y.dn="";Y.st="out";Y.msg="";
  if(clear){wipeLocal();return}
  paintSync();toast("Signed out. Your data stays on this device.");
}
function wipeLocal(){
  ["habits-v2","habits-sync-v1","habits-timer","habits-remind"].forEach(function(k){try{localStorage.removeItem(k)}catch(e){}});
  S=norm();Y.synced={};Y.sm=0;Y.saved=null;T.run=false;T.left=T.len*60;T.label="";T.hid=null;T.msg="";T.after=null;
  paintSync();renderAll();openGate();
}
async function wipeCloud(){
  try{Y.st="syncing";paintSync();var mu=S._mu||Date.now(),mo=JSON.parse(JSON.stringify(metaObj()));mo._u=mu;await Y.fb.setMeta(mo);Y.sm=mu;await Y.fb.wipeDays();Y.synced={};ysave();Y.st="synced";paintSync()}catch(e){fail(e)}
}
function paintSync(){
  var b=$("syncBtn"),L={off:"Cloud sync is not set up",out:"Sync: signed out",syncing:"Syncing…",synced:"Synced",offline:"Offline, will sync later",error:"Sync problem"}[Y.st];
  b.hidden=!Y.on;b.className="ib st-"+Y.st;b.setAttribute("aria-label",L);b.title=L;
  var t=Y.last?new Date(Y.last).toLocaleTimeString("en",{hour:"numeric",minute:"2-digit"}):"",i=$("syncInfo"),inn=!!Y.uid;
  if(!Y.on)i.textContent="This copy runs without a cloud backend, so your data stays on this device. To sync across devices, connect a Firebase project by following the deployment guide.";
  else if(inn)i.textContent="Changes show up on your other devices within a second or two."+(Y.st==="syncing"?" Syncing now.":Y.st==="synced"&&t?" Last synced at "+t+".":"");
  else i.textContent="Sign in with Google to sync your habits and history across all your devices. Your data also stays on this device.";
  $("syncMsg").textContent=Y.msg;
  $("syncIn").hidden=!Y.on||inn;$("syncNow").hidden=!inn;$("syncOut").hidden=!inn;$("syncOutClear").hidden=!inn;$("acctDel").hidden=!inn;$("acct").hidden=!inn;
  if(inn){var nm=S.name||Y.dn||Y.user;$("av").textContent=(nm||"?").charAt(0).toUpperCase();$("acctName").textContent=S.name||Y.dn||"Signed in";$("acctMail").textContent=Y.user}
}
$("syncIn").onclick=function(){startSync(true)};
$("syncNow").onclick=syncNow;
$("syncOut").onclick=function(){signOutSync(false)};
$("syncOutClear").onclick=function(){signOutSync(true)};
$("syncBtn").onclick=function(){tab="set";renderAll();var c=$("syncCard");if(c.scrollIntoView)c.scrollIntoView({block:"center"})};
addEventListener("online",function(){if(!Y.on)return;if(Y.saved&&!Y.uid)startSync(false);else schedulePush()});
async function deleteAccount(){
  try{
    Y.st="syncing";Y.msg="";paintSync();clearTimeout(pushT);
    if(Y.unsub){Y.unsub();Y.unsub=null}
    await Y.fb.deleteAccount();
    Y.uid=null;Y.user="";Y.dn="";Y.saved=null;Y.synced={};Y.sm=0;ysave();Y.st="out";paintSync();
    toast("Your account and cloud data were deleted. The copy on this device was kept.");
  }catch(e){
    if(e&&(e.code==="auth/popup-closed-by-user"||e.code==="auth/cancelled-popup-request")){Y.st="synced";Y.msg="Account deletion was cancelled.";paintSync();return}
    fail(e);
  }
}
$("acctDel").onclick=function(){
  var b=this;
  if(b.dataset.arm){b.dataset.arm="";b.textContent="Delete account";deleteAccount()}
  else{b.dataset.arm=1;b.textContent="Tap again to delete your account and cloud data";setTimeout(function(){b.dataset.arm="";b.textContent="Delete account"},5000)}
};

/* ---- onboarding ---- */
var ALL=[0,1,2,3,4,5,6],WK=[1,2,3,4,5],packSel="starter";
var PACKS=[
{id:"starter",name:"Balanced starter",d:"Reading, movement and learning",habits:[]},
{id:"study",name:"Study and skills",d:"Daily practice and a weekly deep dive",habits:[{n:"Practice for 25 minutes",m:"Practice for five minutes",d:ALL,c:true},{n:"Review yesterday’s notes",m:"Read one page of notes",d:WK,c:false},{n:"Weekly deep dive",m:"Outline the topic",d:[6],c:false}]},
{id:"health",name:"Health and fitness",d:"Movement, water and sleep",habits:[{n:"Move for 30 minutes",m:"Walk for five minutes",d:ALL,c:true},{n:"Drink enough water",m:"Drink one glass",d:ALL,c:false},{n:"Wind down before bed",m:"Put screens away for 10 minutes",d:ALL,c:false}]},
{id:"calm",name:"Calm and focus",d:"Meditation, journaling, a screen-free hour",habits:[{n:"Meditate",m:"Take three slow breaths",d:ALL,c:true},{n:"Write in a journal",m:"Write one sentence",d:ALL,c:false},{n:"One screen-free hour",m:"Ten minutes without your phone",d:ALL,c:false}]},
{id:"blank",name:"Start empty",d:"Add your own habits later",habits:[]}];
function renderPacks(){
  var pk=$("packs");pk.textContent="";
  PACKS.forEach(function(p){var b=el("button","pack");b.append(el("b","",p.name),el("span","",p.d));b.setAttribute("aria-pressed",String(packSel===p.id));b.onclick=function(){packSel=p.id;renderPacks()};pk.append(b)});
}
function openGate(){
  if(Y.on&&!Y.uid){var g=$("gate");renderLooks();if(g.showModal&&!g.open)g.showModal()}
  else openWelcome("");
}
function closeGate(){var g=$("gate");if(g.open)g.close()}
function openWelcome(pre){
  var w=$("welcome");if(!w.showModal||w.open)return;
  $("wName").value=S.name||pre||"";renderPacks();renderLooks();w.showModal();
  setTimeout(function(){$("wName").focus()},50);
}
$("gGoogle").onclick=function(){startSync(true)};
$("gLocal").onclick=function(){closeGate();openWelcome("")};
function finishWelcome(){
  S.name=cap($("wName").value).slice(0,40);
  var p=PACKS.filter(function(x){return x.id===packSel})[0];
  if(p&&p.id!=="starter")S.habits=p.habits.map(function(h,i){return{id:uid()+i,name:h.n,min:h.m,days:h.d.slice(),core:!!h.c,from:dk(today),end:""}});
  S.onboarded=true;save();$("welcome").close();renderAll();
}
$("wGo").onclick=finishWelcome;
$("wName").onkeydown=function(e){if(e.key==="Enter")finishWelcome()};

/* ---- install as an app ---- */
var deferredInstall=null;
addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferredInstall=e;$("pwaBtn").hidden=false});
addEventListener("appinstalled",function(){deferredInstall=null;$("pwaBtn").hidden=true;toast("Daily was installed.")});
$("pwaBtn").onclick=function(){if(!deferredInstall)return;deferredInstall.prompt();deferredInstall=null;$("pwaBtn").hidden=true};
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(function(){});

/* ---- look: theme and accent (stored per device) ---- */
var PALETTES=[["activity","Activity"],["ocean","Ocean"],["sunset","Sunset"],["aurora","Aurora"],["berry","Berry"],["forest","Forest"]];
var HUES=[["mono","Mono"],["red","Red"],["orange","Orange"],["green","Green"],["teal","Teal"],["blue","Blue"],["purple","Purple"],["pink","Pink"]];
var look={scheme:"auto",mode:"colour",palette:"activity",hue:"blue"};
function loadLook(){
  try{
    var raw=localStorage.getItem("habits-look");
    if(raw){var s=JSON.parse(raw);if(s&&typeof s==="object")["scheme","mode","palette","hue"].forEach(function(k){if(typeof s[k]==="string"&&/^[a-z]{1,12}$/.test(s[k]))look[k]=s[k]})}
    else{var t=localStorage.getItem("habits-theme");if(t==="light"||t==="dark")look.scheme=t}
  }catch(e){}
}
function isDark(){return look.scheme==="dark"||(look.scheme!=="light"&&!!(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches))}
function applyLook(){
  var r=document.documentElement,d=isDark();
  r.dataset.theme=d?"dark":"light";r.dataset.mode=look.mode;r.dataset.palette=look.palette;r.dataset.hue=look.hue;
  var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?"#000000":"#f3f1ed");
}
function setLook(p){Object.assign(look,p);try{localStorage.setItem("habits-look",JSON.stringify(look))}catch(e){}applyLook();renderLooks()}
function buildLook(box,mini){
  box.textContent="";
  var row=el("div","lk-row");
  [["dark","Dark"],["light","Light"],["auto","Auto"]].forEach(function(x){
    var b=el("button","lkc");b.append(el("span","pv pv-"+x[0]),x[1]);b.setAttribute("aria-pressed",String(look.scheme===x[0]));b.setAttribute("data-k","scheme:"+x[0]);
    b.onclick=function(){setLook({scheme:x[0]})};row.append(b);
  });
  box.append(row);
  if(mini)return;
  var seg=el("div","seg");seg.setAttribute("role","group");seg.setAttribute("aria-label","Accent style");
  [["colour","Colourful"],["shades","One colour"]].forEach(function(x){
    var b=el("button","",x[1]);b.setAttribute("aria-pressed",String(look.mode===x[0]));b.setAttribute("data-k","mode:"+x[0]);
    b.onclick=function(){setLook({mode:x[0]})};seg.append(b);
  });
  var sw=el("div","lk-sw");
  if(look.mode==="colour")PALETTES.forEach(function(x){
    var b=el("button","sw3");b.setAttribute("data-palette",x[0]);b.setAttribute("aria-label",x[1]+" colours");b.title=x[1];b.append(el("i"),el("i"),el("i"));
    b.setAttribute("aria-pressed",String(look.palette===x[0]));b.setAttribute("data-k","palette:"+x[0]);b.onclick=function(){setLook({palette:x[0]})};sw.append(b);
  });
  else HUES.forEach(function(x){
    var b=el("button","sw1");b.setAttribute("data-hue",x[0]);b.setAttribute("aria-label",x[1]);b.title=x[1];b.append(el("i"));
    b.setAttribute("aria-pressed",String(look.hue===x[0]));b.setAttribute("data-k","hue:"+x[0]);b.onclick=function(){setLook({hue:x[0]})};sw.append(b);
  });
  box.append(seg,el("p","lk-label",look.mode==="colour"?"Choose a colour set":"Choose a main colour"),sw);
}
function renderLooks(){
  var ae=document.activeElement,fk=ae&&ae.getAttribute?ae.getAttribute("data-k"):null,fb=ae&&ae.closest?ae.closest(".lk"):null,fid=fb&&fb.id;
  ["lookG","lookW","lookS"].forEach(function(id){buildLook($(id),id==="lookG")});
  if(fk&&fid){var n=document.querySelector("#"+fid+' [data-k="'+fk+'"]');if(n)n.focus()}
}
loadLook();applyLook();
if(window.matchMedia)try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){if(look.scheme==="auto")applyLook()})}catch(e){}
renderAll();
if(Y.on){Y.fbP=makeFB();Y.fbP.then(function(f){Y.fb=f},function(){Y.fbP=null});if(Y.saved)startSync(false)}
if(!S.onboarded&&!(Y.on&&Y.saved))openGate();
setInterval(function(){var n=new Date();n.setHours(0,0,0,0);if(dk(n)===dk(today))return;
  if(sel===dk(today)){sel=dk(n);view=new Date(n.getFullYear(),n.getMonth(),1)}today=n;renderAll()},60000);
try{if(!Y.saved&&Object.keys(S.log).length>7&&(!S.lastBackup||(today-parse(S.lastBackup))/864e5>14)&&localStorage.getItem("habits-remind")!==dk(today)){localStorage.setItem("habits-remind",dk(today));toast("Back up your data from Settings.")}}catch(e){}