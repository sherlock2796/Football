/* Palestra A·B — programma: schede, esercizi, figure, rotazione e frasi.
   File caricato prima di app.js: definisce costanti globali usate dall'app. */
"use strict";
/* ---------- Common poses ---------- */
const STAND = {anchor:"A1", at:[60,90], t:-90, l1:[90,90,0], a1:[90,90]};
const yt = q => "https://www.youtube.com/results?search_query="+encodeURIComponent(q);

/* ---------- Program ---------- */
const WARM = [
  ["Mobilità caviglia, ginocchio al muro","10 per lato","knee to wall ankle mobility drill"],
  ["Hip 90/90","6 rotazioni per lato","hip 90 90 mobility drill"],
  ["Ponte glutei","12, tieni 2\" in alto","ponte glutei esercizio corretto"],
  ["Passi laterali con mini band","2 × 10 passi per lato","lateral band walk mini band"],
  ["Bird dog","6 per lato, lento","bird dog esercizio core"],
  ["Serie di avvicinamento","2–3 serie leggere sul primo esercizio",null]
];

// unit: kg = [kg, rip]; bw = [+kg, rip]; s = [sec]; m = [kg, m]
const LEGCURL_FIG = {base:{anchor:"P",at:[55,65],t:180,h:178,a1:[100,60],off:[-1.5,-1.5]},from:{l1:[0,0,90],l2:[2,2,90]},to:{l1:[0,-95,180],l2:[2,2,90]},
  props:[{k:"rect",x:20,y:69,w:62,h:5},{k:"rect",x:30,y:74,w:4,h:18},{k:"rect",x:70,y:74,w:4,h:18},{k:"pad",j:"A1",r:3,dx:1.5,dy:-2}]};
const LEGEXT_FIG = {base:{anchor:"P",at:[52,60],t:-95,a1:[100,20],l2:[1,92,2]},from:{l1:[0,90,0]},to:{l1:[0,5,-85]},
  props:[{k:"rect",x:30,y:62,w:44,h:5},{k:"rect",x:38,y:28,w:5,h:34},{k:"rect",x:50,y:67,w:4,h:25},{k:"pad",j:"A1",r:3.2,dx:1,dy:1}]};
const PANCA_FIG = {base:{anchor:"P",at:[70,62],t:180,h:180,l1:[30,95,0],off:[-2,-1]},from:{a1:[170,-60]},to:{a1:[280,-90]},
  props:[{k:"rect",x:28,y:65,w:54,h:4},{k:"rect",x:34,y:69,w:4,h:23},{k:"rect",x:72,y:69,w:4,h:23},{k:"db",j:"W1"},{k:"db",j:"W2",back:true}]};
