const fileInput = document.getElementById("file-input")
const dropZone = document.getElementById("drop-zone")
const audio = document.getElementById("audio")
const trackName = document.getElementById("track-name")
const idle = document.getElementById("idle")
const canvas = document.getElementById("canvas")
const ctx = canvas.getContext("2d")
const buttons = document.querySelectorAll(".modes button")

let audioCtx;
let analyser;
let data;
let mode = "bars";

const fftSizes = { bars: 256, wave: 2048 };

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

audio.addEventListener("play", () => {
    if (audioCtx) return;

    audioCtx = new AudioContext();
    analyser = audioCtx.createAnalyser();

    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    setMode(mode);
    draw();
});


buttons.forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
});

function setMode(newMode) {
    mode = newMode;

    
    buttons.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));

    if (analyser) {
        analyser.fftSize = fftSizes[mode];
        data = new Uint8Array(analyser.fftSize);
    }
}

function draw() {
    requestAnimationFrame(draw);

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    if (mode === "bars") drawBars();
    if (mode === "wave") drawWave();
}

function drawBars() {
    analyser.getByteFrequencyData(data);

    const bars = Math.floor(analyser.frequencyBinCount * 0.7);
    const barWidth = canvas.width / 2 / bars;
    const centerX = canvas.width / 2;

    ctx.fillStyle = "#3dd6ff";

    for (let i = 0; i < bars; i++) {
        const barHeight = (data[i] / 255) * canvas.height;
        ctx.fillRect(centerX + i * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);
        ctx.fillRect(centerX - (i + 1) * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);
    }
}

function drawWave() {
    analyser.getByteTimeDomainData(data);

    ctx.strokeStyle = "#3dd6ff";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#3dd6ff";
    ctx.shadowBlur = 15;

    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
        const x = (i / data.length) * canvas.width;
        const y = (data[i] / 255) * canvas.height;
        ctx.lineTo(x, y);
    }
    ctx.stroke();
}