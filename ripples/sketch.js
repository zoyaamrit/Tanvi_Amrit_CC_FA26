let started = false;
let video;
let synth;

let handPose;
let webcam;
let hands = [];
let wasPinching = {};          
const PINCH_THRESHOLD = 40;   

let ripples = [];

const notes = ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3',
               'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4',
               'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5',
               'C6'];

function preload() {
  // flipped: true mirrors the webcam so moving your hand right moves the ripple right
  handPose = ml5.handPose({ flipped: true });
}

function setup() {
  createCanvas(windowWidth, windowHeight);

  video = createVideo(['Boat.mov']);
  video.size(windowWidth, windowHeight);
  video.position(0, 0);
  video.style('z-index', '-1');

  let canvas = select('canvas');
  canvas.position(0, 0);
  canvas.style('z-index', '1');

  webcam = createCapture(VIDEO, { flipped: true });
  webcam.size(640, 480);
  webcam.hide();

  handPose.detectStart(webcam, gotHands);

  synth = new p5.PolySynth();
}

function gotHands(results) {
  hands = results;
}

function draw() {
  clear();

  if (!started) {
    drawStartScreen();
    return;
  }

  checkPinches();
  drawRipples();
}


function checkPinches() {
  let seen = {};

  for (let hand of hands) {
    let side = hand.handedness; // "Left" or "Right"
    seen[side] = true;

    let index = toCanvas(hand.index_finger_tip);
    let thumb = toCanvas(hand.thumb_tip);

    let d = dist(hand.index_finger_tip.x, hand.index_finger_tip.y,
                 hand.thumb_tip.x, hand.thumb_tip.y);
    let pinching = d < PINCH_THRESHOLD;

    // trigger only on the moment the pinch begins
    if (pinching && !wasPinching[side]) {
      let x = (index.x + thumb.x) / 2;
      let y = (index.y + thumb.y) / 2;
      makeRipple(x, y);
    }
    wasPinching[side] = pinching;
  }

  // reset state for hands that left the frame
  for (let side in wasPinching) {
    if (!seen[side]) wasPinching[side] = false;
  }
}

function makeRipple(x, y) {
  let noteIndex = floor(map(x, 0, width, 0, notes.length));
  noteIndex = constrain(noteIndex, 0, notes.length - 1);
  let note = notes[noteIndex];

  let velocity = constrain(map(y, 0, height, 1, 0.3), 0.3, 1);
  let duration = constrain(map(y, 0, height, 1.5, 0.2), 0.2, 1.5);

  synth.play(note, velocity, 0, duration);

  ripples.push({
    x: x,
    y: y,
    size: 0,
    maxSize: random(150, 400),
    speed: random(2, 5),
    alpha: 255,
    col: getRandomColor(),
  });
  video.play();
  video.onended(() => {
    video.stop();
  });
}

// webcam coordinates -> canvas coordinates
function toCanvas(pt) {
  return {
    x: map(pt.x, 0, webcam.width, 0, width),
    y: map(pt.y, 0, webcam.height, 0, height),
  };
}

// --- Drawing ---

function drawRipples() {
  noFill();
  strokeWeight(2);

  for (let i = ripples.length - 1; i >= 0; i--) {
    let r = ripples[i];
    stroke(r.col, r.alpha);
    ellipse(r.x, r.y, r.size, r.size);
    r.size += r.speed;
    r.alpha -= 2;

    if (r.size > r.maxSize || r.alpha <= 0) {
      ripples.splice(i, 1);
    }
  }
}



function drawStartScreen() {
  noStroke();
  fill(0, 120);
  rect(0, 0, width, height);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(24);
  text('Click to start, then pinch your thumb and index finger to make ripples', width / 2, height / 2);
}

function mousePressed() {
  if (!started) {
    userStartAudio();
    // video.loop();
    started = true;
  }
}


function getRandomColor() {
  return color(random(0, 100),
              random(0, 200),
              random(150, 255));
}