const DAYS = {
 a:{ name:"Seduta A", focus:"Core, braccia e spalle, rematore, femorali e quadricipiti a una gamba", ex:[
  {id:"plank",n:"1",name:"Plank frontale",sets:2,reps:"60\"",rest:"60\"",unit:"s",start:"60\"",
   note:"Sugli avambracci, gomiti sotto le spalle. Glutei e addome contratti, bacino in linea: non deve cadere né salire.",q:"plank frontale esecuzione corretta",
   fig:{period:3600,base:{anchor:"A1",at:[95,87],a1:[90,180],a2:[90,180]},from:{t:188.8,l1:[8.8,8.8,115]},to:{t:190.5,l1:[7.5,7.5,115]}}},
  {id:"curlpanca45",n:"2",name:"Curl bicipiti su panca a 45°",sets:3,reps:"10",rest:"75\"",rir:"RIR 2",unit:"kg",start:"8 kg per mano",
   note:"Schiena appoggiata, braccia che pendono dietro il busto. Sali senza portare avanti i gomiti e scendi fino a braccio quasi teso.",q:"curl bicipiti panca inclinata manubri",
   fig:{base:{anchor:"P",at:[62,66],t:225,h:240,l1:[15,95,0],off:[-2,-1]},from:{a1:[95,95]},to:{a1:[95,-60]},
        props:[{k:"line",x1:60,y1:69,x2:41,y2:50,sw:4},{k:"line",x1:57,y1:70,x2:77,y2:70,sw:4},{k:"rect",x:58,y:72,w:4,h:20},{k:"db",j:"W1"},{k:"db",j:"W2",back:true}]}},
  {id:"frenchdb",n:"3",name:"French press con manubri",sets:3,reps:"10",rest:"75\"",rir:"RIR 2",unit:"kg",start:"10 kg (un manubrio)",
   note:"Sdraiato sulla panca, braccia verticali. Piega solo i gomiti portando il manubrio dietro la testa, gomiti fermi e stretti.",q:"french press manubri panca piana",
   fig:{base:{anchor:"P",at:[70,62],t:180,h:180,l1:[30,95,0],off:[-2,-1]},from:{a1:[-100,-100]},to:{a1:[-100,-195]},
        props:[{k:"rect",x:28,y:65,w:54,h:4},{k:"rect",x:34,y:69,w:4,h:23},{k:"rect",x:72,y:69,w:4,h:23},{k:"db",j:"W1"}]}},
  {id:"alzatelat",n:"4",name:"Alzate laterali in piedi",sets:3,reps:"10",rest:"60\"",rir:"RIR 2",unit:"kg",start:"6 kg per mano",
   note:"Gomiti appena piegati, sali fino all'altezza delle spalle e non oltre. Niente slancio col busto.",q:"alzate laterali manubri tecnica corretta",
   fig:{front:true,base:{anchor:"P",at:[60,51],t:-90,l1:[84,90,5],l2:[96,90,175]},from:{a1:[82,92],a2:[98,88]},to:{a1:[8,-2],a2:[172,182]},
        props:[{k:"db",j:"W1"},{k:"db",j:"W2"}]}},
  {id:"rowmacchina",n:"5",name:"Seated row alla macchina",sets:3,reps:"10",rest:"90\"",rir:"RIR 2",unit:"kg",start:"35 kg",
   note:"Petto contro l'appoggio, tira portando i gomiti indietro e stringi le scapole. Torna in avanti controllato.",q:"seated row machine tecnica",
   fig:{base:{anchor:"P",at:[40,72],l1:[0,20,-80]},from:{t:-85,a1:[10,5]},to:{t:-92,a1:[150,0]},
        props:[{k:"rect",x:18,y:74,w:40,h:5},{k:"rect",x:34,y:79,w:5,h:13},{k:"rect",x:56,y:40,w:4,h:14,rx:2},{k:"rect",x:80,y:64,w:4,h:28},{k:"rect",x:96,y:20,w:6,h:72},{k:"cable",from:[96,48],j:"W1"}]}},
  {id:"pushup",n:"6",name:"Push-up",sets:3,reps:"10",rest:"75\"",unit:"bw",start:"corpo libero",
   note:"Mani poco più larghe delle spalle, corpo in linea dalla testa ai talloni. Scendi finché il petto è vicino a terra. Se 10 sono troppe, appoggia le ginocchia.",q:"push up piegamenti tecnica corretta",
   fig:{base:{anchor:"A1",at:[95,87]},from:{t:198.8,l1:[18.8,18.8,115],a1:[90,90]},to:{t:186.2,l1:[6.2,6.2,115],a1:[15.8,141.4]}}},
  {id:"legcurlmono",n:"7",name:"Leg curl sdraiato a una gamba",sets:2,reps:"12 per gamba",rest:"60\"",rir:"RIR 2",unit:"kg",start:"12 kg",
   note:"Una gamba alla volta. Sali in 1\" e scendi lentamente in 3\": la fase di discesa è quella che protegge il ginocchio.",q:"leg curl sdraiato una gamba",
   fig:LEGCURL_FIG},
  {id:"legextmono",n:"8",name:"Leg extension a una gamba",sets:2,reps:"12 per gamba",rest:"60\"",rir:"RIR 2",unit:"kg",start:"15 kg",
   note:"Una gamba alla volta. Tieni 1\" in estensione completa e scendi in 3\". Lavora il vasto mediale, che stabilizza la rotula.",q:"leg extension una gamba",
   fig:LEGEXT_FIG},
  {id:"calf",n:"9",name:"Calf raise in piedi",sets:3,reps:"12",rest:"60\"",rir:"RIR 2",unit:"kg",start:"16 kg (manubrio)",
   note:"Con un manubrio su uno step, oppure alla macchina (parti da circa 40 kg). Avampiede sul bordo, ginocchia distese. Sali in punta e tieni 2\" in alto, poi scendi in 3\" sotto il livello dello step.",q:"calf raise in piedi tecnica corretta",
   fig:{vb:"0 -8 120 100",base:{anchor:"T1",at:[62,80],t:-90,a1:[80,94]},from:{l1:[90,90,-25]},to:{l1:[90,90,40]},props:[{k:"rect",x:58,y:80,w:34,h:12,rx:1.5},{k:"db",j:"W1"}]}}
 ]},
 b:{ name:"Seduta B", focus:"Stacco rumeno, spinte e tirate, braccia, gambe a una gamba", ex:[
  {id:"rdl",n:"1",name:"Stacco rumeno con bilanciere",sets:3,reps:"8",rest:"2'",rir:"RIR 2",unit:"kg",start:"40 kg",
   note:"Bacino indietro, schiena neutra, bilanciere vicino alle gambe. Scendi fino a metà tibia.",q:"stacco rumeno bilanciere tecnica corretta",
   fig:{base:{anchor:"A1",at:[55,90],a1:[90,90]},from:{t:-90,l1:[90,90,0]},to:{t:-15,l1:[70,100,0]},props:[{k:"plate",j:"W1",r:8.5}]}},
  {id:"frenchcorda",n:"2",name:"French press al cavo con corda",sets:3,reps:"8",rest:"75\"",rir:"RIR 2",unit:"kg",start:"15 kg",
   note:"Di spalle al cavo, corda dietro la testa, busto leggermente in avanti. Distendi le braccia in alto e avanti tenendo i gomiti fermi vicino alla testa.",q:"french press cavo corda sopra la testa",
   fig:{vb:"0 -6 120 100",base:{anchor:"A1",at:[66,90],t:-75,l1:[75,98,0],l2:[105,100,0]},from:{a1:[-95,-200]},to:{a1:[-95,-70]},
        props:[{k:"rect",x:8,y:8,w:6,h:84},{k:"cable",from:[14,40],j:"W1"}]}},
  {id:"curlalt",n:"3",name:"Curl con manubri alternati",sets:3,reps:"8 per braccio",rest:"75\"",rir:"RIR 2",unit:"kg",start:"10 kg per mano",
   note:"In piedi, gomiti fermi lungo i fianchi. Un braccio alla volta, ruotando il palmo verso l'alto mentre sali.",q:"curl manubri alternati tecnica",
   fig:{base:STAND,from:{a1:[78,85],a2:[100,-55]},to:{a1:[78,-60],a2:[100,95]},props:[{k:"db",j:"W1"},{k:"db",j:"W2",back:true}]}},
  {id:"shoulderpress",n:"4",name:"Shoulder press seduto con manubri",sets:3,reps:"8",rest:"90\"",rir:"RIR 2",unit:"kg",start:"12 kg per mano",
   note:"Schienale verticale, schiena appoggiata. Spingi i manubri sopra la testa senza inarcare la zona lombare.",q:"shoulder press manubri seduto tecnica",
   fig:{vb:"0 -4 120 100",base:{anchor:"P",at:[50,72],t:-92,l1:[0,95,0]},from:{a1:[100,-80]},to:{a1:[-90,-90]},
        props:[{k:"rect",x:34,y:74,w:28,h:4},{k:"rect",x:40,y:36,w:5,h:38},{k:"rect",x:46,y:78,w:4,h:14},{k:"db",j:"W1"},{k:"db",j:"W2",back:true}]}},
  {id:"legextmono",n:"5",name:"Leg extension a una gamba",sets:2,reps:"12 per gamba",rest:"60\"",rir:"RIR 2",unit:"kg",start:"15 kg",
   note:"Una gamba alla volta. Tieni 1\" in estensione completa e scendi in 3\".",q:"leg extension una gamba",
   fig:LEGEXT_FIG},
  {id:"latneutra",n:"6",name:"Lat machine presa neutra",sets:3,reps:"8",rest:"90\"",rir:"RIR 2",unit:"kg",start:"45 kg",
   note:"Maniglia a presa stretta con palmi che si guardano. Petto alto, tira portando i gomiti verso i fianchi fino al mento.",q:"lat machine presa neutra tecnica",
   fig:{vb:"0 -2 120 100",base:{anchor:"P",at:[50,72],t:-90,l1:[0,90,0]},from:{a1:[-85,-88]},to:{a1:[105,-80]},
        props:[{k:"rect",x:34,y:74,w:26,h:4},{k:"rect",x:44,y:78,w:4,h:14},{k:"rect",x:84,y:0,w:6,h:92},{k:"line",x1:50,y1:2,x2:87,y2:2,sw:2},{k:"box",j:"K1",w:10,h:4,dy:-4},{k:"cable",from:[51,2],j:"W1"}]}},
  {id:"panca",n:"7",name:"Panca piana con manubri",sets:3,reps:"8",rest:"2'",rir:"RIR 2",unit:"kg",start:"16 kg per mano",
   note:"Scapole addotte, piedi ben piantati, gomiti a circa 45° dal busto. Scendi fino all'altezza del petto.",q:"panca piana manubri esecuzione corretta",
   fig:PANCA_FIG},
  {id:"legpressmono",n:"8",name:"Leg press 45° a una gamba",sets:3,reps:"8 per gamba",rest:"90\"",rir:"RIR 2",unit:"kg",start:"40 kg (carico aggiunto)",
   note:"Piede al centro della pedana. Il ginocchio segue la punta del piede senza cedere verso l'interno. Scendi finché il bacino resta attaccato allo schienale.",q:"leg press una gamba tecnica",
   fig:{base:{anchor:"P",at:[40,72],t:-150,a1:[60,0],l2:[-60,60,-30]},from:{l1:[-35,-35,-125]},to:{l1:[-83,17,-125]},
        props:[{k:"line",x1:38,y1:75,x2:16,y2:62,sw:4},{k:"line",x1:38,y1:76,x2:50,y2:76,sw:4},{k:"rect",x:32,y:78,w:6,h:14},{k:"line",x1:60,y1:86,x2:106,y2:54,sw:2},{k:"jline",a:"A1",b:"T1",ext:5,sw:3,off:[1.6,-1.2]}]}},
  {id:"legcurlseduto",n:"9",name:"Leg curl seduto",sets:2,reps:"12",rest:"60\"",rir:"RIR 2",unit:"kg",start:"30 kg",
   note:"Schiena appoggiata, cuscinetto ben fermo sopra le ginocchia, rullo appena sopra i talloni. Piega in 1\", tieni un attimo e torna in 3\" senza far ripartire il peso di colpo.",q:"leg curl seduto esecuzione corretta",
   fig:{base:{anchor:"P",at:[52,62],t:-100,a1:[80,10]},from:{l1:[0,10,-80]},to:{l1:[0,110,-10]},
        props:[{k:"rect",x:30,y:64,w:44,h:5},{k:"rect",x:35,y:28,w:5,h:36},{k:"rect",x:48,y:69,w:4,h:23},{k:"box",j:"K1",w:12,h:4,dx:-5,dy:-5},{k:"pad",j:"A1",r:3,dx:1,dy:3}]}}
 ]}
};

