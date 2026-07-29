// ================== AgroSweet - script.js ==================
// Mengambil data sensor dari ESP32 (/data) tiap 2 detik
// dan mengirim perintah pompa (/pump?state=1|0)

const DATA_ENDPOINT = "/data";
const PUMP_ENDPOINT = "/pump";
const POLL_INTERVAL = 2000;

const GAUGE_CIRCUMFERENCE = 364.4; // 2 * PI * r(58), sinkron dengan style.css

// Elemen DOM
const soilValueEl   = document.getElementById("soilValue");
const soilStatusEl  = document.getElementById("soilStatus");
const soilNoteEl    = document.getElementById("soilNote");
const gaugeFillEl   = document.getElementById("gaugeFill");
const tempValueEl   = document.getElementById("tempValue");
const humValueEl    = document.getElementById("humValue");

const leafLeft  = document.querySelector(".leaf-left");
const leafRight = document.querySelector(".leaf-right");
const leafTop   = document.querySelector(".leaf-top");
const leaves    = document.querySelectorAll(".leaf path");

const pumpToggle     = document.getElementById("pumpToggle");
const pumpStatusText = document.getElementById("pumpStatusText");
const pumpIcon       = document.getElementById("pumpIcon");

let pumpOn = false;

// -------------------- Update tampilan tanaman --------------------
function renderSoil(percent){
  const clamped = Math.max(0, Math.min(100, percent));

  soilValueEl.textContent = Math.round(clamped);

  // Lingkaran gauge
  const offset = GAUGE_CIRCUMFERENCE * (1 - clamped / 100);
  gaugeFillEl.style.strokeDashoffset = offset;

  // Warna & status berdasarkan kelembapan
  let status, note, ringColor, leafColor;
  if (clamped < 30){
    status = "Kering";
    note = "Yuk, waktunya disiram 🌵";
    ringColor = "#e2a35a";
    leafColor = "#c9a877";
  } else if (clamped < 60){
    status = "Cukup";
    note = "Kondisi tanah cukup lembap";
    ringColor = "#ff8fb1";
    leafColor = "#8fbf95";
  } else {
    status = "Lembap";
    note = "Tanaman senang, tanah lembap ✨";
    ringColor = "#ec5f8b";
    leafColor = "#7fb88f";
  }

  soilStatusEl.textContent = status;
  soilStatusEl.style.background = ringColor + "22";
  soilStatusEl.style.color = ringColor;
  soilNoteEl.textContent = note;
  gaugeFillEl.style.stroke = ringColor;
  leaves.forEach(l => l.style.fill = leafColor);

  // Daun "layu" saat kering, "segar" saat lembap
  const droop = (100 - clamped) / 100; // 0 = segar, 1 = sangat layu
  leafLeft.style.transform  = `rotate(${droop * -30}deg)`;
  leafRight.style.transform = `rotate(${droop * 30}deg)`;
  leafTop.style.transform   = `rotate(${droop * 14}deg) translateY(${droop * 4}px)`;
}

// -------------------- Ambil data sensor --------------------
async function fetchData(){
  try {
    const res = await fetch(DATA_ENDPOINT, { cache: "no-store" });
    if (!res.ok) throw new Error("Respon tidak OK");
    const data = await res.json();

    if (typeof data.soil === "number") renderSoil(data.soil);
    if (typeof data.temperature === "number") tempValueEl.textContent = data.temperature.toFixed(1);
    if (typeof data.humidity === "number") humValueEl.textContent = data.humidity.toFixed(1);
  } catch (err) {
    soilNoteEl.textContent = "Tidak bisa terhubung ke sensor…";
  }
}

// -------------------- Kontrol pompa --------------------
async function setPump(turnOn){
  const desiredState = turnOn ? "1" : "0";
  try {
    const res = await fetch(`${PUMP_ENDPOINT}?state=${desiredState}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Gagal mengubah status pompa");
    pumpOn = turnOn;
    updatePumpUI();
  } catch (err) {
    pumpStatusText.textContent = "Gagal menghubungi pompa";
  }
}

function updatePumpUI(){
  pumpToggle.setAttribute("aria-pressed", pumpOn ? "true" : "false");
  pumpStatusText.textContent = pumpOn ? "Menyala" : "Mati";
  pumpIcon.textContent = pumpOn ? "💦" : "🪣";
  pumpIcon.style.transform = pumpOn ? "scale(1.1) rotate(-6deg)" : "scale(1) rotate(0deg)";
}

pumpToggle.addEventListener("click", () => {
  setPump(!pumpOn);
});

// -------------------- Mulai --------------------
updatePumpUI();
fetchData();
setInterval(fetchData, POLL_INTERVAL);
