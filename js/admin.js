let api="",token="",currentView="dashboard",cache={};
const $=id=>document.getElementById(id);
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function callApi(params){return new Promise((resolve,reject)=>{const cb="admincb_"+Date.now()+"_"+Math.floor(Math.random()*9999),s=document.createElement("script"),t=setTimeout(()=>{clean();reject(Error("หมดเวลาการเชื่อมต่อ"));},15000);function clean(){clearTimeout(t);delete window[cb];s.remove();}window[cb]=d=>{clean();d?.ok?resolve(d.data):reject(Error(d?.error||"เกิดข้อผิดพลาด"));};s.src=api+"?"+new URLSearchParams({...params,token,callback:cb});s.onerror=()=>{clean();reject(Error("เชื่อมต่อ Apps Script ไม่สำเร็จ"));};document.body.appendChild(s);});}
async function login(){
 api=$("apiUrl").value.trim();const password=$("password").value;
 if(!api||!/^https:\/\/script\.google\.com\/macros\/s\//.test(api)){Swal.fire("กรุณาตรวจสอบ","ใส่ URL ของ Apps Script Web App ให้ถูกต้อง","warning");return;}
 try{const d=await new Promise((resolve,reject)=>{const cb="login_"+Date.now(),s=document.createElement("script"),t=setTimeout(()=>{delete window[cb];s.remove();reject(Error("หมดเวลารอ"));},15000);window[cb]=x=>{clearTimeout(t);delete window[cb];s.remove();x?.ok?resolve(x.data):reject(Error(x?.error||"เข้าสู่ระบบไม่สำเร็จ"));};s.src=api+"?"+new URLSearchParams({action:"login",password,callback:cb});s.onerror=()=>reject(Error("เชื่อมต่อไม่ได้"));document.body.appendChild(s);});token=d.token;localStorage.setItem("watApiUrl",api);$("loginPanel").classList.add("d-none");$("adminApp").classList.remove("d-none");render();}
 catch(e){Swal.fire("เข้าสู่ระบบไม่สำเร็จ",e.message,"error");}
}
$("loginBtn").addEventListener("click",login);$("password").addEventListener("keydown",e=>{if(e.key==="Enter")login();});
$("logoutBtn").addEventListener("click",()=>{token="";$("adminApp").classList.add("d-none");$("loginPanel").classList.remove("d-none");});
$("apiUrl").value=localStorage.getItem("watApiUrl")||"";
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-view]").forEach(x=>x.classList.remove("active"));b.classList.add("active");currentView=b.dataset.view;render();}));

