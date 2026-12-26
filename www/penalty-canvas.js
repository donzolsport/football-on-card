/*
 * Football on Card - 2D Penalty Shootout Visual Engine (60fps Canvas)
 * Renders stadium floodlights, perspective turf, goalposts, dynamic rippling net,
 * animated diving goalkeeper, spinning football with curve/trail, and goal bursts!
 */
(function () {
  function createPenaltyStage(canvas) {
    const ctx = canvas.getContext("2d");
    let W = 360, H = 172, dpr = 1;
    let raf = 0, running = false;
    let tNow = 0;

    // Animation state
    const st = {
      mode: "idle", // idle | kick | settle
      t0: 0,
      dur: 620,
      outcome: "goal", // topbins | goal | saved | post | cpu_goal | cpu_miss
      side: 1,         // -1 left, 1 right
      high: true,
      keeperSide: -1,
      keeperHigh: false,
      netHitX: 0.5,
      netHitY: 0.35,
      netForce: 0,
      shake: 0,
      sparks: [],
      trail: [],
      ball: { x: 0.5, y: 0.86, r: 10, rot: 0, visible: true },
      keeper: { x: 0.5, y: 0.58, tilt: 0, stretch: 0 }
    };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(260, Math.round(rect.width || 348));
      H = Math.max(140, Math.round(rect.height || 168));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawnSparks(nx, ny, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 4.2;
        st.sparks.push({
          x: nx * W, y: ny * H,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.4,
          life: 1,
          size: 2.2 + Math.random() * 3.4,
          color
        });
      }
    }

    function resetIdle() {
      st.mode = "idle";
      st.trail = [];
      st.sparks = [];
      st.netForce = 0;
      st.shake = 0;
      st.ball = { x: 0.5, y: 0.86, r: 10.5, rot: 0, visible: true };
      st.keeper = { x: 0.5, y: 0.59, tilt: 0, stretch: 0 };
    }

    function playKick(outcome) {
      st.mode = "kick";
      st.t0 = performance.now();
      st.dur = outcome === "topbins" ? 540 : 600;
      st.outcome = outcome;
      st.side = Math.random() < 0.5 ? -1 : 1;
      st.high = outcome === "topbins" || (outcome === "post") || Math.random() < 0.45;
      st.trail = [];
      st.netForce = 0;
      st.shake = 0;

      if (outcome === "saved" || outcome === "cpu_miss") {
        st.keeperSide = st.side;
        st.keeperHigh = st.high;
      } else if (outcome === "topbins" || outcome === "goal" || outcome === "cpu_goal") {
        // Keeper either dives opposite way or late/wrong height
        st.keeperSide = Math.random() < 0.72 ? -st.side : st.side;
        st.keeperHigh = !st.high;
      } else {
        st.keeperSide = -st.side;
        st.keeperHigh = false;
      }
    }

    function drawBackground() {
      // Stadium night sky
      const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
      sky.addColorStop(0, "#071436");
      sky.addColorStop(1, "#122f78");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H * 0.62);

      // Floodlight beams
      for (const fx of [W * 0.14, W * 0.86]) {
        const g = ctx.createRadialGradient(fx, 8, 2, fx, 14, W * 0.34);
        g.addColorStop(0, "rgba(255,244,200,0.48)");
        g.addColorStop(0.35, "rgba(180,210,255,0.12)");
        g.addColorStop(1, "rgba(180,210,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H * 0.65);
        ctx.fillStyle = "#fff8dc";
        ctx.beginPath();
        ctx.arc(fx, 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crowd stand silhouette + subtle bokeh dots
      ctx.fillStyle = "#08142e";
      ctx.fillRect(0, H * 0.36, W, H * 0.25);
      for (let i = 0; i < 34; i++) {
        const bx = ((i * 47) % 100) / 100 * W;
        const by = H * (0.40 + ((i * 19) % 16) / 100);
        ctx.fillStyle = i % 5 === 0 ? "rgba(255,199,46,0.28)" : i % 3 === 0 ? "rgba(255,255,255,0.2)" : "rgba(96,165,250,0.22)";
        ctx.beginPath();
        ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pitch turf with perspective mowed stripes
      const pitchY = H * 0.59;
      const turf = ctx.createLinearGradient(0, pitchY, 0, H);
      turf.addColorStop(0, "#15803d");
      turf.addColorStop(1, "#166534");
      ctx.fillStyle = turf;
      ctx.fillRect(0, pitchY, W, H - pitchY);

      ctx.fillStyle = "rgba(255,255,255,0.06)";
      for (let i = 0; i < 5; i += 2) {
        const y0 = pitchY + (H - pitchY) * (i / 5);
        const y1 = pitchY + (H - pitchY) * ((i + 1) / 5);
        ctx.fillRect(0, y0, W, y1 - y0);
      }

      // Pitch goal line & penalty spot
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, pitchY + 2);
      ctx.lineTo(W, pitchY + 2);
      ctx.stroke();

      // Penalty box side lines
      ctx.beginPath();
      ctx.moveTo(W * 0.14, pitchY + 2);
      ctx.lineTo(W * 0.02, H);
      ctx.moveTo(W * 0.86, pitchY + 2);
      ctx.lineTo(W * 0.98, H);
      ctx.stroke();

      // Penalty spot
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.88, 6, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawGoal() {
      const gx = W * 0.17, gw = W * 0.66, gy = H * 0.17, gh = H * 0.43;
      const backInsetX = 14, backInsetY = 10;

      // Dark net interior backing
      ctx.fillStyle = "rgba(6, 18, 42, 0.48)";
      ctx.fillRect(gx, gy, gw, gh);

      // Rippling net mesh
      const cols = 14, rows = 7;
      ctx.strokeStyle = "rgba(255,255,255,0.34)";
      ctx.lineWidth = 1;
      const wave = st.netForce > 0.01 ? Math.sin(tNow * 0.032) * st.netForce * 9 : 0;

      const deform = (px, py) => {
        if (st.netForce <= 0.01) return [px, py];
        const dx = px - st.netHitX * W;
        const dy = py - st.netHitY * H;
        const dist = Math.hypot(dx, dy);
        const pull = Math.max(0, 1 - dist / 65) * wave;
        return [px + pull * 0.7, py - Math.abs(pull) * 0.45];
      };

      for (let c = 0; c <= cols; c++) {
        const t = c / cols;
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const u = r / rows;
          const x = gx + backInsetX * (1 - u) + (gw - backInsetX * 2 * (1 - u)) * t;
          const y = gy + backInsetY * (1 - u) + (gh - backInsetY * (1 - u)) * u;
          const [dx, dy] = deform(x, y);
          if (r === 0) ctx.moveTo(dx, dy); else ctx.lineTo(dx, dy);
        }
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        const u = r / rows;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const t = c / cols;
          const x = gx + backInsetX * (1 - u) + (gw - backInsetX * 2 * (1 - u)) * t;
          const y = gy + backInsetY * (1 - u) + (gh - backInsetY * (1 - u)) * u;
          const [dx, dy] = deform(x, y);
          if (c === 0) ctx.moveTo(dx, dy); else ctx.lineTo(dx, dy);
        }
        ctx.stroke();
      }

      // Crisp white posts & crossbar with shadow
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 6;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      ctx.lineTo(gx, gy);
      ctx.lineTo(gx + gw, gy);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();
      ctx.restore();
    }

    function drawKeeper() {
      const kx = st.keeper.x * W;
      const ky = st.keeper.y * H;
      const tilt = st.keeper.tilt;
      const stretch = st.keeper.stretch;

      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(kx, H * 0.615, 16 + Math.abs(tilt) * 14, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(tilt);

      // Legs / boots
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-5, 6); ctx.lineTo(-8 - stretch * 4, 19);
      ctx.moveTo(5, 6); ctx.lineTo(8 + stretch * 4, 19);
      ctx.stroke();

      // Shorts
      ctx.fillStyle = "#101426";
      ctx.beginPath();
      ctx.roundRect(-9, 1, 18, 8, 3);
      ctx.fill();

      // Bright keeper jersey (neon lime-yellow)
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#101426";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-10, -15, 20, 18, 5);
      ctx.fill();
      ctx.stroke();

      // Arms + gloves
      const armSpread = 15 + stretch * 14;
      const armLift = -10 - stretch * 10;
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-9, -11); ctx.lineTo(-armSpread, armLift);
      ctx.moveTo(9, -11); ctx.lineTo(armSpread, armLift);
      ctx.stroke();

      // Bright red/white goalkeeper gloves
      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.4;
      for (const gx of [-armSpread, armSpread]) {
        ctx.beginPath();
        ctx.arc(gx, armLift, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Head
      ctx.fillStyle = "#e0a97b";
      ctx.strokeStyle = "#101426";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -21, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Hair cap
      ctx.fillStyle = "#1e1b18";
      ctx.beginPath();
      ctx.arc(0, -22.5, 6.4, Math.PI, 0);
      ctx.fill();

      ctx.restore();
    }

    function drawBall() {
      if (!st.ball.visible) return;

      // Glowing trajectory trail
      if (st.trail.length > 1) {
        for (let i = 0; i < st.trail.length; i++) {
          const p = st.trail[i];
          const alpha = (i / st.trail.length) * (st.outcome === "topbins" ? 0.65 : 0.42);
          ctx.fillStyle = st.outcome === "topbins"
            ? `rgba(255, 199, 46, ${alpha.toFixed(2)})`
            : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, Math.max(1.5, p.r * (i / st.trail.length) * 0.85), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const bx = st.ball.x * W, by = st.ball.y * H, r = st.ball.r;

      // Ground shadow
      const shY = Math.min(H * 0.89, Math.max(H * 0.61, by + (0.88 - st.ball.y) * 24 + r));
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath();
      ctx.ellipse(bx, shY, r * 0.9, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Football body
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(st.ball.rot);
      const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      bg.addColorStop(0, "#ffffff");
      bg.addColorStop(0.82, "#e2e8f0");
      bg.addColorStop(1, "#94a3b8");
      ctx.fillStyle = bg;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Classic pentagon patches
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const px = Math.cos(a) * r * 0.42, py = Math.sin(a) * r * 0.42;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawSparks() {
      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const s = st.sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.life -= 0.026;
        if (s.life <= 0) { st.sparks.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function update(now) {
      tNow = now;
      if (st.netForce > 0) st.netForce *= 0.94;
      if (st.shake > 0) st.shake *= 0.84;

      if (st.mode === "idle") {
        // Goalkeeper bouncing nervously on the goal line
        st.keeper.x = 0.5 + Math.sin(now * 0.0042) * 0.075;
        st.keeper.y = 0.585 + Math.abs(Math.sin(now * 0.0084)) * 0.015;
        st.keeper.tilt = Math.sin(now * 0.0042) * 0.08;
        st.keeper.stretch = 0;
        st.ball.x = 0.5;
        st.ball.y = 0.86;
        st.ball.r = 10.5;
      } else if (st.mode === "kick") {
        const raw = (now - st.t0) / st.dur;
        const p = Math.min(1, Math.max(0, raw));
        const ease = 1 - Math.pow(1 - p, 2.2);

        // Target coordinates inside or near goal
        const targetX = st.side < 0 ? (st.outcome === "topbins" ? 0.23 : 0.27) : (st.outcome === "topbins" ? 0.77 : 0.73);
        const targetY = st.outcome === "topbins" ? 0.25 : st.high ? 0.30 : 0.50;

        // Keeper dive motion
        const diveReach = st.outcome === "saved" || st.outcome === "cpu_miss" ? 0.21 : 0.18;
        const diveY = st.keeperHigh ? 0.42 : 0.54;
        st.keeper.x = 0.5 + st.keeperSide * diveReach * Math.min(1, ease * 1.15);
        st.keeper.y = 0.585 + (diveY - 0.585) * Math.min(1, ease * 1.15);
        st.keeper.tilt = st.keeperSide * 1.12 * Math.min(1, ease * 1.2);
        st.keeper.stretch = Math.min(1, ease * 1.3);

        if ((st.outcome === "saved" || st.outcome === "cpu_miss") && p > 0.72) {
          // Ball deflects off goalkeeper gloves!
          const dp = (p - 0.72) / 0.28;
          const hitX = 0.5 + st.side * 0.21;
          const hitY = st.high ? 0.36 : 0.49;
          st.ball.x = hitX + st.side * dp * 0.16;
          st.ball.y = hitY + dp * 0.12 - Math.sin(dp * Math.PI) * 0.08;
          st.ball.r = 6.8;
          st.ball.rot += 0.42 * st.side;
          if (st.sparks.length === 0) {
            st.shake = 5;
            spawnSparks(hitX, hitY, "#fda4af", 14);
          }
        } else {
          // Curved shot trajectory
          const curve = st.side * (st.outcome === "topbins" ? -0.09 : -0.04) * Math.sin(p * Math.PI);
          st.ball.x = 0.5 + (targetX - 0.5) * ease + curve;
          st.ball.y = 0.86 + (targetY - 0.86) * ease - Math.sin(p * Math.PI) * 0.07;
          st.ball.r = 10.5 - 4.2 * ease;
          st.ball.rot += 0.5 * st.side;
          st.trail.push({ x: st.ball.x, y: st.ball.y, r: st.ball.r });
          if (st.trail.length > 14) st.trail.shift();
        }

        if (p >= 1) {
          st.mode = "settle";
          if (st.outcome === "topbins" || st.outcome === "goal" || st.outcome === "cpu_goal") {
            st.netHitX = st.ball.x;
            st.netHitY = st.ball.y;
            st.netForce = st.outcome === "topbins" ? 1.4 : 1.0;
            st.shake = st.outcome === "topbins" ? 7 : 4;
            spawnSparks(st.ball.x, st.ball.y, st.outcome === "topbins" ? "#ffc72e" : "#4ade80", st.outcome === "topbins" ? 26 : 16);
          }
        }
      } else if (st.mode === "settle") {
        // Ball settles down gently onto the turf inside the net
        if (st.outcome === "topbins" || st.outcome === "goal" || st.outcome === "cpu_goal") {
          st.ball.y = Math.min(0.57, st.ball.y + 0.008);
        }
      }
    }

    function frame(now) {
      if (!running) return;
      update(now);
      ctx.save();
      if (st.shake > 0.4) {
        ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      }
      drawBackground();
      drawGoal();
      drawKeeper();
      drawBall();
      drawSparks();
      ctx.restore();
      raf = requestAnimationFrame(frame);
    }

    return {
      start() {
        resize();
        resetIdle();
        if (!running) {
          running = true;
          raf = requestAnimationFrame(frame);
        }
      },
      stop() {
        running = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      },
      resetIdle,
      playKick,
      resize
    };
  }

  window.FOCPenaltyCanvas = { create: createPenaltyStage };
})();
