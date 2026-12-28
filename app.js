'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let view='home',demo=false,actx;
const BG={home:'1000023391',mag:'1000023389',lux:'1000023394',mic:'1000023390',lvl:'1000023395'};
const vib=p=>navigator.vibrate&&navigator.vibrate(p);
const audio=()=>{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume();return actx};
function beep(f=880,d=.12){const c=audio(),o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.value=.15;o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+d)}
function pick(box,fn){$$(box+' button').forEach(b=>b.onclick=()=>{$$(box+' button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset)})}
function say(el,text,cls=''){const e=$(el);e.textContent=text;e.className=(e.className.includes('status')?'status ':'alert ')+cls}

/* Navegación */
function go(v){view=v;$$('.view').forEach(s=>s.classList.toggle('on',s.id===v));
 $('#bg').style.setProperty('--img',`url(assets/${BG[v]}.jpg)`);scrollTo(0,0);vib(0);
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
 const g=$('#magGauge').getContext('2d'),a=x=>Math.PI*(.85+1.3*Math.min(x,400)/400);
 g.clearRect(0,0,600,380);g.lineWidth=28;
 [[0,130,'#00E676'],[130,290,'#FFCC00'],[290,400,'#ff2d2d']].forEach(([p,q,c])=>{g.strokeStyle=c;g.beginPath();g.arc(300,230,190,a(p),a(q));g.stroke()});
 if(v!==null){g.lineWidth=8;g.strokeStyle='#fff';g.beginPath();g.moveTo(300+130*Math.cos(a(v)),230+130*Math.sin(a(v)));g.lineTo(300+180*Math.cos(a(v)),230+180*Math.sin(a(v)));g.stroke()}
 g.fillStyle=col;g.textAlign='center';g.font='bold 100px sans-serif';g.fillText(v===null?'---':v.toFixed(1),300,260);g.font='40px sans-serif';g.fillText('µT',300,315);
 const h=$('#magHist').getContext('2d'),top=Math.max(50,...hist.map(x=>x||0));h.clearRect(0,0,600,200);h.lineWidth=4;
 hist.forEach((x,i)=>{if(x===null||!i||hist[i-1]===null)return;h.strokeStyle=hist[i-1]>th*2&&x<hist[i-1]*.3?'#ff2d2d':'#FFCC00';h.beginPath();h.moveTo((i-1)*4,195-hist[i-1]/top*190);h.lineTo(i*4,195-x/top*190);h.stroke()})}

/* Luxómetro */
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
 $('#luxStats').textContent=`Promedio ${Math.round(stats.sum/stats.n)} · Máximo ${Math.round(stats.max)} · Mínimo ${Math.round(stats.min)} lx`}
pick('#areas',d=>req=+d.r);
$('#luxHold').onclick=e=>{hold=!hold;e.target.classList.toggle('on',hold);e.target.textContent=hold?'Lectura congelada: tocar para seguir':'Congelar Lectura (Hold)'};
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
 const g=$('#spec').getContext('2d');g.clearRect(0,0,600,300);
 const top=micMode==='brk'?16000:micMode==='mot'?2000:1000;
 const draw=(d,c)=>{g.strokeStyle=c;g.lineWidth=3;g.beginPath();for(let x=0;x<600;x++){const a=Math.floor(x/600*top/hz),b=Math.max(a+1,Math.floor((x+1)/600*top/hz));let m=-140;for(let i=a;i<b;i++)m=Math.max(m,d[i]);g.lineTo(x,Math.min(299,Math.max(0,(-20-m)*3)))}g.stroke()};
 ref&&draw(ref,'#4dd0e1');spec&&draw(spec,'#FFCC00');
 g.fillStyle='#fff';g.font='22px sans-serif';[60,120].forEach(f=>{const x=f/top*600;g.fillRect(x,30,2,270);g.fillText(f,x,f===60?25:50)});g.fillText(top+' Hz',500,25);
 if(!spec){$('#hum').value=0;say('#micAlert','—');return}
 const at=f=>{const i=Math.round(f/hz);return Math.max(spec[i-1],spec[i],spec[i+1])};
 hum=Math.max(0,Math.min(100,(Math.max(at(60),at(120))+100)*1.5));$('#hum').value=hum;
 let txt=micMode==='brk'?(crack?'⚠️ Chasquido agudo: revisar posible falso contacto':'Sin chasquidos en este momento'):(hum>100-$('#micSens').value*7?'⚠️ Zumbido 60/120 Hz alto: compara con un equipo sano':'Zumbido bajo');
 if(ref){let d=0,m=Math.floor(top/hz);for(let i=2;i<m;i++)d+=Math.max(0,spec[i]-ref[i]);txt+=` · Exceso vs. referencia: ${(d/(m-2)).toFixed(1)} dB`}
 say('#micAlert',txt,txt.startsWith('⚠')?'bad':'');if(txt.startsWith('⚠')&&crack)vib(100)}

/* Nivel */
let motion=null,motionT=0,tare={x:0,y:0},pipe=false,frozen=false,target=0,wasOk=false;
const onMotion=e=>{const a=e.accelerationIncludingGravity;if(!a||a.x===null)return;
 const k=motion?.2:1,m=motion||{x:a.x,y:a.y,z:a.z};motion={x:m.x+k*(a.x-m.x),y:m.y+k*(a.y-m.y),z:m.z+k*(a.z-m.z)};motionT=Date.now()};
function startMotion(){addEventListener('devicemotion',onMotion)}
const angles=()=>{const{x,y,z}=motion,d=180/Math.PI;return{x:Math.atan2(x,Math.hypot(y,z))*d,y:Math.atan2(y,Math.hypot(x,z))*d}};
const current=()=>demo?{x:3*Math.sin(Date.now()/1500),y:2*Math.cos(Date.now()/1900)}:motion&&Date.now()-motionT<1000?angles():null;
$('#zero').onclick=()=>{const c=current();if(c&&!demo){tare=c;vib(60)}};$('#unzero').onclick=()=>tare={x:0,y:0};
$('#pipe').onclick=e=>{pipe=!pipe;e.target.classList.toggle('on',pipe)};
$('#hold').onclick=e=>{frozen=!frozen;e.target.classList.toggle('on',frozen)};
pick('#presets',d=>{target=+d.a;wasOk=false});
function lvlTick(){if(frozen)return;const c=current();
 say('#lvlSt',demo?'DEMOSTRACIÓN (simulado)':c?(pipe?'Conduit: apoya el canto LARGO sobre el tubo':'Nivel: apoya la espalda del teléfono'):'SIN SENSOR',c&&!demo?'ok':'bad');
 if(!c){$('#ang').textContent='--.-°';$('#slope').textContent='Pendiente --%';$('#xy').textContent='X -- · Y --';$('#bubble').getContext('2d').clearRect(0,0,600,600);return}
 const x=c.x-tare.x,y=c.y-tare.y,a=pipe?Math.abs(y):Math.min(90,Math.hypot(x,y)),ok=Math.abs(a-target)<=.5;
 $('#ang').textContent=a.toFixed(1)+'°';$('#ang').style.color=ok?'#00E676':'#FFCC00';
 say('#slope',a>=89?'Pendiente: vertical':`Pendiente ${(Math.tan(a*Math.PI/180)*100).toFixed(1)}%`,ok?'ok':'');
 $('#xy').textContent=`X ${x.toFixed(1)}° · Y ${y.toFixed(1)}°`;
 if(ok&&!wasOk){vib(60);$('#beepOn').checked&&beep()}wasOk=ok;
 const g=$('#bubble').getContext('2d'),col=ok?'#00E676':'#FFCC00',cl=v=>Math.max(-240,Math.min(240,v*16));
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
$('#demoBtn').onclick=e=>{demo=!demo;$('#demoBar').hidden=!demo;e.target.textContent='Modo Demostración: '+(demo?'ENCENDIDO':'apagado');resetStats();hist=[];hold=frozen=false;spec=ref=null;$('#luxHold').classList.remove('on');$('#hold').classList.remove('on');$('#luxHold').textContent='Congelar Lectura (Hold)';$('#ref').textContent='Grabar Referencia / Comparar'};
setInterval(()=>{if(view==='mag')magTick();if(view==='lux')luxTick();if(view==='mic')micTick();if(view==='lvl')lvlTick()},60);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopCam();stopMic()}else if(view==='lux')startLux()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(!store.get('seen',false)){store.set('seen',true);check()}
