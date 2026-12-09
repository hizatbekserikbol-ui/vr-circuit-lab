import * as THREE from 'three';

function createBox(parent, width, height, depth, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function createWire(parent, points, color = 0x00c853) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.015, 8, false),
    new THREE.MeshStandardMaterial({ color })
  );
  parent.add(wire);
  return wire;
}

function createAnalogMeter(parent, label, unit, maxVal, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.45, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  group.add(housing);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 244);

  ctx.beginPath();
  ctx.arc(128, 190, 110, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 128, 145);
  ctx.font = '18px monospace';
  ctx.fillText(`0 - ${maxVal} ${unit}`, 128, 225);

  const dialTexture = new THREE.CanvasTexture(canvas);
  const dial = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.36),
    new THREE.MeshBasicMaterial({ map: dialTexture })
  );
  dial.position.z = 0.062;
  group.add(dial);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, -0.09, 0.068);
  group.add(needlePivot);

  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.22, 0.008),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  needle.position.y = 0.1;
  needlePivot.add(needle);

  needlePivot.rotation.z = 0.95;

  return {
    setValue(val) {
      const ratio = Math.max(0, Math.min(val / maxVal, 1));
      needlePivot.rotation.z = 0.95 - ratio * 1.9;
    },
  };
}

function createScreenDisplay(parent, x, y, z) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.82, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  board.position.set(x, y, z);
  parent.add(board);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.72),
    new THREE.MeshBasicMaterial({ map: texture })
  );
  screen.position.set(0, 0, 0.042);
  board.add(screen);

  return {
    update({ voltage, current, power, switchOn, warning }) {
      ctx.fillStyle = warning ? '#450a0a' : '#020617';
      ctx.fillRect(0, 0, 512, 320);

      ctx.strokeStyle = warning ? '#ef4444' : '#38bdf8';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 496, 304);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 30px monospace';
      ctx.fillText(`VOLTAGE : ${voltage.toFixed(1)} V`, 32, 65);
      ctx.fillText(`CURRENT : ${current.toFixed(2)} A`, 32, 115);
      ctx.fillText(`POWER   : ${power.toFixed(2)} W`, 32, 165);

      ctx.fillStyle = switchOn ? '#4ade80' : '#f87171';
      ctx.fillText(`SWITCH  : ${switchOn ? 'ON' : 'OFF'}`, 32, 215);

      if (warning) {
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(warning, 32, 275);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '20px monospace';
        ctx.fillText('R_total = 30 Ohm (10 + 20)', 32, 275);
      }

      texture.needsUpdate = true;
    },
  };
}

export function createCircuitScene(scene) {
  const table = createBox(scene, 4, 0.2, 2, 0x8b5a2b, 0, 0.8, -1);
  const battery = createBox(scene, 0.7, 0.5, 0.5, 0x333333, -1.4, 1.15, -1);

  createBox(scene, 0.45, 0.08, 0.35, 0x455a64, -0.5, 0.94, -1);

  const switchPivot = new THREE.Group();
  switchPivot.position.set(-0.5, 0.98, -1);
  scene.add(switchPivot);

  const switchLever = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.05, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xe53935 })
  );
  switchLever.position.set(0.11, 0.03, 0);
  switchPivot.add(switchLever);

  const resistor = createBox(scene, 0.7, 0.2, 0.2, 0xd2a04a, 0.4, 1.0, -1);

  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 32), lampMaterial);
  lamp.position.set(1.4, 1.12, -1);
  scene.add(lamp);

  const lampLight = new THREE.PointLight(0xffdd55, 0, 4);
  lampLight.position.set(1.4, 1.45, -1);
  scene.add(lampLight);

  const voltageKnob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.12, 32),
    new THREE.MeshStandardMaterial({ color: 0x2255aa })
  );
  voltageKnob.position.set(0, 0.96, -1.75);
  scene.add(voltageKnob);

  createWire(scene, [
    [-1.4, 1.4, -1],
    [-0.95, 0.92, -0.95],
    [-0.7, 0.94, -1],
  ]);
  createWire(scene, [
    [-0.3, 0.94, -1],
    [0.05, 0.92, -1],
  ]);
  createWire(scene, [
    [0.75, 1.0, -1],
    [1.05, 0.92, -1],
    [1.22, 1.0, -1],
  ]);
  createWire(scene, [
    [1.58, 1.0, -1],
    [1.55, 0.92, -1.75],
    [0.25, 0.96, -1.75],
  ]);
  createWire(scene, [
    [-0.25, 0.96, -1.75],
    [-1.75, 0.92, -1.75],
    [-1.75, 1.15, -1],
    [-1.4, 1.15, -1],
  ]);

  const display3D = createScreenDisplay(scene, 0, 1.85, -1.9);
  const voltmeter = createAnalogMeter(scene, 'V', 'V', 12, -1.1, 1.85, -1.9);
  const ammeter = createAnalogMeter(scene, 'A', 'A', 0.5, 1.1, 1.85, -1.9);

  return {
    table,
    battery,
    switchPivot,
    switchLever,
    resistor,
    lamp,
    lampLight,
    voltageKnob,
    display3D,
    voltmeter,
    ammeter,
    interactiveObjects: [switchLever, voltageKnob],
  };
}