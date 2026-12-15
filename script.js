const eyeCanvas = document.querySelector("#sharingan");
const eyeContext = eyeCanvas.getContext("2d");
const leavesCanvas = document.querySelector("#leaves");
const leavesContext = leavesCanvas.getContext("2d");
const lightningCanvas = document.querySelector("#lightning");
const lightningContext = lightningCanvas.getContext("2d");
const signButtons = [...document.querySelectorAll(".sign-button")];
const sequenceSlots = [...document.querySelectorAll(".sequence-slot")];
const feedback = document.querySelector("#feedback");
const feedbackMessage = document.querySelector("#feedback-message");
const targetSequence = ["Ox", "Rabbit", "Monkey"];
let selectedSigns = [];
let pointer = { x: 0, y: 0 };
let eyeSize = 0;
let eyeDpr = 1;
let leafDpr = 1;
let lightningDpr = 1;
let particles = [];
let bolts = [];
let effectStart = 0;
let effectEnd = 0;
let lastLightningFrame = 0;
let audioContext;
let leaves = [];

document.querySelector("#year").textContent = new Date().getFullYear();

function resizeCanvases() {
  const eyeBounds = eyeCanvas.getBoundingClientRect();
  eyeSize = eyeBounds.width;
  eyeDpr = Math.min(window.devicePixelRatio || 1, 2);
  eyeCanvas.width = Math.round(eyeSize * eyeDpr);
  eyeCanvas.height = Math.round(eyeSize * eyeDpr);
  eyeContext.setTransform(eyeDpr, 0, 0, eyeDpr, 0, 0);

  leafDpr = Math.min(window.devicePixelRatio || 1, 2);
  leavesCanvas.width = Math.round(window.innerWidth * leafDpr);
  leavesCanvas.height = Math.round(window.innerHeight * leafDpr);
  leavesContext.setTransform(leafDpr, 0, 0, leafDpr, 0, 0);

  lightningDpr = Math.min(window.devicePixelRatio || 1, 2);
  lightningCanvas.width = Math.round(window.innerWidth * lightningDpr);
  lightningCanvas.height = Math.round(window.innerHeight * lightningDpr);
  lightningContext.setTransform(lightningDpr, 0, 0, lightningDpr, 0, 0);
  if (!leaves.length) createLeaves();
}

function drawTomoe(context, radius) {
  context.beginPath();
  context.moveTo(radius * .05, -radius * .24);
  context.bezierCurveTo(radius * .55, -radius * .48, radius * .62, -radius * .08, radius * .35, radius * .12);
  context.bezierCurveTo(radius * .55, radius * .06, radius * .68, radius * .18, radius * .65, radius * .32);
  context.bezierCurveTo(radius * .28, radius * .38, radius * .03, radius * .13, radius * .05, -radius * .24);
  context.closePath();
  context.fill();
}

function drawEye(time) {
  if (!eyeSize) return;
  const context = eyeContext;
  const center = eyeSize / 2;
  const radius = eyeSize * .42;
  const gazeX = pointer.x * eyeSize * .035;
  const gazeY = pointer.y * eyeSize * .035;
  context.clearRect(0, 0, eyeSize, eyeSize);

  const iris = context.createRadialGradient(center, center, radius * .08, center, center, radius);
  iris.addColorStop(0, "#921d30");
  iris.addColorStop(.7, "#751728");
  iris.addColorStop(1, "#491321");
  context.fillStyle = iris;
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.translate(center, center);
  context.strokeStyle = "rgba(255, 164, 170, .16)";
  context.lineWidth = 1;
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const inner = radius * (.76 + (i % 3) * .035);
    context.beginPath();
    context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    context.lineTo(Math.cos(angle) * radius * .97, Math.sin(angle) * radius * .97);
    context.stroke();
  }
  context.restore();

  context.save();
  context.translate(center, center);
  context.rotate(time * .00035);
  context.fillStyle = "#1a0d16";
  for (let i = 0; i < 3; i++) {
    context.save();
    context.rotate((i * Math.PI * 2) / 3);
    context.translate(radius * .57, 0);
    context.rotate(-.8);
    drawTomoe(context, radius * .48);
    context.restore();
  }
  context.restore();

  context.fillStyle = "#150d17";
  context.beginPath();
  context.arc(center + gazeX, center + gazeY, radius * .245, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(255, 148, 157, .38)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(center + gazeX, center + gazeY, radius * .255, 0, Math.PI * 2);
  context.stroke();
}

function animate(time) {
  drawEye(time);
  drawLeaves(time);
  drawLightning(time);
  requestAnimationFrame(animate);
}

