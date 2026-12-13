import {
  Timer,
  DoubleSide,
  IcosahedronGeometry,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';

export function createFluidScene(canvas) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'default',
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
  camera.position.z = 4.8;

  const uniforms = {
    uTime: { value: 0 },
    uPointer: { value: new Vector2(0.5, 0.5) },
  };
  const geometry = new IcosahedronGeometry(1.35, 6);
  const material = new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    uniforms,
    vertexShader: `
      uniform float uTime;
      uniform vec2 uPointer;
      varying vec3 vN;
      varying vec3 vP;
      float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) {
        vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        vec3 p = position;
        float n = noise(normal * 2.3 + uTime * .22) + .5 * noise(normal * 5. - uTime * .16);
        p += normal * (n - .6) * .62;
        p.x += (uPointer.x - .5) * .28;
        p.y += (uPointer.y - .5) * .2;
        vN = normalMatrix * normal;
        vP = p;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 vN;
      varying vec3 vP;
      uniform float uTime;
      void main() {
        float fres = pow(1. - abs(dot(normalize(vN), vec3(0.,0.,1.))), 2.2);
        float bands = .5 + .5 * sin(vP.y * 7. + vP.x * 3. + uTime);
        vec3 acid = vec3(.68,1.,0.);
        vec3 hot = vec3(1.,.08,.01);
        vec3 col = mix(acid, hot, bands * .48);
        gl_FragColor = vec4(col, .05 + fres * .53);
      }
    `,
  });
  const blob = new Mesh(geometry, material);
  blob.position.set(1.55, -0.35, 0);
  scene.add(blob);

  const pointer = { x: 0.5, y: 0.5 };
  const timer = new Timer();
  let frameId = null;

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    blob.scale.setScalar(innerWidth < 760 ? 0.82 : 1);
  };
  const updatePointer = (event) => {
    pointer.x = event.clientX / innerWidth;
    pointer.y = 1 - event.clientY / innerHeight;
  };
  const render = () => {
    timer.update();
    const delta = Math.min(timer.getDelta(), 0.05);
    uniforms.uTime.value += delta;
    const smoothing = 1 - Math.exp(-1.5 * delta);
    uniforms.uPointer.value.x += (pointer.x - uniforms.uPointer.value.x) * smoothing;
    uniforms.uPointer.value.y += (pointer.y - uniforms.uPointer.value.y) * smoothing;
    blob.rotation.x += 0.09 * delta;
    blob.rotation.y += 0.15 * delta;
    renderer.render(scene, camera);
    frameId = requestAnimationFrame(render);
  };

  // Only the translucent sections expose the canvas.
  const visible = new Set();
  const updateRendering = () => {
    const covered = document.body.matches('.menu-open, .dialog-open');
    if (document.hidden || covered || !visible.size) {
      cancelAnimationFrame(frameId);
      frameId = null;
    } else if (frameId === null) {
      timer.reset();
      frameId = requestAnimationFrame(render);
    }
  };
  const sections = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    updateRendering();
  });
  document.querySelectorAll('.manifesto, .services').forEach(section => sections.observe(section));
  const overlays = new MutationObserver(updateRendering);
  overlays.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', updateRendering);
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', updatePointer);
  resize();

  return {
    blob,
    destroy() {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', updatePointer);
      sections.disconnect();
      overlays.disconnect();
      document.removeEventListener('visibilitychange', updateRendering);
      timer.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
