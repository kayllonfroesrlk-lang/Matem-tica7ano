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
    vHistory.push({role:"model",parts:[{text:reply}]});vLastReply=reply;document.getElementById("vRepeatBtn").disabled=false;
    addVoiceBubble("bot",reply);saveMsgToSupabase("bot",reply,book,null,vSessionId);
    if(document.getElementById("vAutoSpeak").checked) speakText(reply);else setVoiceState("idle");
  }catch(e){vHistory.pop();setVoiceState("idle");showVoiceErr("Erro ao consultar o Professor IA: "+e.message)}
  finally{document.getElementById("vSendBtn").disabled=false}
}
function initVoiceModule(){
  const inp=document.getElementById("vTextInput");
  if(inp) inp.addEventListener("keydown",e=>{if(e.key==="Enter")sendVoiceQuestion()});
  resetVoiceChat();populateVoices();
  if(window.speechSynthesis) window.speechSynthesis.onvoiceschanged=populateVoices;
}
if(document.readyState==="loading") window.addEventListener("DOMContentLoaded",initVoiceModule);
else initVoiceModule();
// FIM DO VOICE.JS
