import { POSTS, WARDS } from "./logic.js";

const WARD_COLOR = Object.fromEntries(WARDS.map((ward) => [ward.id, ward.tone]));

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function postPoint(post, w, h) {
  return { x: post.x * w, y: post.y * h };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const particles = [];
  const floats = [];
  let width = 1;
  let height = 1;
  let dpr = 1;
  let shake = 0;
  let pulse = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x, y, color, count = 16) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 40 + Math.random() * 90;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        age: 0,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  function floatText(x, y, text, color) {
    floats.push({ x, y, text, color, age: 0, life: 1.15 });
  }

  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const radius = Math.max(34, Math.min(width, height) * 0.07);
    let best = null;
    let bestDist = radius;
    for (const post of POSTS) {
      const p = postPoint(post, width, height);
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist <= bestDist) {
        best = post;
        bestDist = dist;
      }
    }
    return best;
  }

  function drawSky() {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#1b2a4a");
    sky.addColorStop(0.42, "#243656");
    sky.addColorStop(1, "#152033");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(240, 195, 106, 0.22)";
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.12, Math.min(width, height) * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 236, 190, 0.9)";
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.12, Math.min(width, height) * 0.035, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#121a2c";
    ctx.beginPath();
    ctx.moveTo(0, height * 0.22);
    const roofs = [0.08, 0.16, 0.22, 0.31, 0.4, 0.52, 0.63, 0.74, 0.86, 1];
    roofs.forEach((x, i) => {
      const peak = height * (0.1 + ((i * 17) % 7) * 0.012);
      ctx.lineTo(width * x, peak);
      ctx.lineTo(width * x, height * 0.22);
    });
    ctx.lineTo(0, height * 0.22);
    ctx.fill();
  }

  function drawYard() {
    const cx = width * 0.5;
    const cy = height * 0.52;
    const rx = width * 0.42;
    const ry = height * 0.4;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    const floor = ctx.createRadialGradient(cx, cy, 20, cx, cy, rx);
    floor.addColorStop(0, "#6d7894");
    floor.addColorStop(0.55, "#4a5672");
    floor.addColorStop(1, "#2c3852");
    ctx.fillStyle = floor;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(246, 239, 226, 0.14)";
    ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * (rx / 6), cy - ry);
      ctx.lineTo(cx + i * (rx / 6), cy + ry);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy + i * (ry / 6));
      ctx.lineTo(cx + rx, cy + i * (ry / 6));
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(240, 195, 106, 0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = "rgba(61, 222, 200, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Lanes
    ctx.strokeStyle = "rgba(246, 239, 226, 0.28)";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    const mid = postPoint(POSTS.find((p) => p.id === "mid"), width, height);
    for (const post of POSTS) {
      if (post.id === "mid") continue;
      const p = postPoint(post, width, height);
      ctx.beginPath();
      ctx.moveTo(mid.x, mid.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
  }

  function drawLandmark(post, p, scale) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);
    if (post.id === "north") {
      ctx.strokeStyle = "#d7c39a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 8, 22, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#c9b48a";
      ctx.fillRect(-24, 6, 6, 18);
      ctx.fillRect(18, 6, 6, 18);
    } else if (post.id === "roof") {
      ctx.fillStyle = "#8ea0c4";
      ctx.beginPath();
      ctx.moveTo(-20, 10);
      ctx.lineTo(0, -16);
      ctx.lineTo(20, 10);
      ctx.closePath();
      ctx.fill();
    } else if (post.id === "east") {
      ctx.strokeStyle = "#9eb0c8";
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-18, i * 6);
        ctx.lineTo(18, i * 6);
        ctx.stroke();
      }
    } else if (post.id === "west") {
      ctx.strokeStyle = "#cbb892";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-16, 14);
      ctx.lineTo(-6, 4);
      ctx.lineTo(4, 8);
      ctx.lineTo(16, -10);
      ctx.stroke();
    } else if (post.id === "south") {
      ctx.fillStyle = "#3d7f8c";
      ctx.fillRect(-22, 4, 44, 10);
      ctx.fillStyle = "#d7c39a";
      ctx.fillRect(-8, -8, 16, 12);
    } else {
      ctx.fillStyle = "#f0c36a";
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPost(post, view) {
    const p = postPoint(post, width, height);
    const scale = Math.max(0.85, Math.min(width, height) / 720);
    const active = view.call && view.call.postId === post.id;
    const hover = view.hoverPost === post.id;
    const feedback = view.feedback && (view.feedback.postId === post.id || view.feedback.placedPost === post.id);
    const good = feedback && view.feedback.outcome === "hold";
    const bad = feedback && view.feedback.outcome === "miss";

    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 28 * scale, 0, Math.PI * 2);
    ctx.fillStyle = good ? "rgba(61, 222, 200, 0.42)" : bad ? "rgba(255, 107, 87, 0.42)" : "rgba(16, 24, 40, 0.78)";
    ctx.fill();
    ctx.lineWidth = active || hover ? 4 : 2.5;
    ctx.strokeStyle = active ? "#f0c36a" : hover ? "#f6efe2" : "rgba(246, 239, 226, 0.7)";
    ctx.stroke();

    if (active) {
      const glow = 0.35 + Math.sin(pulse * 6) * 0.15;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 38 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(240, 195, 106, ${glow})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    drawLandmark(post, p, scale);

    if (view.placed && view.placed.postId === post.id && view.placed.until > view.now) {
      drawWard(view.placed.wardId, p.x, p.y - 26 * scale, scale);
    }

    const label = post.name;
    ctx.font = `700 ${Math.round(17 * scale)}px Outfit, sans-serif`;
    const labelW = ctx.measureText(label).width + 18;
    ctx.fillStyle = "rgba(8, 12, 22, 0.84)";
    ctx.beginPath();
    ctx.roundRect(p.x - labelW / 2, p.y + 34 * scale, labelW, 26 * scale, 8);
    ctx.fill();
    ctx.fillStyle = "#f6efe2";
    ctx.textAlign = "center";
    ctx.fillText(label, p.x, p.y + 53 * scale);
    ctx.fillStyle = "#f0c36a";
    ctx.font = `700 ${Math.round(14 * scale)}px Outfit, sans-serif`;
    ctx.fillText(post.key, p.x, p.y + 74 * scale);
    ctx.restore();
  }

  function drawWard(wardId, x, y, scale) {
    const color = WARD_COLOR[wardId] || "#f0c36a";
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    if (wardId === "bulwark") {
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, -6);
      ctx.lineTo(8, 8);
      ctx.lineTo(0, 13);
      ctx.lineTo(-8, 8);
      ctx.lineTo(-10, -6);
      ctx.closePath();
      ctx.fill();
    } else if (wardId === "flare") {
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6 + pulse;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
        ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(8, 8);
      ctx.moveTo(8, -8);
      ctx.lineTo(-8, 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRushers(view) {
    if (!view.call) return;
    const post = POSTS.find((item) => item.id === view.call.postId);
    if (!post) return;
    const target = postPoint(post, width, height);
    const edge = {
      x: (post.x < 0.5 ? Math.max(0.03, post.x - 0.3) : Math.min(0.97, post.x + 0.3)) * width,
      y: (post.y < 0.5 ? Math.max(0.08, post.y - 0.22) : Math.min(0.94, post.y + 0.2)) * height,
    };
    ctx.save();
    ctx.strokeStyle = "rgba(255, 107, 87, 0.35)";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(edge.x, edge.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.restore();
    const span = Math.max(1, view.call.expiresAt - view.call.issuedAt);
    const t = Math.min(1, Math.max(0, (view.now - view.call.issuedAt) / span));
    const count = view.waveId >= 3 ? 4 : 3;
    const scale = Math.max(1, Math.min(width, height) / 640);
    for (let i = 0; i < count; i += 1) {
      const lag = i * 0.08;
      const u = Math.min(1, Math.max(0, t - lag));
      const x = lerp(edge.x, target.x, u);
      const y = lerp(edge.y, target.y, u) + Math.sin(view.now / 120 + i) * 4;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = "rgba(255, 107, 87, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 10, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 ? "#ff9a78" : "#ff6b57";
      ctx.beginPath();
      ctx.ellipse(0, 2, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -12, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2a1820";
      ctx.fillRect(-5, -14, 10, 3);
      ctx.restore();
    }
  }

  function drawAttract(now) {
    const t = now / 1000;
    for (let i = 0; i < 5; i += 1) {
      const a = t * 0.4 + i;
      const x = width * (0.5 + Math.cos(a) * 0.28);
      const y = height * (0.52 + Math.sin(a * 1.3) * 0.22);
      ctx.fillStyle = i % 2 ? "rgba(255, 107, 87, 0.8)" : "rgba(61, 222, 200, 0.8)";
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function stepFx(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
      if (p.age >= p.life) particles.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      f.age += dt;
      f.y -= 28 * dt;
      if (f.age >= f.life) floats.splice(i, 1);
    }
    shake = Math.max(0, shake - dt * 8);
  }

  function drawFx() {
    for (const p of particles) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of floats) {
      ctx.globalAlpha = 1 - f.age / f.life;
      ctx.fillStyle = f.color;
      ctx.font = "700 40px Bebas Neue, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function noteFeedback(view) {
    if (!view.feedback || view.feedback._seen) return;
    view.feedback._seen = true;
    const post = POSTS.find((item) => item.id === (view.feedback.placedPost || view.feedback.postId));
    if (!post) return;
    const p = postPoint(post, width, height);
    if (view.feedback.outcome === "hold") {
      const wardId = view.feedback.wardId;
      const color = wardId === "bulwark" ? "#f0c36a" : wardId === "flare" ? "#3ddec8" : "#ff8a6a";
      burst(p.x, p.y, color, wardId === "flare" ? 26 : 20);
      if (wardId === "bulwark") {
        burst(p.x, p.y, "#f6efe2", 8);
      }
      const label = view.feedback.perfect ? `PERFECT +${view.feedback.gained}` : `+${view.feedback.gained}`;
      floatText(p.x, p.y - 28, label, color);
    } else {
      burst(p.x, p.y, "#ff6b57", 12);
      floatText(p.x, p.y - 24, "MISS", "#ff8a6a");
      shake = 1;
    }
  }

  function draw(view, dt) {
    pulse += dt;
    stepFx(dt);
    noteFeedback(view);
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * 8 * shake, (Math.random() - 0.5) * 8 * shake);
    }
    drawSky();
    drawYard();
    if (view.mode === "play" || view.mode === "tutorial") drawRushers(view);
    else drawAttract(view.now);
    for (const post of POSTS) drawPost(post, view);
    drawFx();
    ctx.restore();
  }

  resize();
  return { resize, draw, hitTest };
}
