const API = window.WAT_API_URL || "";
document.getElementById("year").textContent = new Date().getFullYear();

function apiGet(params){
  return new Promise((resolve,reject)=>{
    if(!API){reject(new Error("ยังไม่ได้ตั้งค่า API"));return;}
    const cb="watcb_"+Date.now()+"_"+Math.floor(Math.random()*10000);
    const script=document.createElement("script");
    const timer=setTimeout(()=>{cleanup();reject(new Error("หมดเวลารอข้อมูล"));},12000);
    function cleanup(){clearTimeout(timer);delete window[cb];script.remove();}
    window[cb]=(data)=>{cleanup();data && data.ok ? resolve(data.data) : reject(new Error(data?.error||"เกิดข้อผิดพลาด"));};
    script.src=API+"?"+new URLSearchParams({...params,callback:cb});
    script.onerror=()=>{cleanup();reject(new Error("เชื่อมต่อข้อมูลไม่สำเร็จ"));};
    document.body.appendChild(script);
  });
}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function cardImage(url){return url?`<img src="${esc(url)}" class="img-fluid rounded mb-3" alt="" style="width:100%;height:170px;object-fit:cover">`:"";}
function showItems(id,items,kind){
 const el=document.getElementById(id); if(!el)return;
 if(!items?.length){el.innerHTML='<div class="col-12 text-center text-secondary">ยังไม่มีข้อมูลเผยแพร่</div>';return;}
 el.innerHTML=items.map(x=>{
  if(kind==="person")return `<div class="col-6 col-md-4 col-lg-3"><div class="person-card"><div class="person-avatar"><i class="bi bi-person"></i></div><h5>${esc(x.title)}</h5><small>${esc(x.category||"")}</small></div></div>`;
  if(kind==="mission")return `<div class="col-md-4"><div class="mission-card"><i class="bi bi-flower1"></i><h5>${esc(x.title)}</h5><p>${esc(x.description||"")}</p></div></div>`;
  return `<div class="col-md-6 col-lg-4"><article class="activity-card">${cardImage(x.image)}<div class="date"><i class="bi bi-calendar-event"></i> ${esc(x.date||"")}</div><h5 class="mt-2">${esc(x.title)}</h5><p>${esc(x.description||"")}</p>${x.location?`<small class="text-secondary"><i class="bi bi-geo-alt"></i> ${esc(x.location)}</small>`:""}</article></div>`;
 }).join("");
}
async function loadPublic(){
 if(!API){document.getElementById("activityList").innerHTML='<div class="col-12 text-center text-secondary">เว็บไซต์กำลังแสดงข้อมูลเบื้องต้น หากต้องการข้อมูลล่าสุด ให้ผู้ดูแลตั้งค่า Apps Script URL ในไฟล์ js/public.js หรือหน้า admin</div>';return;}
 try{
  const [activities,missions,people,pages]=await Promise.all(["activities","missions","people","pages"].map(type=>apiGet({action:"list",type,public:"1"})));
  showItems("activityList",activities,"activity");showItems("missionList",missions,"mission");showItems("peopleList",people,"person");
  const history=pages.find(p=>p.key==="history");if(history?.content)document.getElementById("historyText").textContent=history.content;
 }catch(e){console.warn(e);document.getElementById("activityList").innerHTML='<div class="col-12 text-center text-secondary">ไม่สามารถโหลดข้อมูลล่าสุดได้ กำลังแสดงข้อมูลพื้นฐานของเว็บไซต์</div>';}
}
loadPublic();
