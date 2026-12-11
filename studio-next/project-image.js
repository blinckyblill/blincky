import * as T from "three";

/** Capture the live scene, using a separate project camera and restoring renderer state. */
export function projectImage({
  renderer,
  scene,
  models,
  room,
  wallMeshes,
  outline,
  reticle,
}) {
  if (
    !renderer?.isWebGLRenderer ||
    renderer.xr.isPresenting ||
    !renderer.domElement.width
  )
    return null;
  const oldSize = renderer.getSize(new T.Vector2()),
    oldRatio = renderer.getPixelRatio();
  const vis = [...wallMeshes.values(), outline, reticle]
    .filter(Boolean)
    .map((o) => [o, o.visible]);
  const sheetCamera = new T.PerspectiveCamera(39, 1.58, 0.05, 110);
  const target = new T.Vector3(),
    span = new T.Vector3();
  scene.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(models);
  if (!box.isEmpty()) {
    box.getCenter(target);
    box.getSize(span);
  } else {
    span.set(room.w, 1, room.d);
    target.set(0, 0.35, 0);
  }
  const direction = new T.Vector3(-target.x, 0, -target.z);
  if (direction.length() < 0.1) direction.set(1, 0, 1);
  direction.normalize();
  if (Math.abs(direction.x) < 0.22)
    direction.x = 0.24 * (target.x < 0 ? 1 : -1);
  if (Math.abs(direction.z) < 0.22)
    direction.z = 0.24 * (target.z < 0 ? 1 : -1);
  direction.y = 0.58;
  direction.normalize();
  const radius = Math.max(1.2, span.length() / 2);
  const distance =
    (radius / Math.sin((sheetCamera.fov * Math.PI) / 360)) * 1.02;
  sheetCamera.position.copy(target).addScaledVector(direction, distance);
  sheetCamera.lookAt(target);
  const { x, z } = sheetCamera.position;
  try {
    wallMeshes.get("left").visible = x >= -0.01;
    wallMeshes.get("right").visible = x < -0.01;
    wallMeshes.get("back").visible = z >= -0.01;
    wallMeshes.get("front").visible = z < -0.01;
    if (outline) outline.visible = false;
    if (reticle) reticle.visible = false;
    renderer.setPixelRatio(1);
    renderer.setSize(1264, 800, false);
    renderer.render(scene, sheetCamera);
    const src = renderer.domElement.toDataURL("image/jpeg", 0.88);
    return src.startsWith("data:image/jpeg;base64,") ? src : null;
  } finally {
    renderer.setPixelRatio(oldRatio);
    renderer.setSize(oldSize.x, oldSize.y, false);
    for (const [object, visible] of vis) object.visible = visible;
  }
}