/* Rotazione: lun-mer-ven. Settimana del 23/11/2026 = A-B-A, quella dopo B-A-B, e così via. */
const ROT_ANCHOR = Date.UTC(2026,10,23);   // lunedì 23 novembre 2026
const TRAIN_IDX = {1:0, 3:1, 5:2};          // getDay(): lun, mer, ven -> posizione nella settimana
const WD_IT = ["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"];
function rotationFor(iso){
  const [y,m,d] = iso.split("-").map(Number);
  const t = Date.UTC(y,m-1,d), wd = new Date(t).getUTCDay();
  const monday = t - ((wd+6)%7)*864e5;
  const week = Math.round((monday - ROT_ANCHOR)/(7*864e5));
  const pattern = ((week%2)+2)%2===0 ? ["a","b","a"] : ["b","a","b"];
  const next = ((week%2)+2)%2===0 ? ["b","a","b"] : ["a","b","a"];
  const pos = TRAIN_IDX[wd];
  return { wd, pattern, next, today: pos===undefined ? null : pattern[pos] };
}
function nextSessionFrom(iso){
  const [y,m,d] = iso.split("-").map(Number); let t = Date.UTC(y,m-1,d);
  for(let i=0;i<8;i++){ const s=new Date(t+i*864e5).toISOString().slice(0,10); const r=rotationFor(s); if(r.today) return {iso:s, day:r.today, wd:r.wd, inDays:i}; }
  return null;
}

