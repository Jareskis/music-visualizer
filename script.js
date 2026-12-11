const fileInput = document.getElementById("file-input");
const dropZone = document.getElementById("drop-zone");
const audio = document.getElementById("audio");
const trackName = document.getElementById("track-name");
const idle = document.getElementById("idle");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const styleButtons = document.querySelectorAll(".style-btn");
const colorPicker1 = document.getElementById("color-1");
const colorPicker2 = document.getElementById("color-2");

let audioCtx;
let analyser;
let freqData;        // loudness of each frequency (bars, radial, waterfall)
let waveData;        // shape of the sound wave (wave)
let smoothWave;      // calmer copy of the wave that moves gradually
let mode = "bars";   // which style is showing

// ===== Supabase user authentication =====

async function checkAuth() {
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.replace("login.html");
        return;
    }

    document.getElementById("welcome-user").textContent =
        `Welcome, ${user.email}`;
}

checkAuth();

// Log out of Supabase
document.getElementById("logout-btn").addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    window.location.replace("login.html");
});

// The two chosen colors, stored as hex text and as red/green/blue numbers
let color1 = colorPicker1.value;
let color2 = colorPicker2.value;
let rgb1 = hexToRgb(color1);
let rgb2 = hexToRgb(color2);

// ===== Color helpers =====

// Turns "#ff8800" into { r: 255, g: 136, b: 0 }
function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

// Blends between Color 1 and Color 2.
// t = 0 gives Color 1, t = 1 gives Color 2, t = 0.5 is halfway between.
function mixColor(t) {
    const r = Math.round(rgb1.r + (rgb2.r - rgb1.r) * t);
    const g = Math.round(rgb1.g + (rgb2.g - rgb1.g) * t);
    const b = Math.round(rgb1.b + (rgb2.b - rgb1.b) * t);
    return `rgb(${r}, ${g}, ${b})`;
}

// ===== Loading a song =====
function loadSong(file) {
    if (!file) return;
    audio.src = URL.createObjectURL(file);
    trackName.textContent = file.name;
    idle.style.display = "none";
    audio.play();
}

fileInput.addEventListener("change", () => loadSong(fileInput.files[0]));

dropZone.addEventListener("dragover", (e) => e.preventDefault());
dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    loadSong(e.dataTransfer.files[0]);
});

// ===== Style buttons =====
styleButtons.forEach((button) => {
    button.addEventListener("click", () => {
        mode = button.dataset.mode;
        ctx.clearRect(0, 0, canvas.width, canvas.height); // start fresh

        styleButtons.forEach((b) => b.classList.remove("active"));
        button.classList.add("active");
    });
});

// ===== Color pickers ("input" updates live while dragging) =====
colorPicker1.addEventListener("input", () => {
    color1 = colorPicker1.value;
    rgb1 = hexToRgb(color1);
});

colorPicker2.addEventListener("input", () => {
    color2 = colorPicker2.value;
    rgb2 = hexToRgb(color2);
});

// ===== Audio setup (runs the first time the song plays) =====
audio.addEventListener("play", () => {
    if (audioCtx) return;

    audioCtx = new AudioContext();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;

    // Connect: audio element -> analyser -> speakers
    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    freqData = new Uint8Array(analyser.frequencyBinCount);
    waveData = new Uint8Array(analyser.fftSize);
    draw();
});

// ===== Main loop: get audio data, then draw the chosen style =====
function draw() {
    requestAnimationFrame(draw);

    // Only resize when the size changes. Resizing erases the canvas,
    // and the waterfall needs to keep its old rows.
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
    }

    analyser.getByteFrequencyData(freqData);
    analyser.getByteTimeDomainData(waveData);

    ctx.shadowBlur = 0; // turn off the wave's glow so it doesn't affect other styles

    // Every style except the waterfall starts from a blank canvas each frame
    if (mode !== "waterfall") ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (mode === "bars") drawBars();
    else if (mode === "wave") drawWave();
    else if (mode === "waterfall") drawWaterfall();
    else if (mode === "radial") drawRadial();
}

