const fileInput = document.getElementById("file-input")
const dropZone = document.getElementById("drop-zone")
const audio = document.getElementById("audio")
const trackName = document.getElementById("track-name")
const idle = document.getElementById("idle")
const canvas = document.getElementById("canvas")
const ctx = canvas.getContext("2d")

let audioCtx;
let analyser;
let data;

// Loading a Song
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
    analyser.fftSize = 256;

    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    data = new Uint8Array(analyser.frequencyBinCount);
    draw();
});

function draw() {
    requestAnimationFrame(draw);

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    analyser.getByteFrequencyData(data);

    const bars = Math.floor(data.length * 0.7);
    const barWidth = canvas.width / 2 / bars;   // each half of the screen gets all the bars
    const centerX = canvas.width / 2;

    for (let i = 0; i < bars; i++) {
        const barHeight = (data[i] / 255) * canvas.height;
        ctx.fillStyle = "#3dd6ff";

        // Right side: goes out from the center
        ctx.fillRect(centerX + i * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);

        // Left side: same bar, mirrored
        ctx.fillRect(centerX - (i + 1) * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);
    }
}