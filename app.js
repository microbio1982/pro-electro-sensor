'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let view='home',demo=false,actx;
const BG={home:'1000023391',mag:'1000023389',lux:'1000023394',mic:'1000023390',lvl:'1000023395',rep:'1000023391'};
const vib=p=>navigator.vibrate&&navigator.vibrate(p);
const audio=()=>{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume();return actx};
function beep(f=880,d=.12){const c=audio(),o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.value=.15;o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+d)}
function pick(box,fn){$$(box+' button').forEach(b=>b.onclick=()=>{$$(box+' button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset)})}
function say(el,text,cls=''){const e=$(el);e.textContent=text;e.className=(e.className.includes('status')?'status ':'alert ')+cls}

/* Navegación */
function go(v){view=v;$$('.view').forEach(s=>s.classList.toggle('on',s.id===v));
 $('#bg').style.setProperty('--img',`url(assets/${BG[v]}.jpg)`);scrollTo(0,0);vib(0);resetHold();lux=micLast=lvlLast=null;hist=[];shown=0;if(v==='rep')render();
 if(v!=='lux')stopCam(); if(v!=='mic')stopMic();
 if(v==='mag')startMag(); if(v==='lux')startLux(); if(v==='lvl')startMotion()}
$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$$('.back,.menu').forEach(b=>b.onclick=()=>go('home'));
const net=()=>$('#net').textContent=navigator.onLine?'EN LÍNEA':'OFFLINE';
addEventListener('online',net);addEventListener('offline',net);net();

/* Magnetómetro */
let mag,magRaw=null,magT=0,base={x:0,y:0,z:0},mode='ac',hist=[],peak=0,lastBuzz=0,shortUntil=0;
function startMag(){if(mag||!('Magnetometer'in window))return;
 try{mag=new Magnetometer({frequency:60});
 mag.onreading=()=>{magRaw={x:mag.x,y:mag.y,z:mag.z};magT=Date.now()};
 mag.onerror=e=>{say('#magSt','SIN SENSOR: '+e.error.name,'bad');mag=null;magRaw=null};mag.start()}catch(e){mag=null;say('#magSt','SIN SENSOR: '+e.name,'bad')}}
$('#tare').onclick=()=>{if(!magRaw){say('#magAlert','No hay lectura para calibrar','bad');return}base={...magRaw};hist=[];peak=0;vib(80);say('#magSt','CERO CALIBRADO. No gires el teléfono','ok')};
pick('#magModes',d=>{mode=d.m;hist=[];peak=0;shortUntil=0});
function magTick(){
 const t=Date.now();let v=null;
 if(demo)v=(t%6000<4000)?150+40*Math.sin(t/40)+Math.random()*15:2;
 else if(magRaw&&t-magT<1000)v=Math.hypot(magRaw.x-base.x,magRaw.y-base.y,magRaw.z-base.z);
 hist.push(v);if(hist.length>150)hist.shift();
 const s=+$('#magSens').value,th=60/s,w=hist.slice(-20).filter(x=>x!==null);
 const avg=w.reduce((a,b)=>a+b,0)/(w.length||1),dev=Math.sqrt(w.reduce((a,b)=>a+(b-avg)**2,0)/(w.length||1));
 let txt='SIN SENSOR',cls='bad',col='#888',level=0;
 if(v!==null){
  if(mode==='ac'){const hit=dev>th/8;txt=hit?'CAMPO VARIABLE DETECTADO':'Sin variación detectable (no garantiza ausencia de corriente)';col=hit?'#ff2d2d':'#00E676';cls=hit?'bad':'';level=hit?Math.min(1,dev/th):0}
  else if(mode==='metal'){const hit=v>th;txt=hit?'METAL / CAMPO FIJO':'Campo bajo';col=hit?'#FFCC00':'#00E676';cls='';level=hit?Math.min(1,v/(th*8)):0}
  else{peak=Math.max(peak*.99,v);if(peak>th*2&&v<peak*.15){shortUntil=t+2500;peak=v;if($('#magSnd').checked)beep(1500,.5);vib([300,100,300])}
   const hit=t<shortUntil;txt=hit?'⚠️ Caída de señal / Posible falla':'Rastreando: sigue el cable';col=hit?'#FF6600':'#00E676';cls=hit?'bad':'';level=Math.min(1,v/(th*8))}
  if($('#geiger').checked&&level>.03&&t-lastBuzz>700-600*level){vib(25);lastBuzz=t}}
 say('#magAlert',txt,cls);
 if(demo)say('#magSt','DEMOSTRACIÓN (simulado)','bad');else if(v===null)say('#magSt','SIN SENSOR','bad');else if($('#magSt').textContent.startsWith('SIN')||$('#magSt').textContent.startsWith('DEMO'))say('#magSt','Magnetómetro activo','ok');
 magCol=col}
let shown=0,magCol='#888',acc=0;
function hd(id){const c=$(id),r=devicePixelRatio||1,H=+(c.dataset.h||(c.dataset.h=c.height)),w=Math.round(c.clientWidth*r),h=Math.round(c.clientWidth*H/600*r);
 if(w&&(c.width!==w||c.height!==h)){c.width=w;c.height=h}const g=c.getContext('2d');g.setTransform(c.width/600,0,0,c.height/H,0,0);return g}
function magDraw(dt){const v=hist.length?hist[hist.length-1]:null;shown+=((v||0)-shown)*(1-Math.exp(-dt/90));
 const g=hd('#magGauge'),a=x=>Math.PI*(.85+1.3*Math.min(x,400)/400);g.clearRect(0,0,600,380);g.lineWidth=28;
 [[0,130,'#00E676'],[130,290,'#FFCC00'],[290,400,'#ff2d2d']].forEach(([p,q,c])=>{g.strokeStyle=c;g.beginPath();g.arc(300,230,190,a(p),a(q));g.stroke()});
 g.textAlign='center';g.fillStyle='#ddd';g.font='bold 22px sans-serif';for(let i=0;i<=400;i+=50)g.fillText(i,300+148*Math.cos(a(i)),238+148*Math.sin(a(i)));
 if(v!==null){const t=a(shown);g.lineWidth=7;g.strokeStyle='#FF6600';g.beginPath();g.moveTo(300+105*Math.cos(t),230+105*Math.sin(t));g.lineTo(300+182*Math.cos(t),230+182*Math.sin(t));g.stroke()}
 g.fillStyle=magCol;g.font='bold 76px sans-serif';g.fillText(v===null?'---':shown.toFixed(1),300,255);g.font='34px sans-serif';g.fillText('µT',300,305);
 const c=hd('#magHist'),top=Math.max(50,...hist.map(x=>x||0)),th=60/$('#magSens').value,off=acc/60;c.clearRect(0,0,600,200);
 c.strokeStyle='#333';c.lineWidth=1;for(let y=5;y<200;y+=38){c.beginPath();c.moveTo(0,y);c.lineTo(600,y);c.stroke()}
 c.lineWidth=3;hist.forEach((x,i)=>{const p=hist[i-1];if(x===null||p==null)return;const X=600-(hist.length-1-i+off)*4;c.strokeStyle=p>th*2&&x<p*.3?'#ff2d2d':'#FFCC00';c.beginPath();c.moveTo(X-4,195-p/top*190);c.lineTo(X,195-x/top*190);c.stroke()});
 c.fillStyle='#aaa';c.font='18px sans-serif';c.fillText(Math.round(top)+' µT',6,22)}

/* Luxómetro */
let lvlLux='';
let als,alsLux=null,stream,camBusy=false,hold=false,lux=null,req=500,stats={n:0,sum:0,max:0,min:Infinity};
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
$('#luxK').value=store.get('k',1);const showK=()=>$('#kTxt').textContent='×'+(+$('#luxK').value).toFixed(2);showK();
$('#luxK').oninput=()=>{showK();store.set('k',+$('#luxK').value);resetStats()};
function startLux(){if('AmbientLightSensor'in window&&!als){try{als=new AmbientLightSensor();als.onreading=()=>alsLux=als.illuminance;als.onerror=()=>{als=null;alsLux=null;startCam()};als.start();return}catch{als=null}}if(!als)startCam()}
async function startCam(){if(stream||camBusy||view!=='lux')return;camBusy=true;
 try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});if(view!=='lux')s.getTracks().forEach(t=>t.stop());else{stream=s;$('#cam').srcObject=s;await $('#cam').play()}}
 catch(e){say('#luxSt','SIN SENSOR: cámara '+e.name,'bad')}camBusy=false}
function stopCam(){stream&&stream.getTracks().forEach(t=>t.stop());stream=null}
$('#luxStart').onclick=startLux;
const cv=document.createElement('canvas');cv.width=cv.height=32;const cx=cv.getContext('2d',{willReadFrequently:true});
function resetStats(){stats={n:0,sum:0,max:0,min:Infinity};$('#luxStats').textContent='Promedio — · Máximo — · Mínimo —'}
$('#luxReset').onclick=resetStats;
function luxTick(){if(hold)return;const k=+$('#luxK').value;let v=null,src='SIN SENSOR';
 if(demo){v=480+60*Math.sin(Date.now()/900);src='DEMOSTRACIÓN (simulado)'}
 else if(alsLux!==null){v=alsLux*k;src='Sensor de luz ambiental'}
 else if(stream&&$('#cam').readyState>1){cx.drawImage($('#cam'),0,0,32,32);const d=cx.getImageData(0,0,32,32).data;let y=0;
  for(let i=0;i<d.length;i+=4){const l=c=>Math.pow(d[i+c]/255,2.2);y+=.2126*l(0)+.7152*l(1)+.0722*l(2)}
  v=y/1024*2000*k;src='ESTIMADO por cámara (la autoexposición altera la lectura)'}
 lux=v;say('#luxSt',src,v===null||src[0]!=='S'?'bad':'ok');$('#luxVal').textContent=v===null?'---':Math.round(v);$('#luxBar').value=v||0;
 if(v===null){say('#luxLvl','—');return}
 const ok=v>=req,est=src.startsWith('EST')||demo;
 say('#luxLvl',(v<req?'BAJO: faltan '+Math.ceil(req-v)+' lx':v>Math.max(req*3,1000)&&req>20?'EXCESIVO':'ÓPTIMO')+(ok?' · supera el mínimo':'')+(est?' (no válido como dictamen)':''),ok?'ok':'bad');
 stats.n++;stats.sum+=v;stats.max=Math.max(stats.max,v);stats.min=Math.min(stats.min,v);
 lvlLux=`${Math.round(v)} lx · Área ${$('#areas .on').textContent} (NOM-025) · ${ok?'supera':'NO alcanza'} el mínimo · ${src}`;
 $('#luxStats').textContent=`Promedio ${Math.round(stats.sum/stats.n)} · Máximo ${Math.round(stats.max)} · Mínimo ${Math.round(stats.min)} lx`}
pick('#areas',d=>req=+d.r);
$('#luxSave').onclick=()=>{if(lux===null){say('#luxLvl','No hay lectura para guardar','bad');return}
 const log=store.get('log',[]);log.push([new Date().toLocaleString('es-MX'),Math.round(lux),req,$('#luxSt').textContent,Math.round(stats.sum/stats.n),Math.round(stats.max),Math.round(stats.min)]);store.set('log',log);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufefffecha,lux,minimo_requerido,fuente,promedio,max,min\n'+log.map(r=>r.map(x=>`"${x}"`).join(',')).join('\n')],{type:'text/csv'}));a.download='reporte-lux.csv';a.click()};

/* Estetoscopio */
let ms,an,hpf,src,ref=null,micMode='brk',micBusy=false;
async function startMic(){if(ms||micBusy)return;micBusy=true;const c=audio();
 try{ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  if(view!=='mic'){stopMic()}else{src=c.createMediaStreamSource(ms);hpf=c.createBiquadFilter();hpf.type='highpass';an=c.createAnalyser();an.fftSize=8192;an.smoothingTimeConstant=.6;src.connect(hpf).connect(an);setHP();say('#micSt','Micrófono activo','ok')}}
 catch(e){say('#micSt','SIN SENSOR: micrófono '+e.name,'bad')}micBusy=false}
function stopMic(){if(ms){ms.getTracks().forEach(t=>t.stop());src&&src.disconnect();ms=an=src=null;say('#micSt','Micrófono detenido')}}
const setHP=()=>hpf&&(hpf.frequency.value=$('#hp').checked?2000:10);
$('#hp').onchange=()=>{setHP();ref=null};$('#micStart').onclick=startMic;
pick('#micModes',d=>{micMode=d.m;$('#hp').checked=d.m==='brk';setHP();ref=null});
let spec=null;
$('#ref').onclick=()=>{if(!spec){say('#micAlert','Inicia el análisis primero','bad');return}ref=ref?null:spec.slice();$('#ref').textContent=ref?'Borrar Referencia':'Grabar Referencia / Comparar'};
function micTick(){const n=4096,hz=(actx?actx.sampleRate:48000)/8192;let db=null,crack=false,hum=0;spec=null;
 if(demo){spec=Float32Array.from({length:n},(_,i)=>-85+(i===10||i===20?45:0)+Math.random()*15);db=60+Math.random()*8}
 else if(an){spec=new Float32Array(n);an.getFloatFrequencyData(spec);const t=new Float32Array(an.fftSize);an.getFloatTimeDomainData(t);
  let e=0,p=0;t.forEach(x=>{e+=x*x;p=Math.max(p,Math.abs(x))});const rms=Math.sqrt(e/t.length);db=Math.max(0,20*Math.log10(rms||1e-6)+100);
  const s=+$('#micSens').value;crack=p/(rms||1)>14-s&&p>.2/s}
 $('#db').textContent=db===null?'--':db.toFixed(1);
 const g=hd('#spec');g.clearRect(0,0,600,300);
 const top=micMode==='brk'?16000:micMode==='mot'?2000:1000;
 const draw=(d,c)=>{g.strokeStyle=c;g.lineWidth=3;g.beginPath();for(let x=0;x<600;x++){const a=Math.floor(x/600*top/hz),b=Math.max(a+1,Math.floor((x+1)/600*top/hz));let m=-140;for(let i=a;i<b;i++)m=Math.max(m,d[i]);g.lineTo(x,Math.min(299,Math.max(0,(-20-m)*3)))}g.stroke()};
 ref&&draw(ref,'#4dd0e1');spec&&draw(spec,'#FFCC00');
 g.fillStyle='#fff';g.font='22px sans-serif';[60,120].forEach(f=>{const x=f/top*600;g.fillRect(x,30,2,270);g.fillText(f,x,f===60?25:50)});g.fillText(top+' Hz',500,25);
 if(!spec){$('#hum').value=0;say('#micAlert','—');return}
 const at=f=>{const i=Math.round(f/hz);return Math.max(spec[i-1],spec[i],spec[i+1])};
 hum=Math.max(0,Math.min(100,(Math.max(at(60),at(120))+100)*1.5));$('#hum').value=hum;
 let txt=micMode==='brk'?(crack?'⚠️ Chasquido agudo: revisar posible falso contacto':'Sin chasquidos en este momento'):(hum>100-$('#micSens').value*7?'⚠️ Zumbido 60/120 Hz alto: compara con un equipo sano':'Zumbido bajo');
 if(ref){let d=0,m=Math.floor(top/hz);for(let i=2;i<m;i++)d+=Math.max(0,spec[i]-ref[i]);txt+=` · Exceso vs. referencia: ${(d/(m-2)).toFixed(1)} dB`}
 say('#micAlert',txt,txt.startsWith('⚠')?'bad':'');if(txt.startsWith('⚠')&&crack&&Date.now()-lastCrack>600){vib(100);lastCrack=Date.now()}
 micLast=db===null?null:`${db.toFixed(1)} dB relativos · zumbido ${Math.round(hum)}/100 · ${$('#micModes .on').textContent} · ${txt}`}
let micLast=null,lastCrack=0;

/* Nivel */
let motion=null,motionT=0,tare={x:0,y:0},pipe=false,frozen=false,target=0,wasOk=false;
const onMotion=e=>{const a=e.accelerationIncludingGravity;if(!a||a.x===null)return;
 const k=motion?.2:1,m=motion||{x:a.x,y:a.y,z:a.z};motion={x:m.x+k*(a.x-m.x),y:m.y+k*(a.y-m.y),z:m.z+k*(a.z-m.z)};motionT=Date.now()};
function startMotion(){addEventListener('devicemotion',onMotion)}
const angles=()=>{const{x,y,z}=motion,d=180/Math.PI;return{x:Math.atan2(x,Math.hypot(y,z))*d,y:Math.atan2(y,Math.hypot(x,z))*d}};
const current=()=>demo?{x:3*Math.sin(Date.now()/1500),y:2*Math.cos(Date.now()/1900)}:motion&&Date.now()-motionT<1000?angles():null;
$('#zero').onclick=()=>{const c=current();if(c&&!demo){tare=c;vib(60)}};$('#unzero').onclick=()=>tare={x:0,y:0};
$('#pipe').onclick=e=>{pipe=!pipe;e.target.classList.toggle('on',pipe)};
pick('#presets',d=>{target=+d.a;wasOk=false});
let sm=null,lvlLast=null;
function lvlTick(dt){if(frozen)return;let c=current();if(c){const k=1-Math.exp(-dt/80);sm=sm?{x:sm.x+(c.x-sm.x)*k,y:sm.y+(c.y-sm.y)*k}:c;c=sm}else{sm=null;lvlLast=null}
 say('#lvlSt',demo?'DEMOSTRACIÓN (simulado)':c?(pipe?'Conduit: apoya el canto LARGO sobre el tubo':'Nivel: apoya la espalda del teléfono'):'SIN SENSOR',c&&!demo?'ok':'bad');
 if(!c){$('#ang').textContent='--.-°';$('#slope').textContent='Pendiente --%';$('#xy').textContent='X -- · Y --';$('#bubble').getContext('2d').clearRect(0,0,600,600);return}
 const x=c.x-tare.x,y=c.y-tare.y,a=pipe?Math.abs(y):Math.min(90,Math.hypot(x,y)),ok=Math.abs(a-target)<=.5;
 $('#ang').textContent=a.toFixed(1)+'°';$('#ang').style.color=ok?'#00E676':'#FFCC00';
 say('#slope',a>=89?'Pendiente: vertical':`Pendiente ${(Math.tan(a*Math.PI/180)*100).toFixed(1)}%`,ok?'ok':'');
 $('#xy').textContent=`X ${x.toFixed(1)}° · Y ${y.toFixed(1)}°`;
 lvlLast=`Ángulo ${a.toFixed(1)}° · ${$('#slope').textContent} · X ${x.toFixed(1)}° Y ${y.toFixed(1)}° · ${pipe?'Modo conduit':'Modo nivel'}`;
 if(ok&&!wasOk){vib(60);$('#beepOn').checked&&beep()}wasOk=ok;
 const g=hd('#bubble'),col=ok?'#00E676':'#FFCC00',cl=v=>Math.max(-240,Math.min(240,v*16));
 g.clearRect(0,0,600,600);g.strokeStyle=col;g.lineWidth=8;g.beginPath();g.arc(300,300,285,0,7);g.stroke();g.beginPath();g.arc(300,300,55,0,7);g.moveTo(20,300);g.lineTo(580,300);g.moveTo(300,20);g.lineTo(300,580);g.stroke();
 g.fillStyle=col;g.beginPath();g.arc(300+cl(x),300+(pipe?0:-cl(y)),45,0,7);g.fill()}

/* Revisión de sensores */
function report(){const md=!!navigator.mediaDevices?.getUserMedia;
 const rows=[
 ['Magnetómetro',magRaw,'Detector de Corriente: no podrá leer campos magnéticos reales. En Chrome Android activa chrome://flags/#enable-generic-sensor-extra-classes'],
 ['Sensor de luz',alsLux!==null,md?'El Luxómetro usará el respaldo por cámara (lectura estimada)':'Luxómetro sin fuente de datos'],
 ['Cámara',perms.cam,md?'Falta permiso: necesario para el respaldo del Luxómetro':'No disponible (requiere HTTPS)'],
 ['Micrófono',perms.mic,md&&(window.AudioContext||window.webkitAudioContext)?'Falta permiso: el Estetoscopio no puede escuchar':'Estetoscopio no disponible (requiere HTTPS)'],
 ['Giroscopio / Acelerómetro',motion,'El Nivel no recibe datos: toca "Permitir orientación"'],
 ['Vibración',!!navigator.vibrate,'Sin avisos hápticos']];
 $('#report').innerHTML=rows.map(([n,ok,why])=>`<li class="${ok?'ok':'bad'}">${ok?'✔ '+n+' disponible':'✖ '+n+': '+why}</li>`).join('');
 const bad=rows.filter(r=>!r[1]).length;$('#homeStatus').textContent=bad?bad+' avisos de sensores: revisa antes de medir':'Sensores disponibles'}
const perms={cam:false,mic:false};
async function check(){
 for(const[k,n]of[['cam','camera'],['mic','microphone']])try{perms[k]=perms[k]||(await navigator.permissions.query({name:n})).state==='granted'}catch{}
 startMag();startMotion();
 if('AmbientLightSensor'in window&&!als)try{als=new AmbientLightSensor();als.onreading=()=>alsLux=als.illuminance;als.onerror=()=>als=null;als.start()}catch{als=null}
 setTimeout(()=>{report();$('#dlg').open||$('#dlg').showModal()},800)}
$$('[data-perm]').forEach(b=>b.onclick=async()=>{const p=b.dataset.perm;
 try{if(p==='ori'){if(window.DeviceMotionEvent?.requestPermission)await DeviceMotionEvent.requestPermission();startMotion()}
  else{const s=await navigator.mediaDevices.getUserMedia(p==='mic'?{audio:true}:{video:true});s.getTracks().forEach(t=>t.stop());perms[p]=true}}catch(e){b.textContent='Denegado o no disponible: '+e.name}
 setTimeout(report,500)});
$('#close').onclick=()=>$('#dlg').close();$('#checkBtn').onclick=check;
$('#demoBtn').onclick=e=>{demo=!demo;$('#demoBar').hidden=!demo;e.target.textContent='Modo Demostración: '+(demo?'ENCENDIDO':'apagado');resetStats();hist=[];resetHold();spec=ref=null;$('#ref').textContent='Grabar Referencia / Comparar'};
const held={lux:false,mic:false,lvl:false},HB={lux:'#luxHold',mic:'#micHold',lvl:'#hold'};
function setHold(k,v){held[k]=v;if(k==='lux')hold=v;if(k==='lvl')frozen=v;const b=$(HB[k]);b.textContent=v?'▶ Reanudar':'⏸ Pausar (HOLD)';b.classList.toggle('on',v);$('#'+k).classList.toggle('held',v)}
function resetHold(){for(const k in held)setHold(k,false)}
for(const k in HB)$(HB[k]).onclick=()=>setHold(k,!held[k]);
let prev=performance.now(),slow=0;
function frame(now){const dt=Math.min(100,now-prev);prev=now;
 if(view==='mag'){acc+=dt;while(acc>=60){magTick();acc-=60}magDraw(dt)}
 if(view==='lux'){slow+=dt;if(slow>=100){luxTick();slow=0}}
 if(view==='mic'&&!held.mic)micTick();
 if(view==='lvl')lvlTick(dt);
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);

/* Reporte */
let pending=null;
const items=()=>store.get('rep',[]);
function reading(){let r=null,t='Nota';
 if(view==='mag'){t='Campo magnético';const v=hist[hist.length-1];if(v!=null)r=`${v.toFixed(1)} µT · ${$('#magModes .on').textContent} · ${$('#magAlert').textContent}`}
 if(view==='lux'){t='Iluminación';if(lux!==null)r=lvlLux}
 if(view==='mic'){t='Audio';r=micLast}
 if(view==='lvl'){t='Nivel';r=lvlLast}
 let sev='info';
 if(r){if(view==='mag'){const x=$('#magAlert').textContent;sev=x.includes('Posible falla')?'bad':/^(CAMPO VARIABLE|METAL)/.test(x)?'warn':'info'}
  if(view==='lux'){const q=lux/req;sev=q>=1?'ok':q>=.8?'warn':'bad'}
  if(view==='mic')sev=r.includes('Chasquido agudo')?'bad':r.includes('⚠')?'warn':'ok';
  if(view==='lvl')sev=$('#slope').classList.contains('ok')?'ok':'warn'}
 return{sev,demo,tool:t,value:r?(demo?'[SIMULADO - DEMOSTRACIÓN] ':'')+r:'',date:new Date().toLocaleString('es-MX')}}
$$('.add').forEach(b=>b.onclick=()=>{pending=reading();$('#snap').textContent=pending.value||'Sin lectura: escribe una nota de falla';$('#client').value=store.get('svc',{}).client||'';$('#note').value='';$('#sev').value='';$('#rdlg').showModal()});
$('#rcancel').onclick=()=>$('#rdlg').close();
$('#rsave').onclick=()=>{const note=$('#note').value.trim(),client=$('#client').value.trim();
 if(!pending.value&&!note){$('#snap').textContent='Escribe una nota antes de guardar';return}
 if(!store.set('rep',[...items(),{...pending,sev:$('#sev').value||pending.sev,client,note}])){$('#snap').textContent='No se pudo guardar: memoria del navegador bloqueada o llena';return}
 $('#rdlg').close();vib(60);if(view==='rep')render()};
const NOTE='Lecturas orientativas tomadas con teléfono móvil sin calibración certificada. No constituyen dictamen NOM-025 ni sustituyen un probador de voltaje.';
const SEV={ok:'OK',warn:'PRECAUCIÓN',bad:'REVISAR',info:'INFORMATIVO'};
const sevOf=r=>SEV[r.sev]?r.sev:'info';
function el(tag,text,parent,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e}
function folio(){let f=store.get('folio','');if(f)return f;
 const d=new Date(),day=''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'),c=store.get('count',{});
 const n=c.day===day?c.n+1:1;store.set('count',{day,n});f=`PES-${day}-${String(n).padStart(2,'0')}`;store.set('folio',f);return f}
function summary(){const l=items(),n=k=>l.filter(r=>sevOf(r)===k).length;
 const key=n('bad')?'bad':n('warn')?'warn':n('ok')?'ok':'info';
 return{l,alerts:n('bad')+n('warn'),key,state:key==='ok'?'SIN ALERTAS':key==='info'?'SIN EVALUAR':SEV[key]}}
const data=()=>({...store.get('tech',{}),...store.get('svc',{})});
$$('#sheet input').forEach(i=>i.oninput=()=>{const k=i.dataset.k,g=['client','equip'].includes(k)?'svc':'tech';if(!store.set(g,{...store.get(g,{}),[k]:i.value}))say('#repSt','No se pudo guardar en este teléfono','bad')});
function render(){const s=summary(),d=data();$$('#sheet input').forEach(i=>i.value=d[i.dataset.k]||'');
 $('#folio').textContent=`Folio ${folio()}\n${new Date().toLocaleString('es-MX')}`;
 $('#demoMark').hidden=!s.l.some(r=>r.demo);$('#kT').textContent=s.l.length;$('#kA').textContent=s.alerts;$('#kS').textContent=s.state;$('#kSbox').className=s.key;
 const t=$('#rows');t.textContent='';
 s.l.forEach((r,i)=>{const tr=el('tr','',t);el('td',i+1,tr);el('td',r.tool,tr);const c=el('td',r.value||'Nota manual',tr);el('small',r.date,c);
  el('span',SEV[sevOf(r)],el('td','',tr),'tag '+sevOf(r));el('td',[r.client&&'Zona: '+r.client,r.note].filter(Boolean).join(' · '),tr)});
 if(!s.l.length)el('td','Sin mediciones registradas',el('tr','',t)).colSpan=5}
function message(){const s=summary(),d=data(),line='━━━━━━━━━━━━━━';
 const m=['*REPORTE DE DIAGNÓSTICO ELÉCTRICO*',`*Folio:* ${folio()}`,`*Fecha:* ${new Date().toLocaleString('es-MX')}`];
 if(d.client)m.push(`*Cliente / Zona:* ${d.client}`);if(d.equip)m.push(`*Equipo / Ubicación:* ${d.equip}`);
 m.push(line,`*Estado general:* ${s.state} · ${s.l.length} mediciones · ${s.alerts} alertas`,line);
 s.l.forEach((r,i)=>{m.push(`*${i+1}. ${r.tool}* — *${SEV[sevOf(r)]}*`);if(r.value)m.push('• '+r.value);if(r.client&&r.client!==d.client)m.push('• Zona: '+r.client);if(r.note)m.push('• Nota: '+r.note);m.push('')});
 m.push(line,`_${NOTE}_`);
 const sign=[d.name,d.phone,d.mail].filter(Boolean);if(sign.length)m.push('','*Técnico responsable:*',...sign);
 return m.join('\n')}
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([message()],{type:'text/plain;charset=utf-8'}));a.download=folio()+'.txt';a.click()}
const ready=()=>items().length?true:(say('#repSt','Agrega al menos una medición','bad'),false);
$('#txt').onclick=()=>ready()&&download();
const title=document.title;addEventListener('afterprint',()=>document.title=title);
$('#print').onclick=()=>{if(!ready())return;render();document.title=folio();print()};
$('#wa').onclick=async()=>{if(!ready())return;const text=message();
 if(!navigator.onLine&&navigator.share){try{await navigator.share({text})}catch{}return}
 window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener')};
$('#copy').onclick=async()=>{if(!ready())return;try{await navigator.clipboard.writeText(message());say('#repSt','Resumen copiado','ok')}catch{say('#repSt','No se pudo copiar: usa Exportar TXT','bad')}};
let armed=0;$('#wipe').onclick=()=>{if(Date.now()-armed>4000){armed=Date.now();say('#repSt','Toca de nuevo para borrar mediciones y datos del servicio','bad');return}store.set('rep',[]);store.set('svc',{});store.set('folio','');armed=0;render();say('#repSt','Reporte borrado. Tus datos de técnico se conservan','ok')};

/* Actualización */
$('#update').onclick=async()=>{const m=$('#upSt');m.textContent='Buscando…';
 try{const F=['./','index.html','styles.css','app.js','manifest.json','sw.js'];
  for(const f of F){const r=await fetch(f,{cache:'reload'});if(!r.ok)throw 0}
  for(const k of await caches.keys())if(k.startsWith('pes-'))await caches.delete(k);
  const reg=await navigator.serviceWorker.getRegistration();if(reg)await reg.unregister();location.reload()}
 catch{m.textContent='Sin conexión: se conserva la versión instalada'}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopCam();stopMic()}else if(view==='lux')startLux()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(!store.get('seen',false)){store.set('seen',true);check()}
