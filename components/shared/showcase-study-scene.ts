import {
  AmbientLight,
  DirectionalLight,
  Mesh,
  MeshPhongMaterial,
  OrthographicCamera,
  Scene,
  TorusKnotGeometry,
  WebGLRenderer,
} from "three";

export function mountCopperStudy(
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  onContextLost: () => void
) {
  const renderer = new WebGLRenderer({ canvas, context });
  const scene = new Scene();
  const camera = new OrthographicCamera();
  camera.position.z = 5;

  const geometry = new TorusKnotGeometry(0.91, 0.205, 96, 14);
  const material = new MeshPhongMaterial({
    color: 0xc47748,
    specular: 0xffd2a0,
    shininess: 45,
  });
  const mesh = new Mesh(geometry, material);
  mesh.rotation.set(0.2, -0.22, -0.35);
  const key = new DirectionalLight(0xffdab9, 2);
  key.position.set(-3, 4, 5);
  const rim = new DirectionalLight(0xff976c, 1.1);
  rim.position.set(4, 0, -2);
  scene.add(mesh, key, rim, new AmbientLight(0xffd8ae, 0.65));

  function draw() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || context.isContextLost()) return;
    const extent = Math.max(1.67, (1.67 * height) / width);
    const aspect = width / height;
    camera.left = -extent * aspect;
    camera.right = extent * aspect;
    camera.top = extent;
    camera.bottom = -extent;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  const resize = new ResizeObserver(draw);
  function lost(event: Event) {
    event.preventDefault();
    onContextLost();
  }

  canvas.className = "block size-full";
  host.append(canvas);
  canvas.addEventListener("webglcontextlost", lost, { once: true });

  function dispose() {
    resize.disconnect();
    canvas.removeEventListener("webglcontextlost", lost);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
    canvas.remove();
  }

  try {
    draw();
    resize.observe(host);
  } catch (error) {
    dispose();
    throw error;
  }

  return {
    rotate() {
      mesh.rotation.y += Math.PI / 5;
      draw();
    },
    dispose,
  };
}
