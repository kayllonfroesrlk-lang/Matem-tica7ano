const DEF_BOOK="https://pnld-pro.moderna.com.br/wp-content/uploads/2025/08/EDIT-Superacao-Matematica-7-ano-.pdf";
const DEF_SB_URL="https://etjrofigeocrymvpunlg.supabase.co";
const DEF_SB_KEY="sb_publishable_HhrnK9_vtRKbwOxws-z4Zw_sbYaSzfF";
const DEF_API="/api/ai";
const VIEW_MAP={"Início":"home","Biblioteca":"bib","Tutor IA":"chat","Tutor por Voz":"voice","Resolver atividades":"chat","Quiz Interativo":"quiz","Resumos":"resumo","Calculadora":"calc","Histórico":"hist","Conhecimentos gerais":"general","Meu aprendizado":"learn"};
let curImg=null,camStream=null,facing="environment",pdfDoc=null,activePdfUrl="",history=[],sb=null,toastTimer;
let sessionId="atv_"+Date.now();
window._booksMap={};window._chatQuizzes=[];

function notify(m){const t=document.getElementById("toast");t.textContent=m;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2800)}

window.addEventListener("DOMContentLoaded",()=>{
  if(localStorage.getItem("m7_light")==="1") applyTheme(true);
  const ep=localStorage.getItem("m7_api_ep")||DEF_API;
  document.getElementById("apiEndpoint").value=ep;
  document.getElementById("vApiUrl").value=localStorage.getItem("m7_voice_ep")||ep;
  document.getElementById("modelSel").value=localStorage.getItem("m7_mod")||"gemini-4-hydrogen";
  document.getElementById("vRate").value=localStorage.getItem("m7_vrate")||"1";
  document.getElementById("bookUrl").value=localStorage.getItem("m7_book")||DEF_BOOK;
  document.getElementById("bookTitle").value=localStorage.getItem("m7_btitle")||"SuperAÇÃO! 7º Ano";
  document.getElementById("sbUrl").value=localStorage.getItem("m7_sb_url")||DEF_SB_URL;
  document.getElementById("sbKey").value=localStorage.getItem("m7_sb_key")||DEF_SB_KEY;
  updateActiveBookPill();initSupabase();resetChatUI();loadBooks();loadHomeRecent();
  const vs=document.createElement("script");vs.src="voice.js";document.body.appendChild(vs);
});

document.querySelectorAll("[data-page]").forEach(el=>el.addEventListener("click",()=>goPage(el.dataset.page)));
document.getElementById("chatInput").addEventListener("keydown",e=>{if(e.key==="Enter")sendMsg()});
document.getElementById("galFile").addEventListener("change",onFile);
document.getElementById("camFile").addEventListener("change",onFile);
document.getElementById("pdfUpFile").addEventListener("change",uploadPdfBook);
document.getElementById("searchInput").addEventListener("input",e=>{
  const q=e.target.value.trim().toLocaleLowerCase("pt-BR");
  if(q&&!document.getElementById("view-home").classList.contains("active")) goPage("Início");
  let c=0;document.querySelectorAll(".feature").forEach(card=>{const ok=card.innerText.toLocaleLowerCase("pt-BR").includes(q);card.style.display=ok?"":"none";if(ok)c++});
  if(q&&c===0) notify("Nenhuma ferramenta encontrada.");
});

function goPage(page){
  const v=VIEW_MAP[page]||"home";
  if(v!=="voice"&&typeof stopSpeaking==="function") stopSpeaking();
  document.querySelectorAll(".view").forEach(x=>x.classList.remove("active"));
  document.getElementById("view-"+v).classList.add("active");
  document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x.dataset.page===page));
  if(page==="Resolver atividades") document.getElementById("chatTitle").textContent="📷 Resolver Atividades";
  else if(page==="Tutor IA") document.getElementById("chatTitle").textContent="🤖 Tutor IA";
  if(v==="hist") loadHistory();if(v==="learn") loadStats();if(v==="home") loadHomeRecent();
  if(v==="quiz"&&typeof loadSavedQuizzes==="function") loadSavedQuizzes();
  window.scrollTo({top:0,behavior:"smooth"});
}
function applyTheme(light){document.body.classList.toggle("light",light);document.getElementById("themeBtn").textContent=light?"🌙":"☀️"}
function toggleTheme(){const l=!document.body.classList.contains("light");localStorage.setItem("m7_light",l?"1":"0");applyTheme(l);notify(l?"Modo claro ativado":"Modo escuro StudyHub ativado")}
function openSettings(){goPage("Tutor IA");const b=document.getElementById("cfgBox");b.open=true;setTimeout(()=>b.scrollIntoView({behavior:"smooth"}),120)}
function updateActiveBookPill(){document.getElementById("activeBookPill").textContent="📘 Livro ativo: "+(document.getElementById("bookTitle").value.trim()||"Livro selecionado")}

