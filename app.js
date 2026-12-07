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
  updateActiveBookPill();initSupabase();
  resetChatUI();resetVoiceChat();loadBooks();loadHomeRecent();
  populateVoices();if(window.speechSynthesis) window.speechSynthesis.onvoiceschanged=populateVoices;
});

document.querySelectorAll("[data-page]").forEach(el=>el.addEventListener("click",()=>goPage(el.dataset.page)));
document.getElementById("chatInput").addEventListener("keydown",e=>{if(e.key==="Enter")sendMsg()});
document.getElementById("vTextInput").addEventListener("keydown",e=>{if(e.key==="Enter")sendVoiceQuestion()});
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
  if(v!=="voice") stopSpeaking();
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
  const ep=getApiUrl(preferVoice);
  const body={contents,model:model||document.getElementById("modelSel").value||"gemini-4-hydrogen",systemInstruction,useUrlContext:!!useUrlContext};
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

// TUTOR POR VOZ
let vHistory=[],vSessionId="voz_"+Date.now(),vLastReply="",vRec=null,vState="idle",vMicAuth=false,ttsActive=false;
const VOICE_STATES={idle:"Pronto para conversar",listening:"Ouvindo você...",thinking:"Pensando na explicação...",speaking:"Falando explicação..."};

function setVoiceState(st){
  vState=st;const stage=document.getElementById("voiceStage");
  stage.classList.remove("listening","thinking","speaking");if(st!=="idle")stage.classList.add(st);
  document.getElementById("vStateText").textContent=VOICE_STATES[st]||VOICE_STATES.idle;
  document.getElementById("vStopBtn").disabled=(st!=="speaking");
}
function populateVoices(){
  if(!window.speechSynthesis)return;
  const sel=document.getElementById("vVoiceSel"),prev=localStorage.getItem("m7_vname")||sel.value;
  const all=window.speechSynthesis.getVoices().filter(v=>/^pt/i.test(v.lang));
  sel.innerHTML=`<option value="">Voz automática (pt-BR)</option>`;
  all.forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=`${v.name} (${v.lang})`;sel.appendChild(o)});
  if(prev) sel.value=prev;
}
function getBestPtVoice(){
  const all=window.speechSynthesis?.getVoices()||[],chosen=document.getElementById("vVoiceSel").value;
  if(chosen){const m=all.find(v=>v.name===chosen);if(m)return m}
  const ptBR=all.filter(v=>v.lang.toLowerCase()==="pt-br"||v.lang.toLowerCase()==="pt_br");
  return ptBR.find(v=>/google|natural|luciana|francisca|thalita|antonio|microsoft/i.test(v.name))||ptBR[0]||all.find(v=>/^pt/i.test(v.lang))||null;
}
function saveVoiceCfg(){
  const ep=document.getElementById("vApiUrl").value.trim()||DEF_API;
  localStorage.setItem("m7_voice_ep",ep);localStorage.setItem("m7_vname",document.getElementById("vVoiceSel").value);
  localStorage.setItem("m7_vrate",document.getElementById("vRate").value);notify("Preferências de Voz salvas!");
}
function cleanForSpeech(txt){
  return String(txt).replace(/[*_`#>-]/g," ").replace(/×/g," vezes ").replace(/÷/g," dividido por ").replace(/=/g," é igual a ")
    .replace(/²/g," ao quadrado ").replace(/³/g," ao cubo ").replace(/√/g," raiz quadrada de ").replace(/%/g," por cento ")
    .replace(/°/g," graus ").replace(/→/g,", então, ").replace(/\s+/g," ").trim();
}
function speakText(text){
  if(!window.speechSynthesis){setVoiceState("idle");return notify("Seu navegador não suporta leitura por voz.")}
  stopSpeaking();const clean=cleanForSpeech(text);if(!clean){setVoiceState("idle");return}
  const chunks=clean.match(/[^.!?]+[.!?]*/g)||[clean];let idx=0;ttsActive=true;setVoiceState("speaking");
  const nextChunk=()=>{
    if(!ttsActive||idx>=chunks.length){
      const wasActive=ttsActive;ttsActive=false;if(vState==="speaking")setVoiceState("idle");
      if(wasActive&&document.getElementById("vContinuous").checked&&document.getElementById("view-voice").classList.contains("active")) setTimeout(()=>{if(vState==="idle")handleMicClick()},450);
      return;
    }
    const u=new SpeechSynthesisUtterance(chunks[idx++].trim()),voice=getBestPtVoice();if(voice)u.voice=voice;
    u.lang="pt-BR";u.rate=parseFloat(document.getElementById("vRate").value)||1;u.pitch=1;
    u.onend=nextChunk;u.onerror=()=>{ttsActive=false;if(vState==="speaking")setVoiceState("idle")};
    window.speechSynthesis.speak(u);
  };
  nextChunk();
}
function stopSpeaking(){ttsActive=false;if(window.speechSynthesis)window.speechSynthesis.cancel();if(vState==="speaking")setVoiceState("idle")}
function repeatLastVoice(){if(vLastReply)speakText(vLastReply)}
function showVoiceErr(m){const e=document.getElementById("vErr");e.textContent=m;e.style.display="block"}
function hidePermBox(){document.getElementById("vPermBox").classList.add("hidden");document.getElementById("vTextInput").focus()}

async function handleMicClick(){
  document.getElementById("vErr").style.display="none";
  if(vState==="listening"&&vRec){vRec.stop();return}
  if(vState==="speaking"){stopSpeaking();return}
  if(!window.isSecureContext&&location.hostname!=="localhost") return showVoiceErr("O microfone exige endereço seguro HTTPS (abra o site pela Vercel).");
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){showVoiceErr("Este navegador não tem reconhecimento de voz nativo. Digite sua pergunta abaixo!");document.getElementById("vTextInput").focus();return}
  if(!vMicAuth){
    try{if(navigator.permissions?.query){const p=await navigator.permissions.query({name:"microphone"});if(p.state==="granted")vMicAuth=true;else if(p.state==="denied")return showVoiceErr("Permissão de microfone bloqueada. Libere nas configurações ou digite abaixo.")}}catch{}
  }
  if(!vMicAuth){document.getElementById("vPermBox").classList.remove("hidden");return}
  beginListening();
}
async function authorizeMic(){
  document.getElementById("vErr").style.display="none";
  if(!navigator.mediaDevices?.getUserMedia){document.getElementById("vPermBox").classList.add("hidden");vMicAuth=true;return beginListening()}
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(t=>t.stop());
    vMicAuth=true;document.getElementById("vPermBox").classList.add("hidden");setTimeout(beginListening,200);
  }catch{document.getElementById("vPermBox").classList.add("hidden");showVoiceErr("Permissão de microfone negada ou indisponível. Digite sua pergunta abaixo.")}
}
function beginListening(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;stopSpeaking();
  let finalTxt="",interimTxt="";vRec=new SR();vRec.lang="pt-BR";vRec.interimResults=true;vRec.continuous=false;
  vRec.onstart=()=>{setVoiceState("listening");document.getElementById("vInterim").textContent="Pode falar, estou ouvindo..."};
  vRec.onresult=e=>{interimTxt="";for(let i=e.resultIndex;i<e.results.length;i++){const tr=e.results[i][0].transcript;if(e.results[i].isFinal)finalTxt+=tr+" ";else interimTxt+=tr}document.getElementById("vInterim").textContent=(finalTxt+interimTxt).trim()||"Ouvindo..."};
  vRec.onerror=e=>{const map={"not-allowed":"Microfone negado.","no-speech":"Não ouvi sua voz. Tente novamente.","audio-capture":"Microfone ocupado ou não encontrado.","network":"Erro de rede na voz. Digite abaixo."};showVoiceErr(map[e.error]||"Erro: "+e.error);if(vState==="listening")setVoiceState("idle")};
  vRec.onend=()=>{const said=(finalTxt||interimTxt).trim();document.getElementById("vInterim").textContent=said?`Você disse: "${said}"`:"Toque no microfone acima para falar";if(said)sendVoiceQuestion(said);else if(vState==="listening")setVoiceState("idle")};
  try{vRec.start()}catch{setVoiceState("idle");showVoiceErr("Não consegui iniciar o microfone agora.")}
}
function addVoiceBubble(role,text){
  const box=document.getElementById("vChatBox"),div=document.createElement("div");div.className="msg "+(role==="user"?"msg-user":"msg-bot");
  div.innerHTML=`<div class="msg-who">${role==="user"?"Você":"Professor IA"}</div>`+(role==="user"?escHtml(text).replace(/\n/g,"<br>"):formatMd(text));
  box.appendChild(div);box.scrollTop=box.scrollHeight;
}
function resetVoiceChat(){
  stopSpeaking();vHistory=[];vSessionId="voz_"+Date.now();vLastReply="";document.getElementById("vRepeatBtn").disabled=true;
  document.getElementById("vInterim").textContent="Toque no microfone acima para fazer sua pergunta";
  document.getElementById("vChatBox").innerHTML=`<div class="msg msg-bot"><div class="msg-who">Professor IA</div>Olá! Eu sou seu Tutor por Voz do StudyHub. Toque no microfone ou digite sua dúvida de qualquer matéria! 🎙️😊</div>`;
  setVoiceState("idle");
}
async function sendVoiceQuestion(spokenText){
  const inp=document.getElementById("vTextInput"),q=(spokenText||inp.value).trim();if(!q)return;
  if(!spokenText)inp.value="";document.getElementById("vErr").style.display="none";addVoiceBubble("user",q);
  const book=document.getElementById("bookUrl").value.trim();saveMsgToSupabase("user","🎙️ "+q,book,null,vSessionId);
  const subj=document.getElementById("vSubject").value,lvl=document.getElementById("vLevel").value;
  const sys=`Você é o Tutor por Voz do StudyHub, professor particular paciente e educativo falando português do Brasil. Matéria: ${subj}. Nível: ${lvl}. Fale naturalmente, explique passo a passo com exemplos simples, ensine qualquer matéria, incentive o aluno a pensar sem dar só a resposta seca, use 3 a 6 frases curtas e SEM LaTeX (sem \\frac ou $).`;
  vHistory.push({role:"user",parts:[{text:q}]});setVoiceState("thinking");document.getElementById("vSendBtn").disabled=true;
  try{
    const res=await callBackendAI({contents:vHistory,systemInstruction:sys,preferVoice:true});
    if(!res.ok) throw new Error(res.data?.error||`Erro ${res.status}`);
    const reply=res.data.text;if(!reply) throw new Error("A IA não retornou resposta.");
    vHistory.push
