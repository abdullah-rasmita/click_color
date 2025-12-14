const grid = document.getElementById("grid");
const preview = document.getElementById("preview");
const nameEl = document.getElementById("name");
const hexEl = document.getElementById("hex");
const rgbEl = document.getElementById("rgb");
const copyHexBtn = document.getElementById("copyHex");
const toast = document.getElementById("toast");
const srcImg = document.getElementById("srcImg");

// 🔊 voice controls
const voiceOn = document.getElementById("voiceOn");
const voiceLang = document.getElementById("voiceLang");

let PALETTE = [];
let selectedIndex = -1;

/* =========================
   TEXT TO SPEECH
========================= */
function speak(text) {
  if (!voiceOn.checked) return;
  if (!("speechSynthesis" in window)) return;

  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voiceLang.value;
  u.rate = 1.0;
  speechSynthesis.speak(u);
}

/* =========================
   COLOR NAME DATABASE
========================= */
const COLOR_DB = [
  ["Black", "#000000"], ["White", "#FFFFFF"], ["Gray", "#808080"],
  ["Red", "#FF0000"], ["Crimson", "#DC143C"], ["Tomato", "#FF6347"],
  ["Orange", "#FFA500"], ["Gold", "#FFD700"], ["Olive", "#808000"],
  ["Green", "#008000"], ["Forest Green", "#228B22"], ["Olive Drab", "#6B8E23"],
  ["Teal", "#008080"], ["Turquoise", "#40E0D0"],
  ["Blue", "#0000FF"], ["Royal Blue", "#4169E1"], ["Navy", "#000080"],
  ["Purple", "#800080"], ["Violet", "#EE82EE"], ["Magenta", "#FF00FF"],
  ["Brown", "#8B4513"], ["Maroon", "#800000"]
];

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#",""),16);
  return { r:(n>>16)&255, g:(n>>8)&255, b:n&255 };
}

function rgbToHex(r,g,b){
  return "#"+[r,g,b].map(x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();
}

function srgbToLinear(c){
  c/=255;
  return c<=0.04045 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4);
}

function rgbToLab({r,g,b}){
  const R=srgbToLinear(r), G=srgbToLinear(g), B=srgbToLinear(b);
  let x=R*0.4124+G*0.3576+B*0.1805;
  let y=R*0.2126+G*0.7152+B*0.0722;
  let z=R*0.0193+G*0.1192+B*0.9505;
  x/=0.95047; z/=1.08883;
  const f=t=>t>0.008856?Math.cbrt(t):(7.787*t+16/116);
  const fx=f(x), fy=f(y), fz=f(z);
  return {L:116*fy-16,a:500*(fx-fy),b:200*(fy-fz)};
}

function deltaE(a,b){
  return Math.hypot(a.L-b.L,a.a-b.a,a.b-b.b);
}

function nearestColorName(rgb){
  const lab=rgbToLab(rgb);
  let best={name:"Unknown",d:1e9};
  for(const [name,hex] of COLOR_DB){
    const d=deltaE(lab,rgbToLab(hexToRgb(hex)));
    if(d<best.d) best={name,d};
  }
  return best.name;
}

/* =========================
   PALETTE EXTRACTION
========================= */
function extractPalette(img){
  const c=document.createElement("canvas");
  const ctx=c.getContext("2d",{willReadFrequently:true});
  const scale=img.naturalWidth>1000?1000/img.naturalWidth:1;
  c.width=img.naturalWidth*scale;
  c.height=img.naturalHeight*scale;
  ctx.drawImage(img,0,0,c.width,c.height);
  const d=ctx.getImageData(0,0,c.width,c.height).data;

  const swatches=[];
  const step=40;
  for(let y=step;y<c.height;y+=step){
    for(let x=step;x<c.width;x+=step){
      const i=(y*c.width+x)*4;
      const r=d[i],g=d[i+1],b=d[i+2];
      if(r>245&&g>245&&b>245) continue;
      swatches.push({hex:rgbToHex(r,g,b),rgb:{r,g,b}});
    }
  }
  return swatches;
}

/* =========================
   RENDER
========================= */
function render(){
  grid.innerHTML="";
  PALETTE.forEach((c,i)=>{
    const b=document.createElement("button");
    b.className="swatch";
    b.style.background=c.hex;
    b.onclick=()=>selectColor(i);
    grid.appendChild(b);
  });
}

function selectColor(i){
  selectedIndex=i;
  const c=PALETTE[i];
  const nice=nearestColorName(c.rgb);

  preview.style.background=c.hex;
  nameEl.textContent=nice;
  hexEl.textContent=c.hex;
  rgbEl.textContent=`rgb(${c.rgb.r},${c.rgb.g},${c.rgb.b})`;

  copyHexBtn.disabled=false;
  copyHexBtn.onclick=()=>navigator.clipboard.writeText(c.hex);

  if(voiceLang.value==="id-ID"){
    speak(`Warna ${nice}. Kode heks ${c.hex.replace("#","")}`);
  }else{
    speak(`${nice}. Hex ${c.hex}`);
  }
}

/* =========================
   LOAD IMAGE
========================= */
srcImg.onload=()=>{
  PALETTE=extractPalette(srcImg);
  render();
  if(PALETTE.length) selectColor(0);
};
srcImg.src="palette.png";