let racers = [];
let raceRunning = false;
let raceOver = false;
let winner = null;
const startX = 70;
const finishMargin = 60;
const NUM_RACERS = 8; // change this up to 12
let startBtn; // moved to module scope so we can reposition on resize

function setup() {
  createCanvas(windowWidth, 500); // span the browser window width
  // single control button that starts a new race
  startBtn = createButton('Start New Race');
  startBtn.mousePressed(() => startNewRace());
  startBtn.position(10, height + 12);

  // palette for up to 12 racers
  const colors = ['#e63946','#f3722c','#f9844a','#f9c74f','#90be6d','#43aa8b','#4d908e','#577590','#277da1','#8338ec','#ff6b6b','#ffd166'];

  // instantiate racers (clamp to 12)
  const n = constrain(NUM_RACERS, 2, 12);
  const laneHeight = (height - 120) / n; // keep some padding inside tube
  for (let i = 0; i < n; i++) {
    const y = 60 + laneHeight * i + laneHeight / 2;
    const c = colors[i % colors.length];
    racers.push(new RaceObject(startX, y, c, i));
  }
}

function draw() {
  background(20);

  // draw tube track (rounded outer and inner shapes)
  const left = startX - 150;
  const right = width - finishMargin + 100;
  const topPad = 50;
  const bottomPad = 50;
  const trackH = height - topPad - bottomPad;
  const corner = 50;

  // outer rim
  fill(50);
  stroke(200);
  strokeWeight(2);
  rectMode(CORNER);
  rect(left, topPad, right - left, trackH, corner);

  // inner tube (lighter)
  fill(50 ,34,40);
  noStroke();
  rect(left + 8, topPad + 8, right - left - 16, trackH - 16, corner - 8);

  // finish line on tube edge
  stroke(255);
  strokeWeight(8);
  const fx = right - 100;
  line(fx, topPad + 6, fx, height - bottomPad - 6);
  noStroke();

  // update & draw racers
  for (let r of racers) {
    r.isHovered = r.contains(mouseX, mouseY);
    if (raceRunning && !raceOver) r.update();
    r.draw();
  }

  // check winner
  if (!raceOver) {
    for (let r of racers) {
      if (r.x + r.size / 2 >= width - finishMargin) {
        raceOver = true;
        raceRunning = false;
        winner = r;
        break;
      }
    }
  }

  // HUD
  fill(220);
  textSize(14);
  textAlign(LEFT, TOP);
  text('Click a racer to give a speed boost. Hover to highlight. Click the button to start a new race.', 10, 10);

  if (raceOver && winner) {
    fill(255, 215, 0);
    textSize(28);
    textAlign(CENTER, CENTER);
    text(`${winner.colorName || 'Racer'} wins!`, width / 2, height / 2 - 20);
    textSize(14);
    text('Click "Start New Race" to run again', width / 2, height / 2 + 18);
  }
}

function mousePressed() {
  // click to boost a racer if clicked
  for (let r of racers) {
    if (r.contains(mouseX, mouseY)) {
      if (!raceOver) {
        r.boost(6, 10); // add speed for 10 frames
        raceRunning = true; // start race if not running
      }
      break;
    }
  }
}

function keyPressed() {
  if (key === ' ' ) {
    if (!raceOver) raceRunning = !raceRunning;
  }
  if (key === 'r' || key === 'R') {
    resetRace();
  }
}

function resetRace() {
  // reset positions and randomize base speeds
  for (let i = 0; i < racers.length; i++) {
    const r = racers[i];
    r.x = startX;
    r.baseSpeed = random(0.6, 1.6);
    r.speed = r.baseSpeed;
    r.boostFrames = 0;
    r.phase = random(TWO_PI);
  }
  raceOver = false;
  winner = null;
  raceRunning = false;
}

function startNewRace() {
  resetRace();
  // give each racer slight stagger and small random start offset
  for (let r of racers) {
    r.x = startX + random(-6, 6);
  }
  raceRunning = true;
}

function windowResized() {
  // resize canvas to full window width, keep same height
  resizeCanvas(windowWidth, height);
  // reposition control button below canvas
  if (startBtn) startBtn.position(10, height + 12);
  // recompute racer vertical lanes so racers remain centered in tube
  if (racers.length > 0) {
    const n = racers.length;
    const laneHeight = (height - 120) / n;
    for (let i = 0; i < n; i++) {
      racers[i].y = 60 + laneHeight * i + laneHeight / 2;
    }
  }
}

