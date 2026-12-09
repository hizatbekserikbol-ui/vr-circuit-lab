import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';

export function setupInteraction({
  scene,
  camera,
  renderer,
  interactiveObjects,
  onToggleSwitch,
  onChangeVoltage,
}) {
  const raycaster = new THREE.Raycaster();
  const tempMatrix = new THREE.Matrix4();
  const pointer = new THREE.Vector2();
  const controllerModelFactory = new XRControllerModelFactory();
  const cleanupListeners = [];

  function getSelectedObjectFromController(hand) {
    tempMatrix.identity().extractRotation(hand.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(hand.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

    const hits = raycaster.intersectObjects(interactiveObjects, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  function handleSelectedTarget(target, isRightClick = false) {
    if (!target) return;

    if (target.name === 'switchLever') {
      onToggleSwitch();
    } else if (target.name === 'voltageKnob') {
      onChangeVoltage(isRightClick ? -1 : 1);
    }
  }

  for (let i = 0; i < 2; i++) {
    const controller = renderer.xr.getController(i);
    scene.add(controller);

    const lineGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -5),
    ]);
    const rayLine = new THREE.Line(
      lineGeometry,
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
    controller.add(rayLine);

    const controllerGrip = renderer.xr.getControllerGrip(i);
    controllerGrip.add(controllerModelFactory.createControllerModel(controllerGrip));
    scene.add(controllerGrip);

    const onSelectStart = () => {
      const selected = getSelectedObjectFromController(controller);
      handleSelectedTarget(selected, false);
    };

    const onSqueezeStart = () => {
      const selected = getSelectedObjectFromController(controller);
      if (selected && selected.name === 'voltageKnob') {
        onChangeVoltage(-1);
      }
    };

    controller.addEventListener('selectstart', onSelectStart);
    controller.addEventListener('squeezestart', onSqueezeStart);

    cleanupListeners.push(() => {
      controller.removeEventListener('selectstart', onSelectStart);
      controller.removeEventListener('squeezestart', onSqueezeStart);
    });
  }

  function onPointerClick(event) {
    if (event.target.closest('#controls') || event.target.closest('#logPanel')) {
      return;
    }

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveObjects, false);

    if (hits.length > 0) {
      handleSelectedTarget(hits[0].object, event.button === 2);
    }
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('pointerdown', onPointerClick);
  window.addEventListener('contextmenu', onContextMenu);

  return () => {
    cleanupListeners.forEach((fn) => fn());
    window.removeEventListener('pointerdown', onPointerClick);
    window.removeEventListener('contextmenu', onContextMenu);
  };
}