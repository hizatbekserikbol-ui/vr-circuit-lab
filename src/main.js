import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { createCircuitScene } from './circuit.js';
import { calculateCircuit, MAX_LAMP_POWER } from './simulation.js';
import { setupInteraction } from './interaction.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202b3c);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 2.2, 4.2);
camera.lookAt(0, 1.15, -1.2);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 2);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
dirLight.position.set(3, 6, 4);
scene.add(dirLight);

const circuit = createCircuitScene(scene);
circuit.switchLever.name = 'switchLever';
circuit.voltageKnob.name = 'voltageKnob';

let voltage = 6;
const minVoltage = 0;
const maxVoltage = 12;
const voltageStep = 1;
let switchOn = false;
let current = 0;
let lampPower = 0;
const experimentLogs = [];

function createHud() {
  const panel = document.createElement('div');
  panel.id = 'controls';
  panel.style.cssText = `
    position: fixed;
    top: 16px;
    left: 16px;
    background: rgba(15, 23, 42, 0.9);
    color: #f8fafc;
    padding: 14px 16px;
    border-radius: 10px;
    font-family: monospace;
    font-size: 14px;
    line-height: 1.6;
    z-index: 100;
    border: 1px solid rgba(255,255,255,0.18);
  `;

  panel.innerHTML = `
    <div id="readout"></div>
    <div id="warningBox" style="color: #fca5a5; font-weight: bold; margin-top: 4px;"></div>
    <div style="margin-top: 10px; display: flex; gap: 8px;">
      <button id="switchBtn">ON / OFF</button>
      <button id="increaseBtn">Voltage +</button>
      <button id="decreaseBtn">Voltage -</button>
    </div>
  `;
  document.body.appendChild(panel);

  const logPanel = document.createElement('div');
  logPanel.id = 'logPanel';
  logPanel.style.cssText = `
    position: fixed;
    top: 16px;
    right: 16px;
    max-height: 260px;
    overflow-y: auto;
    background: rgba(15, 23, 42, 0.9);
    color: #f8fafc;
    padding: 12px 14px;
    border-radius: 10px;
    font-family: monospace;
    font-size: 12px;
    z-index: 100;
    border: 1px solid rgba(255,255,255,0.18);
  `;

  logPanel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:6px;">
      <strong>ТУРШИЛТЫН БҮРТГЭЛ</strong>
      <button id="clearLogBtn" style="padding:2px 6px; font-size:11px;">Цэвэрлэх</button>
    </div>
    <table style="border-collapse: collapse; width: 100%; text-align: center;">
      <thead>
        <tr style="border-bottom: 1px solid #475569;">
          <th style="padding:3px 6px;">#</th>
          <th style="padding:3px 6px;">Switch</th>
          <th style="padding:3px 6px;">U(V)</th>
          <th style="padding:3px 6px;">I(A)</th>
          <th style="padding:3px 6px;">P(W)</th>
        </tr>
      </thead>
      <tbody id="logBody"></tbody>
    </table>
  `;
  document.body.appendChild(logPanel);

  return {
    readoutEl: panel.querySelector('#readout'),
    warningEl: panel.querySelector('#warningBox'),
    switchBtn: panel.querySelector('#switchBtn'),
    increaseBtn: panel.querySelector('#increaseBtn'),
    decreaseBtn: panel.querySelector('#decreaseBtn'),
    logBody: logPanel.querySelector('#logBody'),
    clearLogBtn: logPanel.querySelector('#clearLogBtn'),
  };
}

const hud = createHud();

function recordExperimentRow() {
  const last = experimentLogs[experimentLogs.length - 1];
  if (last && last.switchOn === switchOn && last.voltage === voltage) return;

  experimentLogs.push({
    switchOn,
    voltage,
    current,
    power: lampPower,
  });

  hud.logBody.innerHTML = experimentLogs
    .map(
      (row, idx) => `
      <tr style="border-bottom: 1px solid rgba(255,255,255,0.08);">
        <td style="padding:3px 6px;">${idx + 1}</td>
        <td style="padding:3px 6px; color:${row.switchOn ? '#4ade80' : '#f87171'};">${row.switchOn ? 'ON' : 'OFF'}</td>
        <td style="padding:3px 6px;">${row.voltage.toFixed(1)}</td>
        <td style="padding:3px 6px;">${row.current.toFixed(2)}</td>
        <td style="padding:3px 6px;">${row.power.toFixed(2)}</td>
      </tr>
    `
    )
    .join('');
}

function updateLamp(power) {
  const brightness = Math.min(power / MAX_LAMP_POWER, 1);
  const lampColor = new THREE.Color().setHSL(0.08 + brightness * 0.08, 1.0, 0.5);
  circuit.lamp.material.emissive.copy(lampColor);
  circuit.lamp.material.emissiveIntensity = brightness * 2.4;
  circuit.lampLight.color.copy(lampColor);
  circuit.lampLight.intensity = brightness * 3;
}

function updateSimulation() {
  const result = calculateCircuit(voltage, switchOn);
  current = result.current;
  lampPower = result.power;

  circuit.switchLever.rotation.z = switchOn ? -0.5 : 0.5;
  circuit.switchLever.material.color.setHex(switchOn ? 0x22c55e : 0xe53935);

  updateLamp(lampPower);
  circuit.voltmeter.setValue(voltage);
  circuit.ammeter.setValue(current);
  circuit.display3D.update({
    voltage,
    current,
    power: lampPower,
    switchOn,
    warning: result.warning,
  });

  hud.readoutEl.innerHTML = `
    <div>VOLTAGE: ${voltage.toFixed(1)} V</div>
    <div>CURRENT: ${current.toFixed(2)} A</div>
    <div>POWER  : ${lampPower.toFixed(2)} W</div>
    <div>SWITCH : ${switchOn ? 'ON' : 'OFF'}</div>
  `;
  hud.warningEl.textContent = result.warning;

  recordExperimentRow();
}

function toggleSwitch() {
  switchOn = !switchOn;
  updateSimulation();
}

function changeVoltage(direction) {
  voltage += direction * voltageStep;
  voltage = Math.max(minVoltage, Math.min(maxVoltage, voltage));
  circuit.voltageKnob.rotation.y += direction * 0.25;
  updateSimulation();
}

hud.switchBtn.addEventListener('click', toggleSwitch);
hud.increaseBtn.addEventListener('click', () => changeVoltage(1));
hud.decreaseBtn.addEventListener('click', () => changeVoltage(-1));
hud.clearLogBtn.addEventListener('click', () => {
  experimentLogs.length = 0;
  hud.logBody.innerHTML = '';
});

setupInteraction({
  scene,
  camera,
  renderer,
  interactiveObjects: circuit.interactiveObjects,
  onToggleSwitch: toggleSwitch,
  onChangeVoltage: changeVoltage,
});

updateSimulation();

renderer.setAnimationLoop(() => {
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});