function updateFeedback(message, state = "") {
  feedback.className = `feedback${state ? ` ${state}` : ""}`;
  feedbackMessage.textContent = message;
}

function renderSequence() {
  sequenceSlots.forEach((slot, index) => {
    const sign = selectedSigns[index];
    slot.textContent = sign || `0${index + 1}`;
    slot.classList.toggle("filled", Boolean(sign));
  });
}

function addSign(sign) {
  if (selectedSigns.length === 3) {
    selectedSigns = [];
    renderSequence();
  }
  selectedSigns.push(sign);
  renderSequence();

  if (selectedSigns.length < 3) {
    updateFeedback(`${3 - selectedSigns.length} sign${selectedSigns.length === 2 ? "" : "s"} remaining.`);
    return;
  }

  const correct = selectedSigns.every((choice, index) => choice === targetSequence[index]);
  if (correct) {
    updateFeedback("Chidori copied. Feel the current.", "success");
    triggerChidori();
  } else {
    updateFeedback("Not quite, try again.", "error");
  }
  window.setTimeout(() => {
    selectedSigns = [];
    renderSequence();
    if (feedback.classList.contains("error")) updateFeedback("Your chakra is steady. Choose your first sign.");
  }, 1250);
}

function createLightning() {
  const bounds = eyeCanvas.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const createParticle = () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 5;
    return {
      x: centerX + (Math.random() - .5) * 90,
      y: centerY + (Math.random() - .5) * 90,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 450 + Math.random() * 450,
      size: .8 + Math.random() * 3.2,
    };
  };
  particles = Array.from({ length: 170 }, createParticle);
  bolts = Array.from({ length: 12 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const length = 120 + Math.random() * 170;
    const segments = Array.from({ length: 8 }, (_, index) => {
      const progress = (index + 1) / 8;
      const jitter = index === 7 ? 0 : (Math.random() - .5) * 48;
      return {
        x: Math.cos(angle) * length * progress + Math.cos(angle + Math.PI / 2) * jitter,
        y: Math.sin(angle) * length * progress + Math.sin(angle + Math.PI / 2) * jitter,
      };
    });
    return { angle, length, segments };
  });
  effectStart = performance.now();
  effectEnd = effectStart + 1800;
  lastLightningFrame = effectStart;
}

function createLeaves() {
  leaves = Array.from({ length: 24 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    size: 5 + Math.random() * 9,
    speed: .18 + Math.random() * .42,
    sway: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - .5) * .006,
    opacity: .18 + Math.random() * .3,
  }));
}

function drawLeaves(time) {
  const context = leavesContext;
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (const leaf of leaves) {
    leaf.y += leaf.speed;
    leaf.sway += .012;
    leaf.rotation += leaf.spin;
    if (leaf.y > window.innerHeight + 20) {
      leaf.y = -20;
      leaf.x = Math.random() * window.innerWidth;
    }

    context.save();
    context.translate(leaf.x + Math.sin(leaf.sway + time * .0002) * 25, leaf.y);
    context.rotate(leaf.rotation);
    context.scale(1, .52);
    context.globalAlpha = leaf.opacity;
    context.fillStyle = "#b5c3a2";
    context.beginPath();
    context.moveTo(0, -leaf.size);
    context.quadraticCurveTo(leaf.size * .9, -leaf.size * .38, 0, leaf.size);
    context.quadraticCurveTo(-leaf.size * .9, -leaf.size * .38, 0, -leaf.size);
    context.fill();
    context.strokeStyle = "rgba(218, 231, 207, .42)";
    context.lineWidth = .7;
    context.beginPath();
    context.moveTo(0, -leaf.size * .7);
    context.lineTo(0, leaf.size * .75);
    context.stroke();
    context.restore();
  }
}