function getApiUrl(preferVoice){
  if(preferVoice) return (document.getElementById("vApiUrl").value||localStorage.getItem("m7_voice_ep")||DEF_API).trim()||DEF_API;
  return (document.getElementById("apiEndpoint").value||localStorage.getItem("m7_api_ep")||DEF_API).trim()||DEF_API;
}
async function testServerApi(){
  const ep=getApiUrl(document.getElementById("view-voice").classList.contains("active"));
  try{const r=await fetch(ep),d=await r.json();notify(d.configured?"🟢 "+d.message:"⚠️ "+d.message)}
  catch{notify("❌ Não foi possível conectar em "+ep)}
}
async function callBackendAI({contents,systemInstruction,useUrlContext,model,preferVoice}){
  const ep=getApiUrl(preferVoice),body={contents,model:model||document.getElementById("modelSel").value||"gemini-4-hydrogen",systemInstruction,useUrlContext:!!useUrlContext};
  const r=await fetch(ep,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  return {ok:r.ok,status:r.status,data:await r.json().catch(()=>({}))};
}

function initSupabase(){
  const u=(localStorage.getItem("m7_sb_url")||DEF_SB_URL).trim(),k=(localStorage.getItem("m7_sb_key")||DEF_SB_KEY).trim();
  sb=(u&&k&&window.supabase?.createClient)?window.supabase.createClient(u,k):null;
  document.getElementById("cfgBadge").textContent=`(API: ${getApiUrl()} | ${sb?"Supabase 🟢":"Supabase ⚪"})`;
}
function saveCfg(){
  const ep=document.getElementById("apiEndpoint").value.trim()||DEF_API;
  localStorage.setItem("m7_api_ep",ep);localStorage.setItem("m7_voice_ep",ep);document.getElementById("vApiUrl").value=ep;
  localStorage.setItem("m7_mod",document.getElementById("modelSel").value);
  localStorage.setItem("m7_sb_url",document.getElementById("sbUrl").value.trim());localStorage.setItem("m7_sb_key",document.getElementById("sbKey").value.trim());
  initSupabase();loadBooks();loadHomeRecent();if(typeof loadSavedQuizzes==="function")loadSavedQuizzes();
  document.getElementById("saveMsg").textContent="✔ Configurações salvas!";notify("Configurações salvas!");
  setTimeout(()=>{document.getElementById("saveMsg").textContent=""},3000);
}
function toggleKeys(){const el=document.getElementById("sbKey");el.type=el.type==="password"?"text":"password"}
function showBookMsg(t,err){const m=document.getElementById("bookMsg");m.style.color=err?"var(--red)":"var(--grn)";m.textContent=t}

// BIBLIOTECA SUPABASE
async function loadBooks(){
  const sel=document.getElementById("savedBooksSel");if(!sb){sel.innerHTML=`<option value="">Supabase não conectado</option>`;return}
  const {data,error}=await sb.from("livros_salvos").select("*").order("id",{ascending:false});
  if(error){sel.innerHTML=`<option value="">Erro ao carregar livros</option>`;return}
  window._booksMap={};if(!data.length){sel.innerHTML=`<option value="">Nenhum livro salvo ainda</option>`;return}
  sel.innerHTML=`<option value="">-- Escolha um livro salvo (${data.length}) --</option>`;
  data.forEach(b=>{window._booksMap[b.id]=b;const o=document.createElement("option");o.value=b.id;o.textContent=`${b.tipo==="pdf"?"📄 [PDF]":"🔗 [Link]"} ${b.titulo}`;sel.appendChild(o)});
}
async function saveBookLink(){
  const url=document.getElementById("bookUrl").value.trim();let titulo=document.getElementById("bookTitle").value.trim();
  if(!url) return showBookMsg("Cole o link do livro primeiro.",true);
  if(!titulo){try{titulo=new URL(url).hostname.replace("www.","")}catch{titulo="Meu Livro"}}
  localStorage.setItem("m7_book",url);localStorage.setItem("m7_btitle",titulo);updateActiveBookPill();
  if(!sb) return showBookMsg("Link salvo no navegador.");showBookMsg("⏳ Salvando link...");
  const {error}=await sb.from("livros_salvos").insert([{titulo,tipo:"link",url,storage_path:null}]);
  if(error) return showBookMsg("Erro: "+error.message,true);
  showBookMsg(`✔ Livro "${titulo}" salvo!`);notify(`Livro "${titulo}" salvo!`);loadBooks();
}
async function uploadPdfBook(e){
  const file=e.target.files[0];e.target.value="";if(!file)return;
  if(!sb) return showBookMsg("Conecte o Supabase primeiro.",true);
  if(file.size>50*1024*1024) return showBookMsg("PDF maior que 50 MB. Adicione por Link!",true);
  const titulo=document.getElementById("bookTitle").value.trim()||file.name.replace(/\.pdf$/i,"");
  const path=`${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;showBookMsg("⏳ Enviando PDF para o Supabase...");
  try{
    if(window.pdfjsLib){pdfDoc=await pdfjsLib.getDocument({data:await file.arrayBuffer(),disableWorker:true}).promise;document.getElementById("pdfMsg").textContent=`✔ PDF "${titulo}" pronto (${pdfDoc.numPages} págs).`}
    const {error:upErr}=await sb.storage.from("livros").upload(path,file,{contentType:"application/pdf",upsert:false});if(upErr) throw upErr;
    const publicUrl=sb.storage.from("livros").getPublicUrl(path).data.publicUrl;
    const {error:dbErr}=await sb.from("livros_salvos").insert([{titulo,tipo:"pdf",url:publicUrl,storage_path:path}]);if(dbErr) throw dbErr;
    document.getElementById("bookTitle").value=titulo;document.getElementById("bookUrl").value=publicUrl;activePdfUrl=publicUrl;
    localStorage.setItem("m7_book",publicUrl);localStorage.setItem("m7_btitle",titulo);updateActiveBookPill();
    showBookMsg(`✔ PDF "${titulo}" salvo!`);notify(`PDF "${titulo}" salvo!`);loadBooks();
  }catch(err){showBookMsg("Erro no upload: "+err.message,true)}
}
function useSelectedBook(){
  const id=document.getElementById("savedBooksSel").value,b=window._booksMap[id];if(!b)return;
  document.getElementById("bookTitle").value=b.titulo;document.getElementById("bookUrl").value=b.url;
  localStorage.setItem("m7_book",b.url);localStorage.setItem("m7_btitle",b.titulo);updateActiveBookPill();pdfDoc=null;
  if(b.tipo==="pdf"||/\.pdf($|\?)/i.test(b.url)){activePdfUrl=b.url;document.getElementById("pdfMsg").textContent=`📄 PDF ativo: "${b.titulo}". Digite a página!`}
  else activePdfUrl="";
  showBookMsg(`✔ Usando agora: ${b.titulo}`);notify(`Livro ativo: ${b.titulo}`);
}
async function deleteSelectedBook(){
  const id=document.getElementById("savedBooksSel").value,b=window._booksMap[id];if(!b||!sb||!confirm(`Apagar "${b.titulo}"?`))return;
  if(b.storage_path) await sb.storage.from("livros").remove([b.storage_path]);
  await sb.from("livros_salvos").delete().eq("id",b.id);showBookMsg("Livro removido.");notify("Livro apagado.");loadBooks();
}
function openBook(){const u=document.getElementById("bookUrl").value.trim(),p=document.getElementById("bookPage").value.trim();if(!u)return notify("Escolha ou cole um livro.");localStorage.setItem("m7_book",u);window.open(p?u+"#page="+p:u,"_blank","noopener")}

// CÂMERA E FOTO
async function startCam(){
  stopCam();if(!navigator.mediaDevices?.getUserMedia) return document.getElementById("camFile").click();
  try{camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:false});document.getElementById("camVideo").srcObject=camStream;document.getElementById("camBox").style.display="block"}
  catch{document.getElementById("camFile").click()}
}
function flipCam(){facing=facing==="environment"?"user":"environment";startCam()}
function stopCam(){if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null}document.getElementById("camBox").style.display="none"}
function snapCam(){const v=document.getElementById("camVideo");if(!v.videoWidth)return;drawResized(v,v.videoWidth,v.videoHeight);stopCam()}
function onFile(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=ev=>{const i=new Image();i.onload=()=>drawResized(i,i.width,i.height);i.src=ev.target.result};r.readAsDataURL(f)}
function drawResized(src,w,h){
  const max=1400;if(w>max||h>max){if(w>h){h=Math.round(h*max/w);w=max}else{w=Math.round(w*max/h);h=max}}
  const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(src,0,0,w,h);
  const dataUrl=c.toDataURL("image/jpeg",0.82);curImg={mimeType:"image/jpeg",base64:dataUrl.split(",")[1],dataUrl};
  const p=document.getElementById("previewImg");p.src=dataUrl;p.style.display="inline-block";
  document.getElementById("togglePhotoBtn").textContent="🙈 Ocultar";document.getElementById("previewBox").style.display="block";document.getElementById("errMsg").style.display="none";
}
function togglePhoto(){const p=document.getElementById("previewImg"),b=document.getElementById("togglePhotoBtn"),h=p.style.display==="none";p.style.display=h?"inline-block":"none";b.textContent=h?"🙈 Ocultar":"👁️ Mostrar"}
function clearPhoto(){curImg=null;document.getElementById("galFile").value="";document.getElementById("camFile").value="";document.getElementById("previewBox").style.display="none"}
function openModal(src){document.getElementById("modalImg").src=src;document.getElementById("photoModal").style.display="flex"}
function closeModal(){document.getElementById("photoModal").style.display="none"}
function togglePdf(){document.getElementById("pdfBox").classList.toggle("hidden")}
async function sendPdfPage(){
  const n=parseInt(document.getElementById("pdfPage").value,10),urlBook=document.getElementById("bookUrl").value.trim(),pdfSource=activePdfUrl||(/\.pdf($|\?)/i.test(urlBook)?urlBook:"");
  if(!pdfDoc&&!pdfSource) return showErr("Envie ou selecione um PDF na Biblioteca!");if(!n||n<1) return showErr("Digite um número de página válido.");
  const msg=document.getElementById("pdfMsg");
  try{
    if(!pdfDoc){if(!window.pdfjsLib)return showErr("Leitor de PDF indisponível.");msg.textContent="⏳ Abrindo PDF...";pdfDoc=await pdfjsLib.getDocument(pdfSource).promise}
    if(n>pdfDoc.numPages) return showErr(`Página inválida (1 a ${pdfDoc.numPages}).`);
    msg.textContent=`✔ PDF pronto (${pdfDoc.numPages} págs).`;
    const txt=(await(await pdfDoc.getPage(n)).getTextContent()).items.map(i=>i.str).join(" ").replace(/\s+/g," ").trim();
    sendMsg(`Leia e explique a página ${n} do livro:\n${txt}`,`📄 Página ${n} do PDF enviada.`);
  }catch(err){showErr("Erro ao abrir PDF direto (use Foto/Print). "+err.message)}
}

// CHAT + QUIZ INTEGRADO
function resetChatUI(){history=[];sessionId="atv_"+Date.now();document.getElementById("chatBox").innerHTML=`<div class="msg msg-bot"><div class="msg-who">Tutor IA</div>Olá! Tire uma foto da página, abra seu livro ou mande sua dúvida aqui. Quando quiser testar o que aprendeu, peça: <strong>"faz um quiz sobre isso"</strong>! 😊</div>`;document.getElementById("urlNote").textContent=""}
function clearChat(){clearPhoto();resetChatUI();notify("Nova conversa iniciada")}
function fillChat(t){const el=document.getElementById("chatInput");el.value=t;el.focus()}
function askTopic(p){goPage("Tutor IA");sendMsg(p)}

function addBubble(role,text,imgUrl,quizArr){
  const box=document.getElementById("chatBox"),div=document.createElement("div");div.className="msg "+(role==="user"?"msg-user":"msg-bot");
  let html=`<div class="msg-who">${role==="user"?"Você":"Tutor IA"}</div>`;
  if(imgUrl) html+=`<img class="msg-img" src="${imgUrl}" onclick="openModal(this.src)" />`;
  html+=role==="user"?escHtml(text).replace(/\n/g,"<br>"):formatMd(text);
  if(quizArr&&quizArr.length){
    const qid=window._chatQuizzes.push(quizArr)-1;
    html+=`<div style="margin-top:8px"><button type="button" class="btn btn-pri btn-sm" onclick="openChatQuiz(${qid})">🎯 Abrir este Quiz (${quizArr.length} questões)</button></div>`;
  }
  div.innerHTML=html;box.appendChild(div);box.scrollTop=box.scrollHeight;
}
function openChatQuiz(qid){
  const arr=window._chatQuizzes[qid];if(!arr||!arr.length)return;
  qList=arr;qFromChat=true;qCurrentTheme=arr[0]?.tag||"Tema da conversa";
  document.getElementById("quizSub").textContent=`🎯 Quiz gerado sobre o assunto do chat: ${qCurrentTheme}`;
  goPage("Quiz Interativo");launchQuiz();notify(`🎯 Quiz sobre "${qCurrentTheme}" pronto!`);
}
function tryExtractQuiz(text){
  let m=text.match(/\[QUIZ_JSON\]([\s\S]*?)\[\/QUIZ_JSON\]/i),jsonStr=m?m[1]:null;
  if(!jsonStr){const cm=text.match(/```(?:json)?\s*(\[[\s\S]*?\])\s*```/i);if(cm&&cm[1].includes('"opts"')&&cm[1].includes('"ans"')){m=cm;jsonStr=cm[1]}}
  if(!jsonStr) return null;
  try{
    const arr=JSON.parse(jsonStr.trim());if(!Array.isArray(arr)||!arr.length) return null;
    const valid=arr.filter(x=>x&&typeof x.q==="string"&&Array.isArray(x.opts)&&x.opts.length>=2).map(x=>{
      let ans=typeof x.ans==="number"?x.ans:parseInt(x.ans,10);
      if(isNaN(ans)){const idx=["A","B","C","D"].indexOf(String(x.ans).trim().toUpperCase());ans=idx>=0?idx:0}
      if(ans<0||ans>=x.opts.length) ans=0;
      return {tag:String(x.tag||"Tema da Conversa"),q:String(x.q),hint:String(x.hint||"Leia com atenção e faça passo a passo."),opts:x.opts.slice(0,4).map(String),ans,exp:String(x.exp||"Revise os passos do cálculo com o Tutor IA.")};
    });
    if(!valid.length) return null;
    const cleanText=text.replace(m[0],"").trim()||"Pronto! Elaborei o quiz sobre o assunto que estamos conversando e abri na aba Quiz Interativo!";
    return {questions:valid.slice(0,5),cleanText};
  }catch{return null}
}
async function saveMsgToSupabase(role,message,bookUrl,imageData,sidOverride){
  if(!sb)return;
  const {error}=await sb.from("atividades_chat").insert([{session_id:sidOverride||sessionId,book_url:bookUrl||null,role,message,image_data:imageData||null}]);
  if(error) document.getElementById("urlNote").textContent="⚠️ Erro Supabase: "+error.message;
}
async function sendMsg(customText,displayText){
  const book=document.getElementById("bookUrl").value.trim(),title=document.getElementById("bookTitle").value.trim();
  const useUrl=document.getElementById("useBookUrl").checked&&/^https?:\/\/.+/i.test(book),mode=document.querySelector('input[name="mode"]:checked').value;
  const inp=document.getElementById("chatInput"),userTxt=(customText||inp.value).trim();
  if(!userTxt&&!curImg) return showErr("Escreva uma pergunta ou envie uma foto.");
  if(!customText) inp.value="";document.getElementById("errMsg").style.display="none";
  const shown=displayText||userTxt||"📷 Foto da atividade",img=curImg;
  addBubble("user",shown,img?img.dataUrl:null);if(img) clearPhoto();saveMsgToSupabase("user",shown,book,img?img.dataUrl:null);

  const wantsQuiz=/\b(quiz|question[aá]rio)\b/i.test(userTxt)||/(elabor|cri|fa[zç]|ger|mont).*(quiz|quest[õo]es|perguntas)/i.test(userTxt);
  const quizRule=`Se o aluno pedir para elaborar, criar ou fazer um QUIZ, escreva uma frase curta confirmando e inclua no final exatamente um JSON entre as tags [QUIZ_JSON] e [/QUIZ_JSON] com 5 questões sobre o assunto da conversa: [QUIZ_JSON][{"tag":"Nome do Assunto","q":"Enunciado sem LaTeX","hint":"Dica curta","opts":["Op1","Op2","Op3","Op4"],"ans":0,"exp":"Passo 1: ...\\nPasso 2: ..."}][/QUIZ_JSON]`;
  const rule=mode==="hint"?"NÃO dê a resposta pronta; dê dicas claras.":"Explique passo a passo bem simples (7º ano) e mostre a resposta final.";
  const sys=`Você é tutor de Matemática e estudos do 7º ano no StudyHub. ${useUrl?`Livro ativo${title?" ("+title+")":""}: ${book}.`:""} ${rule} Se o aluno comentar uma resposta, diga se acertou. Use símbolos simples (×, ÷, ², °, 3/4) e SEM LaTeX. ${quizRule}`;

  let msgText=userTxt||"Analise e explique a foto dessa atividade.";
  if(wantsQuiz&&history.length>0) msgText+="\n\n[Lembrete: gere 5 questões sobre o assunto atual dentro de [QUIZ_JSON]...[/QUIZ_JSON] sem LaTeX, com 4 opções e passo a passo.]";
  const parts=[{text:msgText}];if(img) parts.push({inline_data:{mime_type:img.mimeType,data:img.base64}});

  history.push({role:"user",parts});const btn=document.getElementById("sendBtn");btn.disabled=true;btn.textContent="⏳...";
  try{
    let res=await callBackendAI({contents:history,systemInstruction:sys,useUrlContext:useUrl}),fb=false;
    if(!res.ok&&useUrl){fb=true;res=await callBackendAI({contents:history,systemInstruction:sys,useUrlContext:false})}
    if(!res.ok) throw new Error(res.data?.error||`Erro ${res.status}`);
    const reply=res.data.text;if(!reply) throw new Error("Sem resposta. Tente foto mais nítida.");
    const extracted=tryExtractQuiz(reply),bubbleText=extracted?extracted.cleanText:reply;
    history.push({role:"model",parts:[{text:reply}]});
    addBubble("bot",bubbleText,null,extracted?extracted.questions:null);
    saveMsgToSupabase("bot",bubbleText,book,null);
    if(fb) document.getElementById("urlNote").textContent="ℹ️ Link não pôde ser lido direto; resposta baseada na foto/conversa.";
    if(extracted){const qid=window._chatQuizzes.length-1;setTimeout(()=>openChatQuiz(qid),350)}
  }catch(e){history.pop();showErr("Erro: "+e.message)}finally{btn.disabled=false;btn.textContent="Enviar ➤"}
}

// HISTÓRICO, INÍCIO E ESTATÍSTICAS
async function fetchGroupedHistory(limit=80){
  if(!sb) return null;const {data,error}=await sb.from("atividades_chat").select("*").order("id",{ascending:false}).limit(limit);
  if(error) throw error;const groups={};data.slice().reverse().forEach(r=>{if(!groups[r.session_id])groups[r.session_id]=[];groups[r.session_id].push(r)});
  return {groups,sids:Object.keys(groups).reverse(),totalMsgs:data.length};
}
async function loadHomeRecent(){
  const box=document.getElementById("homeRecent");if(!sb){box.innerHTML=`<div class="activity"><div class="activity-icon">▤</div><div><strong>Conecte seu Supabase</strong><small>Suas atividades aparecerão aqui.</small></div></div>`;return}
  try{
    const res=await fetchGroupedHistory(20);if(!res||!res.sids.length){box.innerHTML=`<div class="activity"><div class="activity-icon">▤</div><div><strong>Nenhuma atividade ainda</strong><small>Comece no Tutor por Voz, Chat ou Quiz!</small></div></div>`;return}
    window._savedGroups=res.groups;box.innerHTML="";
    res.sids.slice(0,3).forEach(sid=>{const msgs=res.groups[sid],first=msgs.find(m=>m.role==="user")||msgs[0],div=document.createElement("div");div.className="activity";div.style.cursor="pointer";div.onclick=()=>openSavedSession(sid);div.innerHTML=`<div class="activity-icon">✦</div><div><strong>${escHtml(first.message).slice(0,55)}${first.message.length>55?"...":""}</strong><small>${new Date(msgs[0].created_at).toLocaleString("pt-BR")} • ${msgs.length} msgs</small></div>`;box.appendChild(div)});
  }catch{}
}
async function loadStats(){if(!sb)return;try{const [{count:bCount},{count:qCount},{sids}]=[await sb.from("livros_salvos").select("*",{count:"exact",head:true}),await sb.from("quizzes_salvos").select("*",{count:"exact",head:true}),await fetchGroupedHistory(200)];document.getElementById("stBooks").textContent=bCount||0;document.getElementById("stQuizzes").textContent=qCount||0;document.getElementById("stChats").textContent=sids.length}catch{}}
async function loadHistory(){
  const list=document.getElementById("histList"),st=document.getElementById("histStatus");list.innerHTML="";
  if(!sb){st.textContent="⚪ Supabase não conectado.";return}st.textContent="⏳ Carregando...";
  try{
    const res=await fetchGroupedHistory(80);if(!res.sids.length){st.textContent="🟢 Conectado! Nenhuma atividade salva ainda.";return}
    window._savedGroups=res.groups;st.textContent=`🟢 ${res.sids.length} atividade(s) salva(s):`;
    res.sids.forEach(sid=>{const msgs=res.groups[sid],first=msgs.find(m=>m.role==="user")||msgs[0],div=document.createElement("div");div.className="hist-item";div.innerHTML=`<div class="hist-meta">${new Date(msgs[0].created_at).toLocaleString("pt-BR")} • ${msgs.length} msgs</div><div class="hist-txt">${escHtml(first.message).slice(0,120)}</div><div class="row"><button class="btn btn-pri btn-sm" onclick='openSavedSession("${sid}")'>📂 Abrir</button><button class="btn btn-red btn-sm" onclick='deleteSession("${sid}")'>🗑️ Apagar</button></div>`;list.appendChild(div)});
  }catch(e){st.textContent="⚠️ Erro: "+e.message}
}
function openSavedSession(sid){
  const msgs=window._savedGroups?.[sid];if(!msgs)return;
  if(sid.startsWith("voz_")&&typeof addVoiceBubble==="function"){
    vSessionId=sid;vHistory=[];document.getElementById("vChatBox").innerHTML="";
    msgs.forEach(m=>{const clean=m.message.replace(/^🎙️\s*/,"");addVoiceBubble(m.role==="user"?"user":"bot",clean);vHistory.push({role:m.role==="user"?"user":"model",parts:[{text:clean}]});if(m.role!=="user")vLastReply=clean});
    document.getElementById("vRepeatBtn").disabled=!vLastReply;return goPage("Tutor por Voz");
  }
  sessionId=sid;history=[];document.getElementById("chatBox").innerHTML="";
  msgs.forEach(m=>{addBubble(m.role==="user"?"user":"bot",m.message,m.image_data);const parts=[{text:m.message}];if(m.image_data?.includes(","))parts.push({inline_data:{mime_type:"image/jpeg",data:m.image_data.split(",")[1]}});history.push({role:m.role==="user"?"user":"model",parts})});
  goPage("Tutor IA");
}
async function deleteSession(sid){if(!sb||!confirm("Apagar essa atividade?"))return;await sb.from("atividades_chat").delete().eq("session_id",sid);loadHistory();loadHomeRecent();notify("Atividade apagada.")}

function showErr(m){const e=document.getElementById("errMsg");e.textContent=m;e.style.display="block"}
function escHtml(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function formatMd(md){
  let html="",list=false;
  for(const raw of escHtml(md).split("\n")){
    let t=raw.trim().replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/`([^`]+)`/g,"<code>$1</code>");
    if(/^###\s+/.test(t)){if(list){html+="</ul>";list=false}html+=`<h4>${t.replace(/^###\s+/,"")}</h4>`}
    else if(/^##?\s+/.test(t)){if(list){html+="</ul>";list=false}html+=`<h3>${t.replace(/^##?\s+/,"")}</h3>`}
    else if(/^[-*]\s+/.test(t)){if(!list){html+="<ul>";list=true}html+=`<li>${t.replace(/^[-*]\s+/,"")}</li>`}
    else if(!t){if(list){html+="</ul>";list=false}}
    else{if(list){html+="</ul>";list=false}html+=`<p>${t}</p>`}
  }
  if(list) html+="</ul>";return html;
}
// FIM DO APP.JS