const FIELDS = { kg:[["kg","kg","decimal"],["rip","rip","numeric"]], bw:[["+kg","+kg","decimal"],["rip","rip","numeric"]], s:[["sec","sec","numeric"]], m:[["kg","kg","decimal"],["m","m","numeric"]] };

/* ---------- Reminder phrases (pasted into iOS Shortcuts) ---------- */
const PHRASES_TRAIN = [
  "Oggi si allena. Riscaldamento, poi il primo esercizio: il resto viene da sé.",
  "Giorno di palestra. Le ginocchia forti si costruiscono una serie alla volta.",
  "Oggi tocca a te. Un'ora sola, e il te di domani ringrazia.",
  "Nessuno si è mai pentito di un allenamento fatto. Borsa pronta?",
  "Oggi alleni core e schiena: è quello che ti tiene in campo.",
  "Non serve la seduta perfetta, serve la seduta fatta. Si parte.",
  "Ricordati: RIR 2. Spingi forte, ma con la tecnica giusta.",
  "Ogni serie segnata nella scheda è un passo avanti. Oggi aggiungine qualcuna.",
  "La costanza batte la motivazione. Oggi è giorno di palestra.",
  "Le ginocchia ringraziano chi le allena. Oggi è il loro turno.",
  "Controlla i carichi dell'ultima volta e prova a battere almeno una serie.",
  "Un'ora per te: telefono in borsa, testa sugli esercizi."
];
const PHRASES_REST = [
  "Oggi niente da fare, magari fai una corsetta.",
  "Giorno di riposo: i muscoli crescono adesso. Al massimo una passeggiata.",
  "Oggi riposo. Se hai voglia di muoverti, 20 minuti di corsa leggera.",
  "Niente palestra oggi. Dormi bene e bevi acqua: anche questo è allenamento.",
  "Riposo attivo: una corsetta tranquilla o un po' di mobilità, senza strafare.",
  "Oggi recuperi, così alla prossima seduta spingi di più.",
  "Giornata libera dai pesi. Se ti va, una corsetta all'aria aperta.",
  "Riposo meritato. Dieci minuti di mobilità per anche e caviglie e sei a posto."
];
