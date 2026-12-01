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
    analyser.fftSize = 1024;

    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    data = new Uint8Array(analyser.frequencyBinCount);

   
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    draw();
});

function draw() {
    requestAnimationFrame(draw);
    if (audio.paused) return;

    analyser.getByteFrequencyData(data);

    ctx.drawImage(canvas, 0, 2);

    const bins = data.length * 0.7;
    const binWidth = canvas.width / bins;

    for (let i = 0; i < bins; i++) {
        const loudness = data[i] / 255;                 
        const hue = 240 - loudness * 240;              
        ctx.fillStyle = `hsl(${hue}, 100%, ${loudness * 60}%)`;
        ctx.fillRect(i * binWidth, 0, binWidth + 1, 2);
    }
}