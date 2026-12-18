(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const stage = $("stage"), canvas = $("canvas"), notice = $("notice");
  const samples = {parallax: "Parallax depth", stereo: "Direct stereo"};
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
    status("This viewer needs WebGL 2. Try a browser with hardware acceleration enabled.");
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
  const clay = new E.MeshStandardMaterial({color: 0xdbd5c6, roughness: 1, side: E.DoubleSide});
  const wire = new E.MeshBasicMaterial({color: 0x98cec6, wireframe: true, side: E.DoubleSide});
  let current = null, mode = "texture", spin = false, start = 0, azimuth = 0;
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

  function appearance(value) {
    mode = value;
    if (current) current.parts.forEach(({mesh, original}) => {
      mesh.material = mode === "clay" ? clay : mode === "wire" ? wire : original;
    });
    active("mode", mode);
    redraw();
  }
  function release(asset) {
    if (!asset) return;
    scene.remove(asset.root);
    const disposed = new Set();
    for (const {mesh, original} of asset.parts) {
      mesh.geometry.dispose();
      for (const material of [].concat(original)) {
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
      throw new Error("Choose a glTF 2.0 binary (.glb).");
    const manager = new E.LoadingManager();
    manager.setURLModifier(url => {
      if (/^(data:|blob:)/.test(url)) return url;
      throw new Error("Use a self-contained GLB with all resources embedded.");
    });
    const {scene:root} = await new E.GLTFLoader(manager).parseAsync(data, "");
    const box = new E.Box3().setFromObject(root);
    const center = box.getCenter(new E.Vector3()), size = box.getSize(new E.Vector3());
    const parts = [];
    let triangles = 0;
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const geo = mesh.geometry;
      if (!geo.attributes.normal) geo.computeVertexNormals();
      triangles += (geo.index || geo.attributes.position).count / 3;
      parts.push({mesh, original:mesh.material});
    });
    if (!parts.length || !Number.isFinite(size.length()) || size.length() <= 0)
      throw new Error("No visible triangle surface was found.");
    return {root, center, size, parts, triangles, bytes:data.byteLength};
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
          status("This page was opened from disk.\nRun View Mesh Web.cmd or serve this folder over HTTP to load " + path + " automatically.");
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
        if (!file && !response.ok) throw new Error("Could not load " + url.pathname + " (HTTP " + response.status + ").");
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
        if (sample === "parallax") link.searchParams.delete("model");
        else link.searchParams.set("model", path);
        history.replaceState(null, "", link);
      }
      $("name").textContent = sample ? samples[sample] : filename;
      $("type").textContent = sample ? "ETH3D · Open front surface" : file ? "Local GLB" : "GLB";
      $("stats").textContent = asset.triangles.toLocaleString("en-US") + " triangles  ·  " +
        (asset.bytes / 1048576).toFixed(1) + " MiB";
      active("sample", sample);
      appearance(mode);
      if (!keepPose) fit();
      status("");
    } catch (e) {
      if (token !== generation) return;
      status(e.message + "\nSelect Load model to try another GLB.");
      if (current) setTimeout(() => { if (generation === token) status(""); }, 5000);
    }
  }
  function openPath(path, share = false) {
    const sample = Object.keys(samples).find(key => path === key + ".glb");
    load({sample, path, share});
  }
  buttons("sample").forEach(b => b.onclick = () => openPath(b.dataset.sample + ".glb", true));
  buttons("mode").forEach(b => b.onclick = () => appearance(b.dataset.mode));
  $("reset").onclick = fit;
  $("orbit").onclick = () => rocking(!spin);
  $("expand").hidden = !document.fullscreenEnabled;
  $("expand").onclick = () => document.fullscreenElement ?
    document.exitFullscreen() : document.documentElement.requestFullscreen();
  $("load").onclick = () => {
    $("model-path").value = new URLSearchParams(location.search).get("model") || "parallax.glb";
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
    if (e.code === "KeyH" || e.code === "KeyS") {
      const key = e.code === "KeyH" ? "parallax" : "stereo";
      buttons("sample").find(b => b.dataset.sample === key).click();
    }
    if (e.key.toLowerCase() === "f" && document.fullscreenEnabled) $("expand").click();
    if (["1","2","3"].includes(e.key)) appearance(["texture","clay","wire"][+e.key-1]);
  });
  window.addEventListener("dragover", e => { e.preventDefault(); document.body.classList.add("drag"); });
  window.addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("drag"); });
  window.addEventListener("drop", e => {
    e.preventDefault();
    document.body.classList.remove("drag");
    const file = e.dataTransfer.files[0];
    if (file) load({file});
  });
  openPath(new URLSearchParams(location.search).get("model") || "parallax.glb");
})();