// ===== Style 1: mirrored bars from the center =====
function drawBars() {
    const bars = Math.floor(freqData.length * 0.7); // skip the empty high end
    const barWidth = canvas.width / 2 / bars;       // space each bar gets
    const centerX = canvas.width / 2;

    for (let i = 0; i < bars; i++) {
        const barHeight = (freqData[i] / 255) * canvas.height;

        // Center bars (bass) use Color 1, outer bars (treble) use Color 2
        ctx.fillStyle = mixColor(i / bars);

        // Each bar fills 80% of its space; the other 20% is the gap
        // Right side: goes out from the center
        ctx.fillRect(centerX + i * barWidth, canvas.height - barHeight, barWidth * 0.8, barHeight);

        // Left side: same bar, mirrored
        ctx.fillRect(centerX - (i + 1) * barWidth, canvas.height - barHeight, barWidth * 0.8, barHeight);
    }
}

// ===== Style 2: glowing waveform line (smoothed) =====
function drawWave() {
    // Create the smooth copy the first time (starts flat at 128 = silence)
    if (!smoothWave) smoothWave = new Float32Array(waveData.length).fill(128);

    // Gradient from Color 1 on the left to Color 2 on the right
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 3;
    ctx.shadowColor = color1;
    ctx.shadowBlur = 15;

    const centerY = canvas.height / 2;
    const amplitude = canvas.height * 0.35; // how tall the wave can get
    const smoothing = 0.15;                 // lower = calmer, higher = jumpier

    ctx.beginPath();
    for (let i = 0; i < waveData.length; i++) {
        // Move each point only part of the way toward its new position
        smoothWave[i] += (waveData[i] - smoothWave[i]) * smoothing;

        const x = (i / (waveData.length - 1)) * canvas.width;
        const y = centerY + ((smoothWave[i] - 128) / 128) * amplitude;
        ctx.lineTo(x, y);
    }
    ctx.stroke();
}

// ===== Style 3: spectrogram waterfall (history scrolls down) =====
function drawWaterfall() {
    if (audio.paused) return; // freeze the picture while paused

    // Copy the whole canvas onto itself 2px lower, so old rows move down
    ctx.drawImage(canvas, 0, 2);

    const bins = Math.floor(freqData.length * 0.7);
    const binWidth = canvas.width / bins;

    // Draw a new 2px row at the top: one colored block per frequency
    for (let i = 0; i < bins; i++) {
        const loudness = freqData[i] / 255;
        const hue = 240 - loudness * 240; // quiet = blue, loud = red
        ctx.fillStyle = `hsl(${hue}, 100%, ${loudness * 60}%)`;
        ctx.fillRect(i * binWidth, 0, binWidth + 1, 2);
    }
}

// ===== Style 4: radial bars around a circle =====
function drawRadial() {
    const bars = Math.floor(freqData.length * 0.7);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const size = Math.min(canvas.width, canvas.height); // fit inside the canvas
    const radius = size * 0.2;                          // inner circle size
    const maxLength = size * 0.28;                      // longest a bar can be

    ctx.lineCap = "round";
    // Thickness: half the circle's edge shared by all bars, with gaps
    ctx.lineWidth = Math.max(1, ((Math.PI * radius) / bars) * 0.8);

    for (let i = 0; i < bars; i++) {
        const length = (freqData[i] / 255) * maxLength;
        const angle = (i / bars) * Math.PI; // 0 to 180 degrees

        // Top of the circle (bass) uses Color 1, bottom (treble) uses Color 2
        ctx.strokeStyle = mixColor(i / bars);

        // Draw each bar on both sides so the circle is symmetrical.
        // Starts at the top (-90°) and goes down the right and left sides.
        ctx.beginPath();
        for (const side of [1, -1]) {
            const a = -Math.PI / 2 + side * angle;
            ctx.moveTo(centerX + Math.cos(a) * radius, centerY + Math.sin(a) * radius);
            ctx.lineTo(centerX + Math.cos(a) * (radius + length), centerY + Math.sin(a) * (radius + length));
        }
        ctx.stroke();
    }

    // Thin circle outline in Color 1
    ctx.strokeStyle = color1;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.stroke();
}