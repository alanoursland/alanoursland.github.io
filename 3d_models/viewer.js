(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const stage = $("stage"), canvas = $("canvas"), notice = $("notice");
  const samples = {"relief-1": "Relief I", "relief-2": "Relief II"};
  const hosted = location.protocol === "https:" || location.protocol === "http:";
  $("server").hidden = !hosted;
  $("offline").hidden = hosted;
  const cached = new Map();
  const buttons = key => [...document.querySelectorAll("[data-" + key + "]")];
  const active = (key, value) => buttons(key).forEach(el =>
    el.setAttribute("aria-pressed", String(el.dataset[key] === value)));
  const status = msg => { notice.textContent = msg; notice.hidden = !msg; };
  $("about").onclick = () => $("help").showModal();
  const E = window.Engine;
  let renderer;
  try {
    renderer = new E.WebGLRenderer({canvas, antialias: true, alpha: true});
  } catch {
    status("This browser could not display the model. Try another browser.");
    return;
  }
  const scene = new E.Scene(), camera = new E.PerspectiveCamera(32, 1, .001, 100);
  const controls = new E.OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.zoomSpeed = 1.15;
  controls.screenSpacePanning = true;
  const top = new E.DirectionalLight(0xffedd9, 2.8);
  top.position.set(-1.7, 1.3, 1.15);
  const rim = new E.DirectionalLight(0xc0dbff, 1.3);
  rim.position.set(1, -.35, .1);
  scene.add(new E.HemisphereLight(0xe5f2ff, 0x9ca1a5, 1.25), top, rim);
  let current = null, spin = false, start = 0, azimuth = 0;
  let generation = 0, objectUrl, frame = 0, request;

  function redraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (spin && current) {
      const angle = azimuth + .55 * Math.sin((now - start) * .00075);
      const p = camera.position.clone().sub(controls.target);
      const radius = Math.hypot(p.x, p.z);
      p.set(radius * Math.sin(angle), p.y, radius * Math.cos(angle));
      camera.position.copy(p.add(controls.target));
      controls.update();
      redraw();
    }
    renderer.render(scene, camera);
  }
  function rocking(value) {
    spin = Boolean(value && current);
    start = performance.now();
    azimuth = controls.getAzimuthalAngle();
    $("orbit").setAttribute("aria-pressed", String(spin));
    redraw();
  }
  function fit() {
    if (!current) return;
    rocking(false);
    const {center, size, sample} = current;
    controls.minAzimuthAngle = sample ? -1.41 : -Infinity;
    controls.maxAzimuthAngle = sample ? 1.41 : Infinity;
    controls.minPolarAngle = sample ? .16 : 0;
    controls.maxPolarAngle = Math.PI - controls.minPolarAngle;
    const half = Math.max(size.y, size.x / camera.aspect) * .5;
    const dist = half / Math.tan(camera.fov * Math.PI / 360) * 1.10 + size.z * .5;
    const radius = size.length();
    controls.minDistance = .025 * radius;
    controls.maxDistance = 15 * radius;
    controls.target.copy(center);
    camera.near = radius * .001;
    camera.far = radius * 40;
    camera.position.copy(center).add(new E.Vector3(sample ? -.14 : 0, sample ? .035 : 0, 1)
      .normalize().multiplyScalar(dist));
    camera.updateProjectionMatrix();
    controls.update();
    redraw();
  }
  function resize() {
    const {clientWidth:w, clientHeight:h} = stage;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    const oldAspect = camera.aspect;
    camera.aspect = w / h;
    if (current && oldAspect !== camera.aspect) {
      const {size} = current;
      const span = aspect => Math.max(size.y, size.x / aspect);
      const offset = camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).addScaledVector(offset, span(camera.aspect) / span(oldAspect));
      controls.update();
    }
    camera.updateProjectionMatrix();
    redraw();
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  controls.addEventListener("change", redraw);
  controls.addEventListener("start", () => rocking(false));

  function release(asset) {
    if (!asset) return;
    scene.remove(asset.root);
    const disposed = new Set();
    for (const mesh of asset.parts) {
      mesh.geometry.dispose();
      for (const material of [].concat(mesh.material)) {
        for (const tex of Object.values(material)) {
          if (tex?.isTexture && !disposed.has(tex)) {
            disposed.add(tex);
            tex.dispose();
            tex.image?.close?.();
          }
        }
        material.dispose();
      }
    }
  }
  async function parse(data) {
    const bytes = new DataView(data);
    if (data.byteLength < 20 || bytes.getUint32(0, true) !== 0x46546c67 || bytes.getUint32(4, true) !== 2)
      throw new Error("Choose a model saved as a .glb file.");
    const manager = new E.LoadingManager();
    manager.setURLModifier(url => {
      if (/^(data:|blob:)/.test(url)) return url;
      throw new Error("Choose a model that includes all its images.");
    });
    const {scene:root} = await new E.GLTFLoader(manager).parseAsync(data, "");
    const box = new E.Box3().setFromObject(root);
    const center = box.getCenter(new E.Vector3()), size = box.getSize(new E.Vector3());
    const parts = [];
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const geo = mesh.geometry;
      if (!geo.attributes.normal) geo.computeVertexNormals();
      parts.push(mesh);
    });
    if (!parts.length || !Number.isFinite(size.length()) || size.length() <= 0)
      throw new Error("There is nothing to display in this model.");
    return {root, center, size, parts};
  }
  async function load({file, path, sample, share = false}) {
    const token = ++generation;
    request?.abort();
    request = new AbortController();
    status("Opening model…");
    try {
      let url;
      if (!file) {
        if (!hosted) {
          status("Visit the website to see the collection, or choose Load model to open a file from your device.");
          return;
        }
        url = new URL(path, location.href);
        if (!/^(http:|https:)$/.test(url.protocol) || url.origin !== location.origin)
          throw new Error("Use a model on this website or open a local file.");
      }
      const filename = file?.name || decodeURIComponent(url.pathname.split("/").pop());
      let asset = cached.get(sample);
      if (!asset) {
        const response = file || await fetch(url, {signal:request.signal, mode:"same-origin"});
        if (!file && !response.ok) throw new Error("Model unavailable.");
        const data = await response.arrayBuffer();
        if (token !== generation) return;
        asset = await parse(data);
        if (token !== generation) { release(asset); return; }
        if (sample) cached.set(sample, asset);
      }
      const keepPose = Boolean(current?.sample && sample);
      if (current?.sample) scene.remove(current.root);
      else release(current);
      if (!sample) {
        cached.forEach(release);
        cached.clear();
      }
      current = {...asset, sample};
      scene.add(current.root);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = file ? URL.createObjectURL(file) : null;
      $("download").href = objectUrl || url.href;
      $("download").download = filename;
      $("download").hidden = false;
      if (share) {
        const link = new URL(location.href);
        if (sample === "relief-1") link.searchParams.delete("model");
        else link.searchParams.set("model", path);
        history.replaceState(null, "", link);
      }
      $("name").textContent = sample ? samples[sample] : filename;
      active("sample", sample);
      redraw();
      if (!keepPose) fit();
      status("");
    } catch {
      if (token !== generation) return;
      status(file ? "Choose a valid .glb model with all images included." :
        "Could not open this model. Check the address or choose another model.");
      if (current) setTimeout(() => { if (generation === token) status(""); }, 5000);
    }
  }
  function openPath(path, share = false) {
    const sample = Object.keys(samples).find(key => path === key + ".glb");
    load({sample, path, share});
  }
  buttons("sample").forEach(b => b.onclick = () => openPath(b.dataset.sample + ".glb", true));
  $("reset").onclick = fit;
  $("orbit").onclick = () => rocking(!spin);
  $("expand").hidden = !document.fullscreenEnabled;
  $("expand").onclick = () => document.fullscreenElement ?
    document.exitFullscreen() : document.documentElement.requestFullscreen();
  $("load").onclick = () => {
    $("model-path").value = new URLSearchParams(location.search).get("model") || "relief-1.glb";
    $("source").showModal();
    if (hosted) $("model-path").select();
  };
  $("server").onsubmit = e => {
    e.preventDefault();
    const path = $("model-path").value.trim();
    if (!path) return;
    $("source").close();
    openPath(path, true);
  };
  $("local-file").onclick = () => {
    $("source").close();
    $("file").click();
  };
  $("file").onchange = e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) load({file});
  };
  document.addEventListener("keydown", e => {
    if ($("help").open || $("source").open || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
    if (e.code === "Space" && e.target.tagName !== "BUTTON") { e.preventDefault(); rocking(!spin); }
    if (e.key.toLowerCase() === "r") fit();
    if (e.key === "1" || e.key === "2") openPath("relief-" + e.key + ".glb", true);
    if (e.key.toLowerCase() === "f" && document.fullscreenEnabled) $("expand").click();
  });
  window.addEventListener("dragover", e => { e.preventDefault(); document.body.classList.add("drag"); });
  window.addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("drag"); });
  window.addEventListener("drop", e => {
    e.preventDefault();
    document.body.classList.remove("drag");
    const file = e.dataTransfer.files[0];
    if (file) load({file});
  });
  openPath(new URLSearchParams(location.search).get("model") || "relief-1.glb");
})();