class RaceObject {
  constructor(x, y, color = '#ff0000', index = 0) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.colorName = `Racer ${index+1}`;
    this.size = 56; // width of oval
    this.h = 34; // height of oval
    this.baseSpeed = random(0.6, 1.6);
    this.speed = this.baseSpeed;
    this.boostFrames = 0;
    this.isHovered = false;
    this.phase = random(TWO_PI);
    this.tailLength = 6 + floor(random(4));
    this.tailWiggle = 5 + random(6);
    this.index = index;
  }

  update() {
    // forward motion with a little jitter
    this.x += this.speed + random(-0.15, 0.25);

    // keep inside tube right boundary
    const rightLimit = width - finishMargin - 10;
    this.x = min(this.x, rightLimit);

    // apply boost duration
    if (this.boostFrames > 0) {
      this.boostFrames--;
      if (this.boostFrames === 0) {
        this.speed = this.baseSpeed;
      }
    }
  }

  boost(amount = 5, frames = 30) {
    this.speed += amount;
    this.boostFrames = max(this.boostFrames, frames);
  }

  contains(px, py) {
    // oval hit test
    const dx = px - this.x;
    const dy = py - this.y;
    const rx = this.size * 0.5;
    const ry = this.h * 0.5;
    return (dx*dx)/(rx*rx) + (dy*dy)/(ry*ry) <= 1;
  }

  draw() {
    push();
    translate(this.x, this.y);

    // draw tail as a single flowing line made from points behind the body
    // fish-like traveling wave: small near the oval, grows toward the tip,
    // and propagates along the tail so it looks like a swimming motion.
    strokeCap(ROUND);
    noFill();
    const segLen = this.size * 0.42;
    const pts = [];
    // start point at the oval edge (no wiggle at the join)
    pts.push({ x: -this.size * 0.5, y: 0, t: 0 });
    // wave parameters for a fish-like traveling wave
    const waveSpeed = 0.12;         // how fast the wave travels
    const phaseLag = 0.9;           // phase shift between consecutive segments
    const ampBase = this.tailWiggle; // base amplitude
    for (let i = 0; i < this.tailLength; i++) {
      const t = (i + 1) / (this.tailLength + 1); // along-tail normalized 0..1
      const tx = - (i + 1) * segLen * 0.9;
      // traveling wave: time*speed - index*phaseLag + per-racer phase
      const theta = frameCount * waveSpeed - i * phaseLag + this.phase;
      // shape the amplitude so it's tiny at the body and grows toward the tip
      const amp = ampBase * pow(t, 2.2);
      // additional tapering factor so the very tip doesn't snap
      const tipFalloff = sin(t * PI);
      const wy = sin(theta) * amp * tipFalloff;
      pts.push({ x: tx, y: wy, t });
    }
    // draw each segment as a thin line; vary strokeWeight to taper
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1];
      const b = pts[j];
      const segT = b.t;
      const alpha = lerp(220, 40, segT);
      const sw = lerp(3.6, 0.6, segT);
      stroke(red(this.color), green(this.color), blue(this.color), alpha);
      strokeWeight(sw);
      line(a.x, a.y, b.x, b.y);
    }

    // body (oval)
    fill(this.color);
    stroke(0);
    strokeWeight(1);
    ellipse(0, 0, this.size, this.h);

    // highlight if hovered
    if (this.isHovered) {
      noFill();
      stroke(255, 255, 0);
      strokeWeight(3);
      ellipse(0, 0, this.size + 6, this.h + 6);
    }
    pop();
  }
}

function drawStar(x, y, radius1, radius2, npoints) {
  const angle = TWO_PI / npoints;
  let a = -HALF_PI;
  beginShape();
  for (let i = 0; i < npoints; i++) {
    const sx = x + cos(a) * radius2;
    const sy = y + sin(a) * radius2;
    vertex(sx, sy);
    a += angle / 2;
    const sx2 = x + cos(a) * radius1;
    const sy2 = y + sin(a) * radius1;
    vertex(sx2, sy2);
    a += angle / 2;
  }
  endShape(CLOSE);
}
