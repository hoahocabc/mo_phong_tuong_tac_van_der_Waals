let particles = [];
const boxSize = 400; // Kích thước của hộp trong suốt
const sigma = 30; // Kích thước lý tưởng giữa các hạt
const epsilon = 15; // Cường độ lực
const cutoff = sigma * 3; 

// UI Elements
let numInput;
let speedSlider;
let speedLabel;

function setup() {
  // Bật chế độ WEBGL để vẽ 3D
  let canvas = createCanvas(windowWidth - 320, windowHeight, WEBGL);
  canvas.parent('canvas-container');
  
  numInput = document.getElementById('numParticles');
  speedSlider = document.getElementById('speedSlider');
  speedLabel = document.getElementById('speedValue');

  // Lắng nghe sự kiện khi người dùng gõ nhập số lượng
  numInput.addEventListener('input', updateParticleCount);
  speedSlider.addEventListener('input', () => {
    speedLabel.innerText = speedSlider.value + "x";
  });

  resetSimulation();
}

function draw() {
  background(0); // Nền đen tuyệt đối

  // Cho phép dùng chuột để xoay và zoom không gian 3D
  orbitControl();

  // --- HỆ THỐNG ÁNH SÁNG ---
  ambientLight(120, 120, 120); 
  directionalLight(255, 255, 255, 1, 1, -1);
  directionalLight(50, 100, 150, -1, -0.5, 1);

  // Vẽ hình hộp trong suốt (boundaries)
  push();
  noFill();
  stroke(80);
  strokeWeight(2);
  box(boxSize);
  pop();

  let speedMult = parseFloat(speedSlider.value);

  // Tính lực tương tác
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      let p1 = particles[i];
      let p2 = particles[j];
      
      let dir = p5.Vector.sub(p1.pos, p2.pos);
      let r = dir.mag();
      
      if (r < cutoff && r > 0.1) {
        let r_safe = max(r, sigma * 0.5);
        
        let term6 = pow(sigma / r_safe, 6);
        let term12 = term6 * term6;
        let forceMag = 24 * epsilon * (2 * term12 - term6) / r_safe;
        
        forceMag = constrain(forceMag, -20, 100); 
        let force = dir.normalize().mult(forceMag);
        
        p1.applyForce(force);
        p2.applyForce(force.mult(-1));

        // --- VẼ ĐƯỜNG LIÊN KẾT MÀU VÀNG SÁNG ---
        if (forceMag < 0 && r < sigma * 1.5) {
          push();
          // Nâng giới hạn alpha tối thiểu lên 180 để không bị pha thành màu nâu trên nền đen
          let alpha = map(forceMag, -5, 0, 255, 180);
          
          // Màu vàng chanh rất sáng (RGB: 255, 255, 0)
          stroke(255, 255, 0, alpha); 
          strokeWeight(1.5); // Nét mảnh nhưng đủ dày để phát sáng
          
          line(p1.pos.x, p1.pos.y, p1.pos.z, p2.pos.x, p2.pos.y, p2.pos.z);
          pop();
        }
      }
    }
  }

  // Cập nhật và vẽ hạt
  for (let p of particles) {
    p.update(speedMult);
    p.edges(speedMult);
    p.show();
  }
}

function updateParticleCount() {
  let target = parseInt(numInput.value);
  if (isNaN(target) || target < 0) return;
  if (target > 300) {
    target = 300; 
    numInput.value = 300;
  }

  while (particles.length < target) {
    let limit = boxSize / 2.2;
    particles.push(new Particle(random(-limit, limit), random(-limit, limit), random(-limit, limit)));
  }
  
  while (particles.length > target) {
    particles.pop();
  }
}

function resetSimulation() {
  particles = [];
  let target = parseInt(numInput.value);
  for (let i = 0; i < target; i++) {
    let limit = boxSize / 4;
    particles.push(new Particle(random(-limit, limit), random(-limit, limit), random(-limit, limit)));
  }
}

function windowResized() {
  resizeCanvas(windowWidth - 320, windowHeight);
}

// Lớp đại diện cho 1 phân tử 3D
class Particle {
  constructor(x, y, z) {
    this.pos = createVector(x, y, z);
    this.vel = p5.Vector.random3D().mult(random(1, 4));
    this.acc = createVector(0, 0, 0);
    this.mass = 1;
    this.radius = sigma * 0.35;
  }

  applyForce(force) {
    let f = p5.Vector.div(force, this.mass);
    this.acc.add(f);
  }

  update(speedMult) {
    // Chỉ cập nhật vị trí và vận tốc nếu tốc độ > 0 (ngừng hoàn toàn khi kéo về 0)
    if (speedMult > 0) {
      this.vel.add(this.acc);
      this.vel.mult(0.96); 
      this.vel.limit(8);
      
      let velocityStep = p5.Vector.mult(this.vel, speedMult);
      this.pos.add(velocityStep);
    }
    // Luôn reset gia tốc để không bị tích tụ lực khi đang Pause
    this.acc.mult(0);
  }

  edges(speedMult) {
    if (speedMult === 0) return; // Bỏ qua va chạm khi đang dừng

    let r = this.radius;
    let limit = boxSize / 2;
    let bounce = -0.9; 

    if (this.pos.x < -limit + r) { this.pos.x = -limit + r; this.vel.x *= bounce; }
    else if (this.pos.x > limit - r) { this.pos.x = limit - r; this.vel.x *= bounce; }

    if (this.pos.y < -limit + r) { this.pos.y = -limit + r; this.vel.y *= bounce; }
    else if (this.pos.y > limit - r) { this.pos.y = limit - r; this.vel.y *= bounce; }

    if (this.pos.z < -limit + r) { this.pos.z = -limit + r; this.vel.z *= bounce; }
    else if (this.pos.z > limit - r) { this.pos.z = limit - r; this.vel.z *= bounce; }
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);
    noStroke();
    
    // --- CHẤT LIỆU 3D ---
    fill(40, 130, 255); 
    specularMaterial(255); 
    shininess(40); 
    
    sphere(this.radius);
    pop();
  }
}