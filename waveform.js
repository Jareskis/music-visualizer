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
    analyser.fftSize = 2048;

    const source = audioCtx.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);

    data = new Uint8Array(analyser.fftSize);
    draw();
});

function draw() {
    requestAnimationFrame(draw);

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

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