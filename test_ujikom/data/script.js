// ================== Konfigurasi ==================
// Ganti nilai ini dengan alamat IP ESP32 kamu, contoh: "http://192.168.1.20"
// Kosongkan ("") jika file ini di-host langsung dari ESP32 (LittleFS).
const ESP32_BASE_URL = "";

const POLL_INTERVAL = 2000; // ambil data tiap 2 detik, selaras dengan SENSOR_INTERVAL di firmware

// ================== Elemen DOM ==================
const soilValueEl = document.getElementById("soilValue");
const humidityValueEl = document.getElementById("humidityValue");
const tempValueEl = document.getElementById("tempValue");
const soilRingEl = document.getElementById("soilRing");
const humidityRingEl = document.getElementById("humidityRing");

const pumpToggle = document.getElementById("pumpToggle");
const fanToggle = document.getElementById("fanToggle");
const pumpStateEl = document.getElementById("pumpState");
const fanStateEl = document.getElementById("fanState");

const connDot = document.getElementById("connDot");
const connText = document.getElementById("connText");

const RING_CIRCUMFERENCE = 377; // 2 * PI * r(60), dibulatkan, samakan dengan style.css

// ================== Util ==================
function apiUrl(path) {
  return `${ESP32_BASE_URL}${path}`;
}

function setRing(el, percent) {
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = RING_CIRCUMFERENCE - (clamped / 100) * RING_CIRCUMFERENCE;
  el.style.strokeDashoffset = offset;
}

function setConnected(isConnected) {
  connDot.classList.remove("online", "offline");
  connDot.classList.add(isConnected ? "online" : "offline");
  connText.textContent = isConnected ? "Terhubung" : "Terputus";
}

// ================== Ambil data sensor ==================
async function fetchSensorData() {
  try {
    const res = await fetch(apiUrl("/data"));
    if (!res.ok) throw new Error("Response tidak OK");
    const data = await res.json();

    const soil = Number(data.soil);
    const humidity = Number(data.humidity);
    const temperature = Number(data.temperature);

    soilValueEl.textContent = isNaN(soil) ? "--" : soil.toFixed(0);
    humidityValueEl.textContent = isNaN(humidity) ? "--" : humidity.toFixed(0);
    tempValueEl.textContent = isNaN(temperature) ? "--" : temperature.toFixed(1);

    setRing(soilRingEl, isNaN(soil) ? 0 : soil);
    setRing(humidityRingEl, isNaN(humidity) ? 0 : humidity);

    setConnected(true);
  } catch (err) {
    setConnected(false);
  }
}

// ================== Kontrol pompa & kipas ==================
async function sendControl(path, state, stateLabelEl, toggleEl) {
  toggleEl.disabled = true;
  try {
    const res = await fetch(apiUrl(`${path}?state=${state ? 1 : 0}`));
    if (!res.ok) throw new Error("Gagal mengirim perintah");
    stateLabelEl.textContent = `Status: ${state ? "Nyala" : "Mati"}`;
    stateLabelEl.classList.toggle("on", state);
  } catch (err) {
    // Gagal kirim, kembalikan toggle ke posisi semula
    toggleEl.checked = !state;
  } finally {
    toggleEl.disabled = false;
  }
}

pumpToggle.addEventListener("change", () => {
  sendControl("/pump", pumpToggle.checked, pumpStateEl, pumpToggle);
});

fanToggle.addEventListener("change", () => {
  sendControl("/fan", fanToggle.checked, fanStateEl, fanToggle);
});

// ================== Mulai polling ==================
fetchSensorData();
setInterval(fetchSensorData, POLL_INTERVAL);