async function render(){
 const host=$("adminContent");host.innerHTML='<div class="text-center p-5">กำลังโหลด...</div>';
 try{
  if(currentView==="dashboard"){
   const types=["activities","missions","people","pages"];for(const t of types)cache[t]=await callApi({action:"list",type:t});
   host.innerHTML=`<div class="admin-toolbar"><div><h3>ภาพรวมเว็บไซต์</h3><div class="text-secondary">ยินดีต้อนรับสู่ระบบจัดการเว็บไซต์วัด</div></div></div><div class="row g-3">${types.map(t=>`<div class="col-6 col-xl-3"><div class="admin-panel"><div class="text-secondary">${label(t)}</div><div class="display-5 fw-bold text-temple">${cache[t].length}</div><small>รายการทั้งหมด</small></div></div>`).join("")}</div><div class="admin-panel mt-4"><h5>เริ่มต้นใช้งาน</h5><p class="mb-0">เลือกเมนูด้านซ้ายเพื่อเพิ่มข่าว กิจกรรม ภารกิจ บุคลากร และแก้ไขเนื้อหาหน้าประวัติวัด ข้อมูลจะบันทึกลง Google Sheets</p></div>`;
  }else{await renderTable(currentView);}
 }catch(e){host.innerHTML=`<div class="alert alert-danger">${esc(e.message)}</div>`;}
}
function label(t){return ({activities:"ข่าวสาร / กิจกรรม",missions:"ภารกิจของวัด",people:"บุคลากร",pages:"เนื้อหาเว็บไซต์"})[t]||t;}
async function renderTable(type){
 const items=await callApi({action:"list",type});cache[type]=items;
 const fields=type==="activities"?["title","date","location","description","image","status"]:type==="missions"?["title","description","image","status"]:type==="people"?["title","category","image","status"]:["key","title","content","status"];
 $("adminContent").innerHTML=`<div class="admin-toolbar"><div><h3>${label(type)}</h3><div class="text-secondary">เพิ่ม แก้ไข ลบ และกำหนดสถานะการเผยแพร่</div></div><button class="btn btn-temple" id="addBtn"><i class="bi bi-plus-lg"></i> เพิ่มรายการ</button></div><div class="admin-panel table-responsive"><table class="table admin-table"><thead><tr><th>รายการ</th><th>รายละเอียด</th><th>สถานะ</th><th class="text-end">จัดการ</th></tr></thead><tbody>${items.map((x,i)=>`<tr><td class="fw-semibold">${esc(x.title||x.key||"-")}</td><td>${esc((x.date||x.category||x.location||x.description||x.content||"").slice(0,85))}</td><td><span class="badge ${x.status==="published"?"text-bg-success":"text-bg-secondary"}">${x.status==="published"?"เผยแพร่":"ฉบับร่าง"}</span></td><td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" data-edit="${i}">แก้ไข</button><button class="btn btn-sm btn-outline-danger" data-delete="${esc(x.id)}">ลบ</button></td></tr>`).join("")||'<tr><td colspan="4" class="text-center text-secondary">ยังไม่มีข้อมูล</td></tr>'}</tbody></table></div>`;
 $("addBtn").onclick=()=>editItem(type,null,fields);
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editItem(type,items[Number(b.dataset.edit)],fields));
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteItem(type,b.dataset.delete));
}
async function editItem(type,item,fields){
 const labels={title:"ชื่อเรื่อง / ชื่อบุคลากร",date:"วันที่ (เช่น 12 สิงหาคม 2569)",location:"สถานที่",description:"รายละเอียด",image:"URL รูปภาพ (Google Drive หรือ URL สาธารณะ)",status:"สถานะ",category:"ตำแหน่ง / หมวดหมู่",key:"รหัสเนื้อหา (เช่น history)",content:"เนื้อหา"};
 const form=fields.map(k=>`<div class="mb-3 text-start"><label class="form-label">${labels[k]||k}</label>${k==="description"||k==="content"?`<textarea id="f_${k}" class="form-control" rows="3">${esc(item?.[k]||"")}</textarea>`:k==="status"?`<select id="f_${k}" class="form-select"><option value="draft" ${item?.status!=="published"?"selected":""}>ฉบับร่าง</option><option value="published" ${item?.status==="published"?"selected":""}>เผยแพร่</option></select>`:`<input id="f_${k}" class="form-control" value="${esc(item?.[k]||"")}">${k==="image"?`<input id="imageFile" type="file" class="form-control mt-2" accept="image/jpeg,image/png,image/webp,image/gif"><div class="muted-note mt-1">อัปโหลด Google Drive: JPG/PNG/WEBP/GIF ไม่เกิน 5 MB</div><div id="uploadStatus" class="small mt-1"></div>`:""}`}</div>`).join("");
 const result=await Swal.fire({title:item?"แก้ไขข้อมูล":"เพิ่มข้อมูลใหม่",html:`<div style="max-height:55vh;overflow:auto;padding:4px">${form}</div>`,width:650,showCancelButton:true,confirmButtonText:"บันทึก",cancelButtonText:"ยกเลิก",
 didOpen:()=>{const input=document.getElementById("imageFile");if(input)input.addEventListener("change",async()=>{if(input.files?.[0]){const status=document.getElementById("uploadStatus");status.textContent="กำลังอัปโหลดภาพ...";try{const url=await uploadImage(input.files[0]);document.getElementById("f_image").value=url;status.textContent="อัปโหลดสำเร็จ ระบบใส่ URL ให้แล้ว";}catch(e){status.textContent=e.message;}}});},
 preConfirm:()=>{const data={};for(const k of fields)data[k]=document.getElementById("f_"+k).value.trim();if(!data.title&&!data.key){Swal.showValidationMessage("กรุณากรอกชื่อรายการ");return false;}return data;}});
 if(!result.isConfirmed)return;
 try{await callApi({action:"save",type,id:item?.id||"",record:JSON.stringify(result.value)});await Swal.fire("บันทึกแล้ว","ข้อมูลถูกส่งไปยัง Google Sheets แล้ว","success");renderTable(type);}
 catch(e){Swal.fire("บันทึกไม่สำเร็จ",e.message,"error");}
}
async function uploadImage(file){
 if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type))throw Error("ไฟล์ต้องเป็น JPG, PNG, WEBP หรือ GIF");
 if(file.size>5*1024*1024)throw Error("ไฟล์ต้องมีขนาดไม่เกิน 5 MB");
 return new Promise((resolve,reject)=>{
  const frameName="watUploadFrame_"+Date.now(),iframe=document.createElement("iframe");
  iframe.name=frameName;iframe.style.display="none";document.body.appendChild(iframe);
  const form=document.createElement("form");form.method="POST";form.enctype="multipart/form-data";form.target=frameName;form.action=api;form.style.display="none";
  const action=document.createElement("input");action.name="action";action.value="upload";
  const auth=document.createElement("input");auth.name="token";auth.value=token;
  const fileInput=document.createElement("input");fileInput.type="file";fileInput.name="imageFile";
  const transfer=new DataTransfer();transfer.items.add(file);fileInput.files=transfer.files;
  form.append(action,auth,fileInput);document.body.appendChild(form);
  const timeout=setTimeout(()=>finish(Error("หมดเวลารอการอัปโหลด")),45000);
  function finish(err,data){clearTimeout(timeout);window.removeEventListener("message",onMessage);form.remove();iframe.remove();err?reject(err):resolve(data.url);}
  function onMessage(event){if(event.source!==iframe.contentWindow||event.data?.type!=="WAT_DRIVE_UPLOAD")return;const d=event.data.payload;d?.ok?finish(null,d):finish(Error(d?.error||"อัปโหลดไม่สำเร็จ"));}
  window.addEventListener("message",onMessage);form.submit();
 });
}
async function deleteItem(type,id){
 const r=await Swal.fire({title:"ยืนยันการลบ?",text:"รายการนี้จะถูกลบออกจากฐานข้อมูล",icon:"warning",showCancelButton:true,confirmButtonText:"ลบรายการ",cancelButtonText:"ยกเลิก"});
 if(!r.isConfirmed)return;try{await callApi({action:"remove",type,id});await Swal.fire("ลบแล้ว","","success");renderTable(type);}catch(e){Swal.fire("เกิดข้อผิดพลาด",e.message,"error");}
}