function drawLightning(time) {
  const context = lightningContext;
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (time > effectEnd) return;

  const bounds = eyeCanvas.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const fade = Math.min(1, Math.max(0, (effectEnd - time) / 450));
  const delta = Math.min(50, Math.max(0, time - lastLightningFrame));
  lastLightningFrame = time;
  context.save();
  context.globalCompositeOperation = "lighter";

  const flash = context.createRadialGradient(centerX, centerY, 8, centerX, centerY, 260);
  flash.addColorStop(0, `rgba(131, 220, 255, ${.24 * fade})`);
  flash.addColorStop(.28, `rgba(60, 170, 255, ${.13 * fade})`);
  flash.addColorStop(1, "rgba(40, 130, 255, 0)");
  context.fillStyle = flash;
  context.fillRect(centerX - 260, centerY - 260, 520, 520);

  for (const bolt of bolts) {
    let x = centerX + Math.cos(bolt.angle) * 55;
    let y = centerY + Math.sin(bolt.angle) * 55;
    context.beginPath();
    context.moveTo(x, y);
    for (const segment of bolt.segments) {
      x = centerX + segment.x;
      y = centerY + segment.y;
      context.lineTo(x, y);
    }
    context.strokeStyle = `rgba(77, 194, 255, ${fade * .76})`;
    context.lineWidth = 5;
    context.shadowBlur = 28;
    context.shadowColor = "#36aaff";
    context.stroke();
    context.strokeStyle = `rgba(225, 250, 255, ${fade * .95})`;
    context.lineWidth = 1.5;
    context.shadowBlur = 14;
    context.stroke();
  }

  if (time < effectEnd - 450 && particles.length < 190) {
    const spawnCount = Math.min(8, 190 - particles.length);
    for (let i = 0; i < spawnCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 5;
      particles.push({
        x: centerX + (Math.random() - .5) * 80,
        y: centerY + (Math.random() - .5) * 80,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 450 + Math.random() * 450,
        size: .8 + Math.random() * 3.2,
      });
    }
  }
  particles = particles.filter((particle) => particle.life > 0);
  for (const particle of particles) {
    particle.x += particle.vx * delta * .06;
    particle.y += particle.vy * delta * .06;
    particle.life -= delta;
    const nextX = particle.x + particle.vx * 9;
    const nextY = particle.y + particle.vy * 9;
    context.beginPath();
    context.moveTo(particle.x, particle.y);
    const kink = Math.random() * 9 - 4.5;
    context.lineTo((particle.x + nextX) / 2 + kink, (particle.y + nextY) / 2 - kink,);
    context.lineTo(nextX, nextY);
    context.strokeStyle = Math.random() > .36 ? `rgba(83, 197, 255, ${fade * .8})` : `rgba(232, 249, 255, ${fade})`;
    context.lineWidth = particle.size;
    context.shadowBlur = 12;
    context.shadowColor = "#45baff";
    context.stroke();
  }
  context.restore();
}

function playCrackle() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioContext ||= new AudioContext();
  if (audioContext.state === "suspended") audioContext.resume();

  const now = audioContext.currentTime;
  const master = audioContext.createGain();
  master.gain.setValueAtTime(.0001, now);
  master.gain.exponentialRampToValueAtTime(.22, now + .018);
  master.gain.exponentialRampToValueAtTime(.0001, now + .88);
  master.connect(audioContext.destination);

  const buffer = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * .75), audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length);
  const noise = audioContext.createBufferSource();
  noise.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(700, now);
  filter.frequency.exponentialRampToValueAtTime(4200, now + .34);
  noise.connect(filter);
  filter.connect(master);
  noise.start(now);
  noise.stop(now + .72);

  const tone = audioContext.createOscillator();
  const toneGain = audioContext.createGain();
  tone.type = "sawtooth";
  tone.frequency.setValueAtTime(190, now);
  tone.frequency.exponentialRampToValueAtTime(38, now + .65);
  toneGain.gain.setValueAtTime(.16, now);
  toneGain.gain.exponentialRampToValueAtTime(.0001, now + .7);
  tone.connect(toneGain);
  toneGain.connect(master);
  tone.start(now);
  tone.stop(now + .72);

  const crack = audioContext.createOscillator();
  const crackGain = audioContext.createGain();
  crack.type = "square";
  crack.frequency.setValueAtTime(1200, now + .04);
  crack.frequency.exponentialRampToValueAtTime(160, now + .23);
  crackGain.gain.setValueAtTime(.09, now + .04);
  crackGain.gain.exponentialRampToValueAtTime(.0001, now + .26);
  crack.connect(crackGain);
  crackGain.connect(master);
  crack.start(now + .04);
  crack.stop(now + .28);
}

function triggerChidori() {
  createLightning();
  playCrackle();
  document.body.classList.remove("chidori");
  void document.body.offsetWidth;
  document.body.classList.add("chidori");
  window.setTimeout(() => document.body.classList.remove("chidori"), 1800);
}

window.addEventListener("pointermove", (event) => {
  const bounds = eyeCanvas.getBoundingClientRect();
  pointer.x = Math.max(-1, Math.min(1, (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width / 2)));
  pointer.y = Math.max(-1, Math.min(1, (event.clientY - (bounds.top + bounds.height / 2)) / (bounds.height / 2)));
});
window.addEventListener("blur", () => { pointer = { x: 0, y: 0 }; });
signButtons.forEach((button) => button.addEventListener("click", () => addSign(button.dataset.sign)));
window.addEventListener("resize", resizeCanvases);

resizeCanvases();
requestAnimationFrame(animate);
