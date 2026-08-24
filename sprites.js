/* =========================================================================
   TURNING POINT — procedural sprite baker
   -------------------------------------------------------------------------
   Every character, weapon and vehicle in the game is drawn here as layered
   illustrated artwork and baked once into an offscreen canvas, then blitted
   at runtime. Nothing in the finished game is a plain circle or rectangle.

   Soldiers are drawn in local space facing +X (to the right), viewed from
   above and slightly behind: you see the crown of the helmet, the shoulders,
   the pack, and the boots trailing behind.

   Bake resolution is 2x and the sprite is blitted at half size, which gives
   the artwork clean edges without needing image files.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  const SS = 2;            // supersample factor
  const CELL = 72;         // sprite cell size in screen pixels
  const HALF = CELL / 2;

  const cache = new Map();

  function bake(key, w, h, draw) {
    let c = cache.get(key);
    if (c) return c;
    c = U.makeCanvas(w * SS, h * SS);
    const ctx = c.getContext('2d');
    ctx.scale(SS, SS);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    draw(ctx);
    c.cw = w; c.ch = h;
    cache.set(key, c);
    return c;
  }

  /* ------------------------------------------------------------- helpers */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function ell(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, U.TAU);
  }

  function thick(ctx, x1, y1, x2, y2, width, colour) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  /** Vertical cloth gradient: lit from the top of the screen. */
  function clothGrad(ctx, pal, top, bottom) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, pal.uniformLight);
    g.addColorStop(0.45, pal.uniform);
    g.addColorStop(1, pal.uniformDark);
    return g;
  }

  function outline(ctx, colour, width) {
    ctx.strokeStyle = colour || 'rgba(12,12,10,0.55)';
    ctx.lineWidth = width || 1.1;
    ctx.stroke();
  }

  /* =====================================================================
     SOLDIER
     ===================================================================== */

  function drawLeg(ctx, pal, cc, offset, side) {
    // Legs splay outboard of the pack so the stride stays visible from above.
    const hipX = -6.0, hipY = side * 7.0;
    const kneeX = -14.5 + offset, kneeY = side * 10.0;
    const footX = -21.5 + offset * 1.35, footY = side * 11.0;

    // thigh + shin as one tapered limb
    thick(ctx, hipX, hipY, kneeX, kneeY, 8.4, pal.uniformDark);
    thick(ctx, hipX, hipY, kneeX, kneeY, 5.8, pal.uniform);

    // boot
    thick(ctx, kneeX, kneeY, footX, footY, 7.2, '#15120e');
    thick(ctx, kneeX, kneeY, footX, footY, 5.8, pal.boots);
    // boot highlight
    thick(ctx, kneeX + 0.4, kneeY - 1.4, footX + 0.4, footY - 1.4, 1.5,
          U.rgba(U.shade(pal.boots, 0.35), 0.5));

    // puttees / gaiters wrapped at the ankle
    if (cc.puttees) {
      for (let i = 0; i < 3; i++) {
        const t = 0.15 + i * 0.22;
        const px = kneeX + (footX - kneeX) * t;
        const py = kneeY + (footY - kneeY) * t;
        thick(ctx, px, py - 3, px, py + 3, 1.2, U.rgba(pal.uniformLight, 0.75));
      }
    }
  }

  function drawPack(ctx, pal, cc) {
    ctx.save();
    // haversack / bedroll behind the shoulders — kept narrow so the torso
    // stays the widest part of the body and the legs read either side of it
    rr(ctx, -16.5, -6.6, 12, 13.2, 4);
    const g = ctx.createLinearGradient(0, -9, 0, 9);
    g.addColorStop(0, U.shade(pal.pack, 0.16));
    g.addColorStop(1, pal.packDark);
    ctx.fillStyle = g;
    ctx.fill();
    outline(ctx, 'rgba(10,10,8,0.6)', 1.1);

    // flap seam
    ctx.strokeStyle = U.rgba(pal.packDark, 0.9);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-16, -2.8); ctx.lineTo(-5.5, -2.8);
    ctx.moveTo(-16, 2.8);  ctx.lineTo(-5.5, 2.8);
    ctx.stroke();

    // rolled blanket strapped across the top of the pack
    if (cc.bedroll) {
      ctx.save();
      rr(ctx, -18.5, -5.8, 4.6, 11.6, 2.2);
      const bg = ctx.createLinearGradient(-18.5, 0, -13.9, 0);
      bg.addColorStop(0, U.shade(pal.detail, -0.2));
      bg.addColorStop(0.5, pal.detail);
      bg.addColorStop(1, U.shade(pal.detail, -0.3));
      ctx.fillStyle = bg;
      ctx.fill();
      outline(ctx, 'rgba(10,10,8,0.55)', 1);
      ctx.restore();
    }

    // pack straps
    thick(ctx, -14.5, -5.2, -5.5, -5.2, 1.5, pal.webbingDark);
    thick(ctx, -14.5, 5.2, -5.5, 5.2, 1.5, pal.webbingDark);

    // entrenching tool / mess tin
    ctx.fillStyle = U.rgba('#2a2620', 0.85);
    rr(ctx, -13.5, -1.6, 6.4, 3.2, 1.3);
    ctx.fill();
    ctx.restore();
  }

  /* Shoulders are the widest point of the figure — this is what makes the
     silhouette read as a person from directly above rather than as a disc. */
  function torsoPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(3, -13.2);
    ctx.quadraticCurveTo(10.4, -12.4, 12.6, -6.2);
    ctx.quadraticCurveTo(13.8, 0, 12.6, 6.2);
    ctx.quadraticCurveTo(10.4, 12.4, 3, 13.2);
    ctx.lineTo(-7, 10.6);
    ctx.quadraticCurveTo(-12.2, 5.8, -12.2, 0);
    ctx.quadraticCurveTo(-12.2, -5.8, -7, -10.6);
    ctx.closePath();
  }

  function drawTorso(ctx, pal, cc) {
    ctx.save();
    torsoPath(ctx);
    ctx.fillStyle = clothGrad(ctx, pal, -13.5, 13.5);
    ctx.fill();

    // cloth folds
    ctx.save();
    torsoPath(ctx);
    ctx.clip();
    ctx.strokeStyle = U.rgba(pal.uniformDark, 0.55);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3, -10); ctx.quadraticCurveTo(1, 0, -3, 10);
    ctx.moveTo(5, -9);   ctx.quadraticCurveTo(8, 0, 5, 9);
    ctx.stroke();

    // shoulder highlight (light from the top of the screen)
    ctx.fillStyle = U.rgba(pal.uniformLight, 0.35);
    ell(ctx, 2, -10.0, 8.5, 3.2, -0.12);
    ctx.fill();
    // lower-body shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ell(ctx, 1, 10.8, 9.5, 3.4, 0.12);
    ctx.fill();
    ctx.restore();

    torsoPath(ctx);
    outline(ctx, 'rgba(10,10,8,0.68)', 1.15);

    // collar around the base of the neck
    ctx.strokeStyle = U.rgba(pal.uniformDark, 0.95);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(9.0, 0, 5.4, -1.2, 1.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawWebbing(ctx, pal, cc) {
    ctx.save();
    ctx.lineCap = 'round';

    // shoulder braces converging on the chest
    ctx.strokeStyle = pal.webbing;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -12.2); ctx.quadraticCurveTo(7, -7.5, 9.5, -2.4);
    ctx.moveTo(0, 12.2);  ctx.quadraticCurveTo(7, 7.5, 9.5, 2.4);
    ctx.stroke();
    ctx.strokeStyle = U.rgba(pal.webbingDark, 0.6);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -11.2); ctx.quadraticCurveTo(7, -6.7, 9.5, -1.8);
    ctx.moveTo(0, 11.2);  ctx.quadraticCurveTo(7, 6.7, 9.5, 1.8);
    ctx.stroke();

    // waist belt
    ctx.strokeStyle = pal.webbingDark;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-4.5, -11.2);
    ctx.quadraticCurveTo(-7.5, 0, -4.5, 11.2);
    ctx.stroke();

    // ammunition pouches on the chest
    const pouch = (x, y) => {
      rr(ctx, x - 2.6, y - 2.1, 5.2, 4.2, 1.5);
      const g = ctx.createLinearGradient(0, y - 2.1, 0, y + 2.1);
      g.addColorStop(0, U.shade(pal.webbing, 0.14));
      g.addColorStop(1, pal.webbingDark);
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx, 'rgba(10,10,8,0.5)', 0.9);
    };
    if (cc.variant === 'officer') {
      // holster and map case instead of rifle pouches
      rr(ctx, -1.0, 6.2, 5.2, 7.0, 2);
      ctx.fillStyle = pal.webbingDark;
      ctx.fill();
      outline(ctx, 'rgba(10,10,8,0.55)', 0.9);
      rr(ctx, -6.5, -11.0, 7.0, 5.0, 1.4);
      ctx.fillStyle = U.shade(pal.webbing, -0.1);
      ctx.fill();
      outline(ctx, 'rgba(10,10,8,0.5)', 0.9);
      // binoculars on the chest
      ctx.fillStyle = '#22201c';
      rr(ctx, 4.0, -3.0, 5.0, 6.0, 1.6);
      ctx.fill();
    } else {
      pouch(5.0, -7.4);
      pouch(5.0, 7.4);
      pouch(0.6, -9.2);
    }

    // canteen on the hip
    ctx.fillStyle = U.rgba('#4a4436', 0.95);
    ell(ctx, -7.6, 9.2, 2.9, 3.4, 0.2);
    ctx.fill();
    outline(ctx, 'rgba(10,10,8,0.5)', 0.9);

    ctx.restore();
  }

  /* ---------------------------------------------------------- head/helmet */
  /* The helmet sits forward over the chest and is deliberately much narrower
     than the shoulder line — roughly half the shoulder width, as a real head
     is when seen from above. Nation is read from the shell shape. */
  function drawHelmet(ctx, pal, cc) {
    const style = cc.helmetStyle;
    const hx = 7.4, hy = 0;

    // shadow the helmet casts onto the shoulders
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ell(ctx, hx - 1.2, 1.4, 8.6, 8.0);
    ctx.fill();

    // jaw / chin sliver visible ahead of the shell
    ctx.fillStyle = pal.skinDark;
    ell(ctx, 12.6, 0, 3.2, 3.0);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ell(ctx, 13.2, -0.5, 2.3, 2.0);
    ctx.fill();

    ctx.save();

    if (style === 'brodie') {
      // wide flat British disc — unmistakable from above
      ell(ctx, hx, hy, 9.0, 8.5);
      ctx.fillStyle = pal.helmetDark;
      ctx.fill();
      outline(ctx, 'rgba(8,8,6,0.7)', 1.2);
      ell(ctx, hx, hy, 8.1, 7.6);
      ctx.fillStyle = pal.helmet;
      ctx.fill();
      // raised central dome
      ell(ctx, hx + 0.3, hy - 0.3, 5.1, 4.8);
      const g = ctx.createRadialGradient(hx - 1.8, hy - 2.4, 1, hx, hy, 5.4);
      g.addColorStop(0, pal.helmetRim);
      g.addColorStop(0.55, pal.helmet);
      g.addColorStop(1, pal.helmetDark);
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx, 'rgba(8,8,6,0.4)', 0.9);

    } else if (style === 'stahlhelm') {
      // German shell: rounded crown with a flared skirt sweeping to the rear
      ctx.beginPath();
      ctx.moveTo(hx + 6.9, -3.3);
      ctx.quadraticCurveTo(hx + 8.1, 0, hx + 6.9, 3.3);
      ctx.quadraticCurveTo(hx + 2.9, 8.2, hx - 3.3, 7.5);
      ctx.quadraticCurveTo(hx - 8.2, 6.0, hx - 8.1, 0);
      ctx.quadraticCurveTo(hx - 8.2, -6.0, hx - 3.3, -7.5);
      ctx.quadraticCurveTo(hx + 2.9, -8.2, hx + 6.9, -3.3);
      ctx.closePath();
      const g = ctx.createRadialGradient(hx - 1.9, -2.6, 1, hx, 0, 8.6);
      g.addColorStop(0, pal.helmetRim);
      g.addColorStop(0.5, pal.helmet);
      g.addColorStop(1, pal.helmetDark);
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx, 'rgba(8,8,6,0.72)', 1.2);
      // skirt shadow line
      ctx.strokeStyle = 'rgba(10,10,8,0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(hx - 0.4, 0, 5.5, 5.6, 0, 0, U.TAU);
      ctx.stroke();

    } else if (style === 'ssh40') {
      ell(ctx, hx, hy, 7.1, 6.9);
      const g = ctx.createRadialGradient(hx - 1.9, -2.3, 1, hx, 0, 7.5);
      g.addColorStop(0, pal.helmetRim);
      g.addColorStop(0.5, pal.helmet);
      g.addColorStop(1, pal.helmetDark);
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx, 'rgba(8,8,6,0.72)', 1.2);
      // ventilation comb along the crown
      ctx.strokeStyle = 'rgba(10,10,8,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hx - 3.6, 0); ctx.lineTo(hx + 4.0, 0);
      ctx.stroke();

    } else if (style === 'type90') {
      ell(ctx, hx, hy, 7.0, 6.7);
      const g = ctx.createRadialGradient(hx - 1.9, -2.3, 1, hx, 0, 7.2);
      g.addColorStop(0, pal.helmetRim);
      g.addColorStop(0.5, pal.helmet);
      g.addColorStop(1, pal.helmetDark);
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx, 'rgba(8,8,6,0.72)', 1.2);
      // small front brim
      ctx.fillStyle = pal.helmetDark;
      ell(ctx, hx + 5.4, 0, 2.2, 3.9);
      ctx.fill();
      // brass star
      ctx.fillStyle = '#c9a227';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * (U.TAU / 5);
        const b = a + U.TAU / 10;
        ctx.lineTo(hx + 4.4 + Math.cos(a) * 1.6, Math.sin(a) * 1.6);
        ctx.lineTo(hx + 4.4 + Math.cos(b) * 0.72, Math.sin(b) * 0.72);
      }
      ctx.closePath();
      ctx.fill();

    } else { // 'm1' — US shell with a shallow all-round brim
      ell(ctx, hx, hy, 7.7, 7.3);
      ctx.fillStyle = pal.helmetDark;
      ctx.fill();
      outline(ctx, 'rgba(8,8,6,0.7)', 1.2);
      ell(ctx, hx + 0.25, hy - 0.25, 6.7, 6.4);
      const g = ctx.createRadialGradient(hx - 2.0, -2.5, 1, hx, 0, 7.2);
      g.addColorStop(0, pal.helmetRim);
      g.addColorStop(0.5, pal.helmet);
      g.addColorStop(1, pal.helmetDark);
      ctx.fillStyle = g;
      ctx.fill();
      outline(ctx, 'rgba(8,8,6,0.35)', 0.85);
    }

    // scrim netting over the shell
    if (cc.netting) {
      ctx.save();
      const nr = style === 'brodie' ? 8.0 : 6.8;
      ell(ctx, hx, hy, nr, nr * 0.94);
      ctx.clip();
      ctx.strokeStyle = 'rgba(20,22,16,0.32)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let i = -9; i <= 9; i += 2.4) {
        ctx.moveTo(hx + i, -9); ctx.lineTo(hx + i, 9);
        ctx.moveTo(hx - 9, i);  ctx.lineTo(hx + 9, i);
      }
      ctx.stroke();
      ctx.restore();
    }

    // specular highlight
    ctx.fillStyle = 'rgba(255,255,240,0.16)';
    ell(ctx, hx - 1.9, -2.7, 3.1, 1.8, -0.5);
    ctx.fill();

    // chin strap
    ctx.strokeStyle = 'rgba(20,18,14,0.5)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(hx + 0.8, 0, 6.2, -0.8, 0.8);
    ctx.stroke();

    ctx.restore();
  }

  function drawOfficerCap(ctx, pal, cc) {
    const hx = 7.2;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ell(ctx, hx - 1.2, 1.4, 7.6, 7.2); ctx.fill();

    ctx.fillStyle = pal.skinDark;
    ell(ctx, 12.6, 0, 3.2, 3.0); ctx.fill();
    ctx.fillStyle = pal.skin;
    ell(ctx, 13.2, -0.5, 2.3, 2.0); ctx.fill();

    // stiff peak jutting forward — the officer's read at a glance
    ctx.fillStyle = '#16130f';
    ell(ctx, hx + 5.9, 0, 2.6, 4.6);
    ctx.fill();
    outline(ctx, 'rgba(8,8,6,0.6)', 0.9);

    // crown
    ell(ctx, hx, 0, 6.9, 6.5);
    const g = ctx.createRadialGradient(hx - 1.9, -2.4, 1, hx, 0, 7.2);
    g.addColorStop(0, U.shade(pal.uniformLight, 0.1));
    g.addColorStop(0.55, pal.uniform);
    g.addColorStop(1, pal.uniformDark);
    ctx.fillStyle = g;
    ctx.fill();
    outline(ctx, 'rgba(8,8,6,0.72)', 1.2);

    // cap band
    ctx.strokeStyle = U.rgba(pal.webbingDark, 0.95);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(hx, 0, 5.6, -1.3, 1.3);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,240,0.14)';
    ell(ctx, hx - 1.8, -2.5, 2.9, 1.7, -0.5);
    ctx.fill();
  }

  /* -------------------------------------------------------------- prone */
  /* A soldier who is out of the fight: face-down, slumped, helmet knocked
     clear. Deliberately restrained — no wounds, no blood. */
  function drawProne(ctx, pal, cc) {
    ctx.save();
    ctx.rotate(0.18);          // slight twist so it never reads as a symmetrical X

    // legs — one trailing straight, one folded under
    thick(ctx, -6, -4.5, -18, -7.5, 8.0, pal.uniformDark);
    thick(ctx, -18, -7.5, -24, -8.5, 6.8, pal.boots);
    thick(ctx, -6, 4.5, -16, 9.5, 8.0, pal.uniformDark);
    thick(ctx, -16, 9.5, -19, 15.5, 6.8, pal.boots);

    // arm flung forward, other tucked beneath the body
    thick(ctx, 2, -8, 12, -14, 5.6, pal.uniformDark);
    ctx.fillStyle = pal.skin;
    ell(ctx, 13, -14.6, 2.3, 2.1); ctx.fill();
    thick(ctx, 1, 8, 8, 11, 5.4, pal.uniformDark);

    // torso, flattened against the ground
    ctx.save();
    ctx.scale(0.98, 0.90);
    torsoPath(ctx);
    const g = ctx.createLinearGradient(0, -13, 0, 13);
    g.addColorStop(0, pal.uniform);
    g.addColorStop(1, pal.uniformDark);
    ctx.fillStyle = g;
    ctx.fill();
    outline(ctx, 'rgba(10,10,8,0.62)', 1.1);
    ctx.restore();

    // pack still on the back
    rr(ctx, -16, -7, 11, 14, 4);
    ctx.fillStyle = pal.packDark;
    ctx.fill();
    outline(ctx, 'rgba(10,10,8,0.55)', 1);

    // bare head, face down
    ctx.fillStyle = pal.skinDark;
    ell(ctx, 10.5, 1.5, 5.0, 4.6); ctx.fill();
    outline(ctx, 'rgba(10,10,8,0.5)', 0.9);
    ctx.fillStyle = '#3a2c1e';
    ell(ctx, 9.6, 1.2, 3.8, 3.5); ctx.fill();

    // helmet knocked clear and lying upturned beside the head
    ctx.save();
    ctx.translate(14.5, 9.5);
    ctx.rotate(-0.6);
    ell(ctx, 0, 0, 6.6, 6.2);
    ctx.fillStyle = pal.helmetDark;
    ctx.fill();
    outline(ctx, 'rgba(8,8,6,0.7)', 1.1);
    ell(ctx, 0, 0, 4.6, 4.3);
    ctx.fillStyle = U.shade(pal.helmetDark, -0.25);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  /* ------------------------------------------------------- soldier bake */
  const POSE_FRAMES = { idle: 1, walk: 8, sprint: 8, hit: 1, dead: 1 };

  function makeCfg(faction, variant) {
    const country = TP.COUNTRIES[faction];
    return {
      pal: country.palette,
      helmetStyle: country.helmetStyle,
      netting: country.netting,
      variant: variant,
      puttees: faction === 'jpn' || faction === 'ussr',
      bedroll: faction === 'usa' || faction === 'ussr'
    };
  }

  /** Head bob and forward lean for a given pose frame. */
  function poseMotion(pose, frame) {
    let stride = 0, phase = 0, lean = 0, bob = 0;
    if (pose === 'walk') {
      phase = (frame / POSE_FRAMES.walk) * U.TAU;
      stride = 4.6;
      bob = Math.sin(phase * 2) * 0.5;
    } else if (pose === 'sprint') {
      phase = (frame / POSE_FRAMES.sprint) * U.TAU;
      stride = 7.4;
      lean = 1.6;
      bob = Math.sin(phase * 2) * 0.9;
    } else if (pose === 'hit') {
      lean = -1.4;
    }
    return { stride: stride, phase: phase, lean: lean, bob: bob };
  }

  /* The body is baked WITHOUT the head. In a top-down view the helmet is the
     highest point of the figure, so it has to be composited last — above the
     arms and the weapon — or the soldier reads as a pile of limbs. */
  function bakeSoldierBody(faction, variant, pose, frame) {
    const cc = makeCfg(faction, variant);
    const pal = cc.pal;
    const key = 's|' + faction + '|' + variant + '|' + pose + '|' + frame;

    return bake(key, CELL, CELL, (ctx) => {
      ctx.translate(HALF, HALF);

      if (pose === 'dead') { drawProne(ctx, pal, cc); return; }

      const m = poseMotion(pose, frame);
      const swing = Math.sin(m.phase) * m.stride;

      ctx.save();
      ctx.translate(m.lean, m.bob);
      drawLeg(ctx, pal, cc, -swing, 1);
      drawLeg(ctx, pal, cc, swing, -1);
      drawPack(ctx, pal, cc);
      drawTorso(ctx, pal, cc);
      drawWebbing(ctx, pal, cc);
      ctx.restore();
    });
  }

  function bakeSoldierHead(faction, variant) {
    const cc = makeCfg(faction, variant);
    return bake('sh|' + faction + '|' + variant, CELL, CELL, (ctx) => {
      ctx.translate(HALF, HALF);
      if (variant === 'officer') drawOfficerCap(ctx, cc.pal, cc);
      else drawHelmet(ctx, cc.pal, cc);
    });
  }

  /* =====================================================================
     ARMS  (drawn live over the baked body so they can react to reloads,
     grenade throws and weapon swaps)
     ===================================================================== */
  function limb(ctx, pal, shX, shY, elX, elY, hX, hY) {
    ctx.strokeStyle = 'rgba(10,10,8,0.5)';
    ctx.lineWidth = 5.8;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.quadraticCurveTo(elX, elY, hX, hY);
    ctx.stroke();
    ctx.strokeStyle = pal.uniformDark;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.quadraticCurveTo(elX, elY, hX, hY);
    ctx.stroke();
    ctx.strokeStyle = pal.uniform;
    ctx.lineWidth = 2.9;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.quadraticCurveTo(elX, elY, hX, hY);
    ctx.stroke();
    // cuff then hand, so the skin never reads as a floating dot
    ctx.fillStyle = pal.webbingDark;
    ell(ctx, hX - 1.9, hY - 0.5, 1.9, 2.0);
    ctx.fill();
    ctx.fillStyle = pal.skinDark;
    ell(ctx, hX, hY, 2.0, 1.9);
    ctx.fill();
    ctx.fillStyle = pal.skin;
    ell(ctx, hX - 0.2, hY - 0.5, 1.25, 1.05);
    ctx.fill();
  }

  /** Both arms up on a shouldered weapon. `support` is how far forward the
   *  leading hand reaches along the stock. */
  function drawArms(ctx, pal, support, grip) {
    const s = support === undefined ? 20 : support;
    const g = grip === undefined ? 12 : grip;
    limb(ctx, pal, 3, -10.5, 10, -7.5, s, -1.2);   // support hand
    limb(ctx, pal, 3, 10.5, 9, 7.0, g, 4.0);       // trigger hand
  }

  /** One arm cocked back for a grenade throw. Returns the hand position so
   *  the grenade can be drawn in it. */
  function drawThrowArm(ctx, pal, t) {
    // t: 0 = wound fully back, 1 = fully extended
    const ang = U.lerp(-2.45, 0.30, U.smoothstep(t));
    const len = U.lerp(12, 20, U.smoothstep(t));
    const hx = Math.cos(ang) * len;
    const hy = -11.5 + Math.sin(ang) * len * 0.55;
    limb(ctx, pal, 2, -11.5, hx * 0.55, hy * 0.75 - 3, hx, hy);
    // off hand stays braced across the body
    limb(ctx, pal, 2, 11.5, 8, 7.5, 11, 4.0);
    return { x: hx, y: hy };
  }

  /* =====================================================================
     COMPOSITED SOLDIER
     One entry point used by the player, every enemy and the menus, so what
     the preview shows is exactly what the battlefield draws.
     ===================================================================== */
  function drawSoldierFull(ctx, o) {
    const country = TP.COUNTRIES[o.faction];
    const pal = country.palette;
    const variant = o.variant || 'soldier';
    const pose = o.pose || 'idle';
    const frame = o.frame || 0;

    const body = TP.sprites.soldier(o.faction, variant, pose, frame);
    ctx.drawImage(body, -HALF, -HALF, CELL, CELL);

    // The fallen pose is baked complete — no arms, weapon or head on top.
    if (pose === 'dead') return null;

    const wpn = o.weaponId ? TP.sprites.weapon(o.weaponId) : null;
    const armMode = o.armMode || 'aim';
    const m = poseMotion(pose, frame);
    let hand = null;

    /* ---- layer 2: arms and weapon, between body and head ---- */
    if (armMode === 'throw') {
      hand = drawThrowArm(ctx, pal, o.armT === undefined ? 0 : o.armT);
      if (wpn) {                       // weapon slung across the back
        ctx.save();
        ctx.translate(-7, 7);
        ctx.rotate(-0.62);
        ctx.drawImage(wpn, -wpn.gripX, -wpn.midY, wpn.cw, wpn.ch);
        ctx.restore();
      }
    } else if (!wpn) {
      drawArms(ctx, pal);
    } else {
      const anchorX = o.anchorX === undefined ? 11 : o.anchorX;
      const reach = wpn.muzzleX - wpn.gripX;

      ctx.save();
      ctx.translate(anchorX, 1.6);
      if (armMode === 'reload') ctx.rotate(0.34);   // muzzle dips while reloading
      ctx.drawImage(wpn, -wpn.gripX, -wpn.midY, wpn.cw, wpn.ch);
      ctx.restore();

      if (armMode === 'reload') {
        const pull = Math.sin(U.clamp(o.armT || 0, 0, 1) * Math.PI);
        limb(ctx, pal, 3, -10.5, 9, -6, 12 - pull * 2.5, -0.5 + pull * 8.5);
        limb(ctx, pal, 3, 10.5, 9, 7.0, anchorX + 1.5, 4.6);
      } else {
        drawArms(ctx, pal, Math.min(anchorX + reach * 0.46, 24), anchorX + 1.5);
      }
    }

    /* ---- layer 3: the head, always on top ---- */
    const head = bakeSoldierHead(o.faction, variant);
    ctx.save();
    ctx.translate(m.lean * 1.4, m.bob);
    ctx.drawImage(head, -HALF, -HALF, CELL, CELL);
    ctx.restore();

    return hand;
  }

  /** Where the muzzle sits in soldier-local space, for flashes and tracers. */
  function muzzleOffset(weaponId, anchorX) {
    const wpn = TP.sprites.weapon(weaponId);
    const ax = anchorX === undefined ? 10.5 : anchorX;
    return { x: ax + (wpn.muzzleX - wpn.gripX), y: 1.4 };
  }

  /* =====================================================================
     WEAPONS
     ===================================================================== */
  function bakeWeapon(id) {
    const w = TP.WEAPONS[id];
    const a = w.art;
    const W = a.len + 14;
    const H = 30;

    const c = bake('w|' + id, W, H, (ctx) => {
      ctx.translate(6, H / 2);
      const metal = a.metal, wood = a.wood;
      const L = a.len;
      const barrel = a.barrel;
      const recvX = L - barrel - 8;

      // ---- stock -------------------------------------------------------
      if (a.stock === 'wood') {
        ctx.beginPath();
        ctx.moveTo(0, -2.2);
        ctx.quadraticCurveTo(-1.5, 0, 0, 3.4);
        ctx.lineTo(recvX * 0.55, 3.0);
        ctx.lineTo(recvX * 0.55, -2.6);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, -3, 0, 4);
        g.addColorStop(0, U.shade(wood, 0.22));
        g.addColorStop(0.5, wood);
        g.addColorStop(1, U.shade(wood, -0.3));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(10,8,6,0.7)'; ctx.lineWidth = 0.9; ctx.stroke();
        // wood grain
        ctx.strokeStyle = U.rgba(U.shade(wood, -0.35), 0.5);
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(1, 0.4); ctx.lineTo(recvX * 0.5, 0.2);
        ctx.moveTo(1, 1.8); ctx.lineTo(recvX * 0.5, 1.6);
        ctx.stroke();
        // butt plate
        ctx.fillStyle = '#2a2622';
        rr(ctx, -1.4, -2.6, 2.2, 6.4, 0.8);
        ctx.fill();
      } else if (a.stock === 'wire') {
        ctx.strokeStyle = '#5b6066'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(recvX * 0.5, -1.2);
        ctx.moveTo(0, 0); ctx.lineTo(recvX * 0.5, 2.0);
        ctx.moveTo(0, -2.6); ctx.lineTo(0, 2.6);
        ctx.stroke();
      } else if (a.stock === 'folding') {
        ctx.strokeStyle = '#3d4247'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0.5, -1.6); ctx.lineTo(recvX * 0.55, -1.6);
        ctx.moveTo(0.5, 2.4);  ctx.lineTo(recvX * 0.55, 2.4);
        ctx.moveTo(0.5, -1.6); ctx.lineTo(0.5, 2.4);
        ctx.stroke();
      }

      // ---- receiver ----------------------------------------------------
      const rw = a.stock === 'none' ? L * 0.55 : L - recvX * 0.45 - barrel + 2;
      const rx = a.stock === 'none' ? 0 : recvX * 0.45;
      rr(ctx, rx, -3.2, rw, 6.0, 1.4);
      const rg = ctx.createLinearGradient(0, -3.2, 0, 2.8);
      rg.addColorStop(0, U.shade(metal, 0.3));
      rg.addColorStop(0.45, metal);
      rg.addColorStop(1, U.shade(metal, -0.35));
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,8,10,0.75)'; ctx.lineWidth = 0.9; ctx.stroke();

      // bolt handle
      if (a.bolt) {
        ctx.fillStyle = U.shade(metal, -0.15);
        rr(ctx, rx + rw * 0.55, 2.2, 5, 2.4, 1);
        ctx.fill();
        ctx.fillStyle = U.shade(metal, 0.2);
        ell(ctx, rx + rw * 0.55 + 5.4, 3.6, 1.6, 1.6);
        ctx.fill();
      }
      if (a.toggle) {
        ctx.strokeStyle = U.shade(metal, 0.25); ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(rx + 3, -3.4); ctx.lineTo(rx + 6, -5.4); ctx.lineTo(rx + 9, -3.4);
        ctx.stroke();
      }

      // ---- barrel ------------------------------------------------------
      const bx = L - barrel;
      rr(ctx, bx, -1.7, barrel, 3.4, 1.2);
      const bg = ctx.createLinearGradient(0, -1.7, 0, 1.7);
      bg.addColorStop(0, U.shade(metal, 0.35));
      bg.addColorStop(0.5, metal);
      bg.addColorStop(1, U.shade(metal, -0.4));
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();

      // wooden handguard over the rear half of the barrel
      if (a.stock === 'wood' && w.class !== 'pistol') {
        rr(ctx, bx - 1, -2.9, barrel * 0.52, 5.2, 1.6);
        const hg = ctx.createLinearGradient(0, -2.9, 0, 2.3);
        hg.addColorStop(0, U.shade(wood, 0.2));
        hg.addColorStop(1, U.shade(wood, -0.3));
        ctx.fillStyle = hg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(10,8,6,0.65)'; ctx.lineWidth = 0.8; ctx.stroke();
      }

      // cooling jacket for the MG42 / perforated shroud
      if (a.mag === 'belt') {
        ctx.strokeStyle = 'rgba(8,8,10,0.6)';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 5; i++) {
          ell(ctx, bx + 4 + i * 3.4, 0, 1.0, 1.0);
          ctx.stroke();
        }
      }

      // muzzle
      ctx.fillStyle = '#15171a';
      ell(ctx, L, 0, 1.5, 1.9);
      ctx.fill();

      // ---- sights ------------------------------------------------------
      if (a.sight) {
        ctx.fillStyle = U.shade(metal, -0.2);
        rr(ctx, L - 3.5, -4.4, 1.6, 3.0, 0.5); ctx.fill();
        rr(ctx, rx + rw - 4, -4.2, 1.8, 2.8, 0.5); ctx.fill();
      }

      // ---- magazine ----------------------------------------------------
      const mx = rx + rw * 0.42;
      if (a.mag === 'box') {
        ctx.save();
        ctx.translate(mx, 2.6);
        ctx.rotate(0.06);
        rr(ctx, -2.4, 0, 4.8, a.magLen || 9, 1.2);
        const mg = ctx.createLinearGradient(-2.4, 0, 2.4, 0);
        mg.addColorStop(0, U.shade(metal, 0.2));
        mg.addColorStop(1, U.shade(metal, -0.35));
        ctx.fillStyle = mg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();
      } else if (a.mag === 'drum') {
        ell(ctx, mx + 1, 5.2, 6.2, 6.2);
        const dg = ctx.createRadialGradient(mx - 1, 3.4, 1, mx + 1, 5.2, 6.6);
        dg.addColorStop(0, U.shade(metal, 0.3));
        dg.addColorStop(1, U.shade(metal, -0.4));
        ctx.fillStyle = dg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.75)'; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = U.rgba(U.shade(metal, 0.25), 0.6);
        ctx.lineWidth = 0.7;
        ell(ctx, mx + 1, 5.2, 3.2, 3.2); ctx.stroke();
      } else if (a.mag === 'pan') {
        ell(ctx, mx + 2, -5.6, 7.2, 7.2);
        const pg = ctx.createRadialGradient(mx, -7.4, 1, mx + 2, -5.6, 7.6);
        pg.addColorStop(0, U.shade(metal, 0.28));
        pg.addColorStop(1, U.shade(metal, -0.4));
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.75)'; ctx.lineWidth = 0.9; ctx.stroke();
      } else if (a.mag === 'side') {
        ctx.save();
        ctx.translate(mx, -2.4);
        ctx.rotate(-0.08);
        rr(ctx, -2.2, -(a.magLen || 9), 4.4, a.magLen || 9, 1.2);
        ctx.fillStyle = U.shade(metal, -0.15);
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();
      } else if (a.mag === 'top') {
        rr(ctx, mx - 2.2, -(a.magLen || 9) - 2.6, 4.6, a.magLen || 9, 1.2);
        ctx.fillStyle = U.shade(metal, -0.1);
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
      } else if (a.mag === 'belt') {
        ctx.fillStyle = '#6b5a3a';
        rr(ctx, mx - 2, 2.4, 12, 3.2, 1);
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.6)'; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.fillStyle = '#c9a227';
        for (let i = 0; i < 5; i++) { ell(ctx, mx + i * 2.3, 4, 0.7, 1.3); ctx.fill(); }
      } else if (a.mag === 'cylinder') {
        ell(ctx, rx + rw * 0.45, 0.4, 3.2, 3.4);
        ctx.fillStyle = U.shade(metal, -0.1);
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
      }

      // pistol grip / grip frame
      if (a.mag === 'grip' || a.grip || w.class === 'pistol') {
        ctx.save();
        const gx = w.class === 'pistol' ? L * 0.18 : rx + rw * 0.22;
        ctx.translate(gx, 2.4);
        ctx.rotate(0.28);
        rr(ctx, -2.1, 0, 4.2, w.class === 'pistol' ? 8 : 6.5, 1.4);
        const gg = ctx.createLinearGradient(-2, 0, 2, 0);
        gg.addColorStop(0, U.shade(wood, 0.15));
        gg.addColorStop(1, U.shade(wood, -0.35));
        ctx.fillStyle = gg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();
      }

      // bipod folded under the barrel
      if (a.bipod) {
        ctx.strokeStyle = '#3a3e42'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx + barrel * 0.62, 1.6); ctx.lineTo(bx + barrel * 0.78, 6.2);
        ctx.moveTo(bx + barrel * 0.62, 1.6); ctx.lineTo(bx + barrel * 0.46, 6.2);
        ctx.stroke();
      }
    });

    c.gripX = 6 + (w.class === 'pistol' ? a.len * 0.2 : a.len * 0.3);
    c.muzzleX = 6 + a.len;
    c.midY = H / 2;
    return c;
  }

  /* =====================================================================
     TANKS
     ===================================================================== */
  function bakeTankHull(id) {
    const t = TP.TANKS[id];
    const W = t.len + 24, H = t.wid + 30;
    return bake('th|' + id, W, H, (ctx) => {
      ctx.translate(W / 2, H / 2);
      const L = t.len, Wd = t.wid;

      // ---- tracks (both sides) ----------------------------------------
      const trackW = 11;
      [-1, 1].forEach((side) => {
        const ty = side * (Wd / 2 + trackW / 2 - 2);
        rr(ctx, -L / 2 - 3, ty - trackW / 2, L + 6, trackW, 4);
        const g = ctx.createLinearGradient(0, ty - trackW / 2, 0, ty + trackW / 2);
        g.addColorStop(0, U.shade(t.track, 0.28));
        g.addColorStop(0.5, t.track);
        g.addColorStop(1, U.shade(t.track, -0.35));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(6,6,6,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();

        // track links
        ctx.save();
        rr(ctx, -L / 2 - 3, ty - trackW / 2, L + 6, trackW, 4);
        ctx.clip();
        ctx.strokeStyle = 'rgba(0,0,0,0.42)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let x = -L / 2 - 2; x < L / 2 + 4; x += 5.5) {
          ctx.moveTo(x, ty - trackW / 2); ctx.lineTo(x, ty + trackW / 2);
        }
        ctx.stroke();
        ctx.restore();

        // road wheels showing through
        ctx.fillStyle = U.rgba(U.shade(t.track, 0.18), 0.55);
        for (let x = -L / 2 + 8; x < L / 2 - 4; x += 13) {
          ell(ctx, x, ty, 4.4, 3.4); ctx.fill();
        }
        // drive sprocket + idler
        ctx.fillStyle = U.shade(t.track, 0.3);
        ell(ctx, -L / 2 + 2, ty, 5.2, 4.4); ctx.fill();
        ell(ctx, L / 2 - 2, ty, 5.2, 4.4); ctx.fill();
      });

      // ---- hull --------------------------------------------------------
      ctx.beginPath();
      ctx.moveTo(-L / 2, -Wd / 2 + 4);
      ctx.lineTo(L / 2 - 10, -Wd / 2 + 2);
      ctx.lineTo(L / 2, -Wd / 2 + 9);      // sloped glacis corner
      ctx.lineTo(L / 2, Wd / 2 - 9);
      ctx.lineTo(L / 2 - 10, Wd / 2 - 2);
      ctx.lineTo(-L / 2, Wd / 2 - 4);
      ctx.closePath();
      const hg = ctx.createLinearGradient(0, -Wd / 2, 0, Wd / 2);
      hg.addColorStop(0, U.shade(t.hull, 0.22));
      hg.addColorStop(0.42, t.hull);
      hg.addColorStop(1, t.hullDark);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();

      // glacis plate seam
      ctx.strokeStyle = U.rgba(t.hullDark, 0.9);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(L / 2 - 16, -Wd / 2 + 3); ctx.lineTo(L / 2 - 16, Wd / 2 - 3);
      ctx.moveTo(-L / 2 + 14, -Wd / 2 + 4); ctx.lineTo(-L / 2 + 14, Wd / 2 - 4);
      ctx.stroke();

      // rivets along the hull edge
      ctx.fillStyle = U.rgba(U.shade(t.hull, 0.35), 0.8);
      for (let x = -L / 2 + 6; x < L / 2 - 6; x += 9) {
        ell(ctx, x, -Wd / 2 + 3.2, 1.15, 1.15); ctx.fill();
        ell(ctx, x, Wd / 2 - 3.2, 1.15, 1.15); ctx.fill();
      }

      // driver's hatch + hull machine gun
      ctx.fillStyle = t.hullDark;
      ell(ctx, L / 2 - 12, -9, 5.4, 4.6); ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.7)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#26282a';
      rr(ctx, L / 2 - 6, 6, 11, 3.2, 1.4); ctx.fill();

      // engine deck grille at the rear
      ctx.fillStyle = U.rgba('#1c1e1a', 0.55);
      rr(ctx, -L / 2 + 5, -Wd / 2 + 8, 20, Wd - 16, 3);
      ctx.fill();
      ctx.strokeStyle = U.rgba(U.shade(t.hull, 0.25), 0.55);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let y = -Wd / 2 + 11; y < Wd / 2 - 8; y += 4) {
        ctx.moveTo(-L / 2 + 6, y); ctx.lineTo(-L / 2 + 24, y);
      }
      ctx.stroke();

      // stowage box + tools
      ctx.fillStyle = U.shade(t.trim, -0.1);
      rr(ctx, -L / 2 + 3, -Wd / 2 - 6, 16, 7, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.7)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-L / 2 + 24, Wd / 2 + 2); ctx.lineTo(-L / 2 + 40, Wd / 2 + 2);
      ctx.stroke();

      // exhaust
      ctx.fillStyle = '#2a2723';
      rr(ctx, -L / 2 - 2, -6, 5, 12, 2); ctx.fill();

      // top-light sheen
      ctx.fillStyle = 'rgba(255,255,240,0.055)';
      ctx.beginPath();
      ctx.moveTo(-L / 2, -Wd / 2 + 4);
      ctx.lineTo(L / 2 - 10, -Wd / 2 + 2);
      ctx.lineTo(L / 2 - 10, -Wd / 2 + 12);
      ctx.lineTo(-L / 2, -Wd / 2 + 14);
      ctx.closePath();
      ctx.fill();
    });
  }

  function bakeTankTurret(id) {
    const t = TP.TANKS[id];
    const W = t.turretLen + t.barrelLen + 30, H = t.turretWid + 22;
    const c = bake('tt|' + id, W, H, (ctx) => {
      const ox = t.turretLen / 2 + 12;
      ctx.translate(ox, H / 2);
      const TL = t.turretLen, TW = t.turretWid;

      // shadow cast onto the hull
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      rr(ctx, -TL / 2 + 2, -TW / 2 + 3, TL, TW, 9);
      ctx.fill();

      // barrel
      const by = 0;
      rr(ctx, TL / 2 - 4, by - 2.6, t.barrelLen + 6, 5.2, 2.2);
      const bg = ctx.createLinearGradient(0, by - 2.6, 0, by + 2.6);
      bg.addColorStop(0, U.shade(t.hull, 0.3));
      bg.addColorStop(0.5, t.hull);
      bg.addColorStop(1, U.shade(t.hullDark, -0.2));
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.85)'; ctx.lineWidth = 1.2; ctx.stroke();
      // muzzle brake
      ctx.fillStyle = U.shade(t.hullDark, -0.1);
      rr(ctx, TL / 2 + t.barrelLen - 2, by - 3.6, 8, 7.2, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.8)'; ctx.stroke();

      // mantlet
      ctx.fillStyle = U.shade(t.hull, -0.08);
      rr(ctx, TL / 2 - 9, -TW / 2 + 4, 10, TW - 8, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.8)'; ctx.lineWidth = 1.1; ctx.stroke();

      // turret body — rounded front, flatter rear
      ctx.beginPath();
      ctx.moveTo(-TL / 2 + 4, -TW / 2);
      ctx.lineTo(TL / 2 - 6, -TW / 2 + 1);
      ctx.quadraticCurveTo(TL / 2 + 1, -TW / 2 + 3, TL / 2 + 1, 0);
      ctx.quadraticCurveTo(TL / 2 + 1, TW / 2 - 3, TL / 2 - 6, TW / 2 - 1);
      ctx.lineTo(-TL / 2 + 4, TW / 2);
      ctx.quadraticCurveTo(-TL / 2 - 3, TW / 2 - 2, -TL / 2 - 3, 0);
      ctx.quadraticCurveTo(-TL / 2 - 3, -TW / 2 + 2, -TL / 2 + 4, -TW / 2);
      ctx.closePath();
      const tg = ctx.createLinearGradient(0, -TW / 2, 0, TW / 2);
      tg.addColorStop(0, U.shade(t.hull, 0.28));
      tg.addColorStop(0.4, t.hull);
      tg.addColorStop(1, t.hullDark);
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.9)'; ctx.lineWidth = 1.4; ctx.stroke();

      // commander's cupola
      ell(ctx, -TL / 4, 0, 7.2, 6.6);
      const cg = ctx.createRadialGradient(-TL / 4 - 2, -2, 1, -TL / 4, 0, 7.6);
      cg.addColorStop(0, U.shade(t.trim, 0.25));
      cg.addColorStop(1, t.hullDark);
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(6,6,6,0.85)'; ctx.lineWidth = 1.1; ctx.stroke();
      // vision blocks
      ctx.fillStyle = 'rgba(20,24,28,0.9)';
      for (let i = 0; i < 5; i++) {
        const a = i * (U.TAU / 5) + 0.4;
        rr(ctx, -TL / 4 + Math.cos(a) * 5.4 - 1, Math.sin(a) * 5 - 0.8, 2, 1.6, 0.5);
        ctx.fill();
      }

      // turret-roof hatch and aerial
      ctx.strokeStyle = 'rgba(6,6,6,0.7)'; ctx.lineWidth = 1;
      ell(ctx, -TL / 4 + 1, TW / 2 - 6, 3.6, 3.2); ctx.stroke();
      ctx.strokeStyle = '#20221f'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-TL / 2 + 2, -TW / 2 + 3);
      ctx.quadraticCurveTo(-TL / 2 - 6, -TW / 2 - 6, -TL / 2 - 4, -TW / 2 - 16);
      ctx.stroke();

      // sheen
      ctx.fillStyle = 'rgba(255,255,240,0.06)';
      rr(ctx, -TL / 2 + 4, -TW / 2 + 2, TL - 8, 6, 3);
      ctx.fill();
    });
    c.pivotX = t.turretLen / 2 + 12;
    c.pivotY = H / 2;
    return c;
  }

  /* =====================================================================
     AIRCRAFT
     ===================================================================== */
  function bakeAircraft(id) {
    const a = TP.AIRCRAFT[id];
    const W = a.length + 40, H = a.wingspan + 30;
    return bake('a|' + id, W, H, (ctx) => {
      ctx.translate(W / 2, H / 2);
      const L = a.length, S = a.wingspan;

      const shade = (col) => {
        const g = ctx.createLinearGradient(0, -S / 2, 0, S / 2);
        g.addColorStop(0, U.shade(col, 0.3));
        g.addColorStop(0.45, col);
        g.addColorStop(1, U.shade(col, -0.32));
        return g;
      };

      // ---- wings -------------------------------------------------------
      ctx.beginPath();
      if (a.ellipticalWing) {
        ctx.ellipse(-L * 0.04, 0, L * 0.20, S / 2, 0, 0, U.TAU);
      } else if (a.gullWing) {
        ctx.moveTo(-L * 0.16, -S / 2);
        ctx.quadraticCurveTo(L * 0.10, -S * 0.36, L * 0.02, -S * 0.12);
        ctx.lineTo(L * 0.02, S * 0.12);
        ctx.quadraticCurveTo(L * 0.10, S * 0.36, -L * 0.16, S / 2);
        ctx.lineTo(-L * 0.24, S * 0.46);
        ctx.quadraticCurveTo(-L * 0.05, S * 0.30, -L * 0.10, 0);
        ctx.quadraticCurveTo(-L * 0.05, -S * 0.30, -L * 0.24, -S * 0.46);
        ctx.closePath();
      } else {
        ctx.moveTo(L * 0.10, -S / 2);
        ctx.lineTo(L * 0.20, -S * 0.30);
        ctx.lineTo(L * 0.20, S * 0.30);
        ctx.lineTo(L * 0.10, S / 2);
        ctx.lineTo(-L * 0.14, S * 0.46);
        ctx.lineTo(-L * 0.10, 0);
        ctx.lineTo(-L * 0.14, -S * 0.46);
        ctx.closePath();
      }
      ctx.fillStyle = shade(a.body);
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();

      // wing panel lines
      ctx.strokeStyle = U.rgba(a.bodyDark, 0.55);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-L * 0.06, -S * 0.45); ctx.lineTo(L * 0.10, -S * 0.45);
      ctx.moveTo(-L * 0.06, S * 0.45);  ctx.lineTo(L * 0.10, S * 0.45);
      ctx.stroke();

      // ---- engine nacelles (multi-engine bombers) ----------------------
      if (a.engines >= 4) {
        [-1, 1].forEach((s) => {
          [0.24, 0.40].forEach((f) => {
            const ny = s * S * f;
            rr(ctx, L * 0.02, ny - 5, L * 0.26, 10, 5);
            ctx.fillStyle = shade(a.bodyDark);
            ctx.fill();
            ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 1; ctx.stroke();
            // propeller disc
            ctx.fillStyle = 'rgba(190,195,200,0.16)';
            ell(ctx, L * 0.30, ny, 3, 14); ctx.fill();
            ctx.strokeStyle = 'rgba(220,225,230,0.30)'; ctx.lineWidth = 1;
            ell(ctx, L * 0.30, ny, 3, 14); ctx.stroke();
          });
        });
      }

      // ---- tailplane ---------------------------------------------------
      ctx.beginPath();
      ctx.moveTo(-L * 0.40, -S * 0.20);
      ctx.lineTo(-L * 0.30, -S * 0.10);
      ctx.lineTo(-L * 0.30, S * 0.10);
      ctx.lineTo(-L * 0.40, S * 0.20);
      ctx.lineTo(-L * 0.50, S * 0.17);
      ctx.lineTo(-L * 0.50, -S * 0.17);
      ctx.closePath();
      ctx.fillStyle = shade(a.body);
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 1.1; ctx.stroke();

      // ---- fuselage ----------------------------------------------------
      ctx.beginPath();
      ctx.moveTo(L * 0.50, 0);
      ctx.quadraticCurveTo(L * 0.42, -L * 0.075, L * 0.20, -L * 0.085);
      ctx.lineTo(-L * 0.34, -L * 0.045);
      ctx.quadraticCurveTo(-L * 0.50, -L * 0.03, -L * 0.50, 0);
      ctx.quadraticCurveTo(-L * 0.50, L * 0.03, -L * 0.34, L * 0.045);
      ctx.lineTo(L * 0.20, L * 0.085);
      ctx.quadraticCurveTo(L * 0.42, L * 0.075, L * 0.50, 0);
      ctx.closePath();
      const fg = ctx.createLinearGradient(0, -L * 0.09, 0, L * 0.09);
      fg.addColorStop(0, U.shade(a.body, 0.34));
      fg.addColorStop(0.42, a.body);
      fg.addColorStop(1, U.shade(a.bodyDark, -0.15));
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,8,10,0.78)'; ctx.lineWidth = 1.3; ctx.stroke();

      // spine stripe
      ctx.fillStyle = U.rgba(a.trim, 0.75);
      rr(ctx, -L * 0.30, -2, L * 0.30, 4, 2);
      ctx.fill();

      // canopy
      ctx.beginPath();
      ctx.ellipse(L * 0.08, 0, L * 0.13, L * 0.055, 0, 0, U.TAU);
      const cg = ctx.createLinearGradient(0, -L * 0.06, 0, L * 0.06);
      cg.addColorStop(0, U.shade(a.glass, 0.45));
      cg.addColorStop(0.5, a.glass);
      cg.addColorStop(1, U.shade(a.glass, -0.3));
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,10,12,0.8)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = 'rgba(220,235,255,0.25)'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(L * 0.00, -L * 0.03); ctx.lineTo(L * 0.16, -L * 0.02);
      ctx.stroke();

      // ---- nose / propeller -------------------------------------------
      if (!a.engines || a.engines < 4) {
        ctx.fillStyle = U.shade(a.trim, -0.1);
        ell(ctx, L * 0.47, 0, L * 0.05, L * 0.06);
        ctx.fill();
        ctx.fillStyle = 'rgba(200,205,210,0.18)';
        ell(ctx, L * 0.52, 0, 3.5, S * 0.21);
        ctx.fill();
        ctx.strokeStyle = 'rgba(225,230,238,0.34)'; ctx.lineWidth = 1.1;
        ell(ctx, L * 0.52, 0, 3.5, S * 0.21);
        ctx.stroke();
      }

      // fixed spatted undercarriage (Stuka)
      if (a.fixedGear) {
        [-1, 1].forEach((s) => {
          ctx.fillStyle = U.shade(a.bodyDark, -0.1);
          ctx.beginPath();
          ctx.ellipse(L * 0.06, s * S * 0.17, 8, 4.4, 0, 0, U.TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(8,8,10,0.7)'; ctx.lineWidth = 1; ctx.stroke();
        });
      }

      // ---- national marking (military insignia only) -------------------
      drawInsignia(ctx, a.country, -L * 0.10, S * 0.30, 7.5);
      drawInsignia(ctx, a.country, -L * 0.10, -S * 0.30, 7.5);
    });
  }

  /** Plain wartime national aircraft markings. No political symbols. */
  function drawInsignia(ctx, country, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    if (country === 'usa') {
      ctx.fillStyle = '#1e3a70'; ell(ctx, 0, 0, r, r); ctx.fill();
      ctx.fillStyle = '#f2f2ee';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = -Math.PI / 2 + i * (U.TAU / 5);
        const a2 = a1 + U.TAU / 10;
        ctx.lineTo(Math.cos(a1) * r * 0.78, Math.sin(a1) * r * 0.78);
        ctx.lineTo(Math.cos(a2) * r * 0.34, Math.sin(a2) * r * 0.34);
      }
      ctx.closePath(); ctx.fill();
    } else if (country === 'uk') {
      ctx.fillStyle = '#1e3a70'; ell(ctx, 0, 0, r, r); ctx.fill();
      ctx.fillStyle = '#f2f2ee'; ell(ctx, 0, 0, r * 0.66, r * 0.66); ctx.fill();
      ctx.fillStyle = '#a8322b'; ell(ctx, 0, 0, r * 0.33, r * 0.33); ctx.fill();
    } else if (country === 'ussr') {
      ctx.fillStyle = '#b02a22';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = -Math.PI / 2 + i * (U.TAU / 5);
        const a2 = a1 + U.TAU / 10;
        ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.lineTo(Math.cos(a2) * r * 0.42, Math.sin(a2) * r * 0.42);
      }
      ctx.closePath(); ctx.fill();
    } else if (country === 'ger') {
      // Balkenkreuz — the plain bar cross used as an aircraft marking
      ctx.fillStyle = '#f2f2ee';
      rr(ctx, -r, -r * 0.34, r * 2, r * 0.68, 0); ctx.fill();
      rr(ctx, -r * 0.34, -r, r * 0.68, r * 2, 0); ctx.fill();
      ctx.fillStyle = '#1c1c1c';
      rr(ctx, -r * 0.78, -r * 0.22, r * 1.56, r * 0.44, 0); ctx.fill();
      rr(ctx, -r * 0.22, -r * 0.78, r * 0.44, r * 1.56, 0); ctx.fill();
    } else if (country === 'jpn') {
      ctx.fillStyle = '#f2f2ee'; ell(ctx, 0, 0, r, r); ctx.fill();
      ctx.fillStyle = '#bc2b26'; ell(ctx, 0, 0, r * 0.76, r * 0.76); ctx.fill();
    }
    ctx.restore();
  }

  /* =====================================================================
     PUBLIC API
     ===================================================================== */
  TP.sprites = {
    CELL: CELL,

    /** Headless body sprite for a pose frame. Use drawSoldierFull to render
     *  a complete soldier with arms, weapon and head correctly layered. */
    soldier(faction, variant, pose, frame) {
      const max = POSE_FRAMES[pose] || 1;
      frame = ((frame | 0) % max + max) % max;
      const key = 's|' + faction + '|' + variant + '|' + pose + '|' + frame;
      return cache.get(key) || bakeSoldierBody(faction, variant, pose, frame);
    },

    soldierHead(faction, variant) {
      return cache.get('sh|' + faction + '|' + variant) || bakeSoldierHead(faction, variant);
    },

    weapon(id) { return cache.get('w|' + id) || bakeWeapon(id); },
    tankHull(id) { return cache.get('th|' + id) || bakeTankHull(id); },
    tankTurret(id) { return cache.get('tt|' + id) || bakeTankTurret(id); },
    aircraft(id) { return cache.get('a|' + id) || bakeAircraft(id); },

    drawArms: drawArms,
    drawThrowArm: drawThrowArm,
    drawSoldierFull: drawSoldierFull,
    muzzleOffset: muzzleOffset,
    insignia: drawInsignia,
    roundRect: rr,
    ellipse: ell,

    /** Pre-bake everything a mission needs so there is no first-shot hitch. */
    prewarm(factions, weaponIds, tankIds, aircraftIds) {
      factions.forEach((f) => {
        ['soldier', 'officer'].forEach((v) => {
          bakeSoldierHead(f, v);
          Object.keys(POSE_FRAMES).forEach((pose) => {
            for (let i = 0; i < POSE_FRAMES[pose]; i++) bakeSoldierBody(f, v, pose, i);
          });
        });
      });
      (weaponIds || []).forEach((w) => { if (TP.WEAPONS[w]) bakeWeapon(w); });
      (tankIds || []).forEach((t) => { if (TP.TANKS[t]) { bakeTankHull(t); bakeTankTurret(t); } });
      (aircraftIds || []).forEach((a) => { if (TP.AIRCRAFT[a]) bakeAircraft(a); });
    },

    stats() { return { cached: cache.size }; },
    clear() { cache.clear(); }
  };

})(window);
