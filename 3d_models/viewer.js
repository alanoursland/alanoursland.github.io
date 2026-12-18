(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const stage = $("stage"), canvas = $("canvas"), notice = $("notice");
  const hosted = location.protocol === "https:" || location.protocol === "http:";
  $("server").hidden = !hosted;
  $("offline").hidden = hosted;
  const status = msg => { notice.textContent = msg; notice.hidden = !msg; };
  const E = window.Engine;
  let renderer;
  try {
    renderer = new E.WebGLRenderer({canvas, antialias: true, alpha: true});
  } catch {
    status("This browser could not display the model. Try another browser.");
    return;
  }
  const scene = new E.Scene(), camera = new E.PerspectiveCamera(32, 1, .001, 100);
  const top = new E.DirectionalLight(0xffedd9, 2.8);
  top.position.set(-1.7, 1.3, 1.15);
  const rim = new E.DirectionalLight(0xc0dbff, 1.3);
  rim.position.set(1, -.35, .1);
  scene.add(new E.HemisphereLight(0xe5f2ff, 0x9ca1a5, 1.25), top, rim);

  const V = E.Vector3, deg = Math.PI / 180;
  const models = new Map(), cache = new Map();
  let current, selected, generation = 0, request, objectUrl;
  const modelFor = key => models.get(key) || [...models.values()].find(m => m.file === key);

  function readCatalog(text) {
    let row;
    const rows = new Map();
    for (const [i, raw] of text.split(/\r?\n/).entries()) {
      const line = raw.trim();
      if (!line || /^[;#]/.test(line)) continue;
      const header = line.match(/^\[(model|view)\s+([\w-]+)(?:\.([\w-]+))?\]$/);
      if (header && (header[1] === "view") === Boolean(header[3]) && !rows.has(line)) {
        row = {id:header[2], view:header[3], fields:Object.create(null)};
        rows.set(line, row);
        continue;
      }
      const pair = line.match(/^(\w+)\s*=\s*(.*)$/);
      if (!row || !pair || pair[1] in row.fields) throw Error("Check models.ini line " + (i + 1));
      row.fields[pair[1]] = pair[2];
    }
    const catalog = new Map();
    for (const [header, {id, view, fields:f}] of rows) {
      if (view) continue;
      if (catalog.has(id) || !f.file || !f.name) throw Error("Check name and file in " + header);
      catalog.set(id, {...f, id, views:[]});
    }
    if (!catalog.size) throw Error("No models listed in models.ini.");
    for (const [header, {id, view, fields:f}] of rows) {
      if (!view) continue;
      const model = catalog.get(id);
      const vector = s => {
        const a = (s || "").split(",").map(x => x.trim() ? Number(x) : NaN);
        if (a.length !== 3 || !a.every(Number.isFinite)) throw Error("Check coordinates in " + header);
        return new V(...a);
      };
      const eye = vector(f.location), forward = vector(f.direction);
      const mode = f.mode || "orbit", fov = Number(f.fov ?? 42);
      const minAspect = Number(f.min_aspect ?? (mode === "orbit" ? 1 : 0));
      const distance = f.distance === undefined ? null : Number(f.distance);
      if (!model || model.views.some(v => v.id === view) || !forward.length() ||
          !Number.isFinite(minAspect) || minAspect < 0 || !["orbit", "explore"].includes(mode) || !(fov > 0 && fov < 180) ||
          (distance !== null && (!Number.isFinite(distance) || distance <= 0))) {
        throw Error("Check settings in " + header);
      }
      model.views.push({id:view, name:f.name || view, eye, forward:forward.normalize(), distance, mode, fov, minAspect});
    }
    return catalog;
  }

  function tab(parent, id, label, action) {
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset.id = id;
    button.onclick = action;
    $(parent).append(button);
  }
  function mark(parent, id) {
    for (const b of $(parent).children) {
      b.setAttribute("aria-pressed", String(b.dataset.id === id));
      if (b.dataset.id === id) b.scrollIntoView({block:"nearest", inline:"nearest"});
    }
  }
  function syncLink() {
    if (!hosted) return;
    const url = new URL(location.href);
    if (current.local) url.searchParams.delete("model");
    else url.searchParams.set("model", current.model.file);
    if (selected?.id) url.searchParams.set("view", selected.id);
    else url.searchParams.delete("view");
    history.replaceState(null, "", url);
  }
  function credits(m) {
    const credit = $("credit");
    credit.replaceChildren();
    for (const [label, href] of [[m.credit,m.source], [m.license,m.license_url]]) {
      if (!label) continue;
      if (!/^https?:\/\//i.test(href)) { credit.append(label + " "); continue; }
      const a = document.createElement("a");
      a.textContent = label;
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener";
      credit.append(a, " ");
    }
    credit.hidden = !credit.childNodes.length;
  }

  // Orbit keeps a point on the viewing ray fixed. Explore keeps the eye fixed.
  // Both use the same camera so switching modes doesn't move the image.
  let mode = "orbit", yaw = 0, pitch = 0, distance = 1, fov = 42;
  let spin = false, frame = 0, previousTime = 0;
  const keys = new Set(), pointers = new Map();
  const forward = () => camera.getWorldDirection(new V());
  const right = () => new V(1,0,0).applyQuaternion(camera.quaternion);
  const up = () => new V(0,1,0).applyQuaternion(camera.quaternion);
  function turn(dx, dy) {
    const pivot = camera.position.clone().addScaledVector(forward(), distance);
    yaw += dx;
    pitch = Math.max(-Math.PI/2, Math.min(Math.PI/2, pitch + dy));
    camera.rotation.set(pitch, -yaw, 0, "YXZ");
    if (mode === "orbit") camera.position.copy(pivot).addScaledVector(forward(), -distance);
    redraw();
  }
  function travel(steps) {
    if (mode === "orbit") {
      const next = Math.max(current.span * 0.0001, distance * Math.exp(-steps));
      camera.position.addScaledVector(forward(), distance - next);
      distance = next;
    } else {
      camera.position.addScaledVector(forward(), current.span * steps * .12);
    }
    redraw();
  }
  function pan(dx, dy) {
    const scale = 2 * distance * Math.tan(camera.fov * deg / 2) / canvas.clientHeight;
    camera.position.addScaledVector(right(), -dx * scale).addScaledVector(up(), dy * scale);
    redraw();
  }
  function setMode(next) {
    mode = next;
    $("orbit").setAttribute("aria-pressed", String(mode === "orbit"));
    $("explore").setAttribute("aria-pressed", String(mode === "explore"));
    const touch = matchMedia("(pointer: coarse)").matches;
    $("guide").textContent = (mode === "orbit" ? "Drag to orbit" : "Drag to look around") +
      (touch ? " · Pinch to move · Two fingers to pan" :
      "   ·   Scroll to move   ·   Right-drag to pan   ·   WASD to fly   ·   Q / E down and up   ·   R to reset");
  }
  function play(value) {
    spin = Boolean(value && current);
    $("playback").setAttribute("aria-pressed", String(spin));
    $("playback").querySelector("use").setAttribute("href", spin ? "#pause" : "#play");
    if (spin) redraw();
  }
  function applyView(view, share = true) {
    if (!current) return;
    selected = view;
    keys.clear();
    pointers.clear();
    play(false);
    setMode(view.mode);
    fov = view.fov;
    camera.position.copy(view.eye);
    distance = view.distance ?? (camera.position.distanceTo(current.center) || current.span / 2);
    yaw = Math.atan2(view.forward.x, -view.forward.z);
    pitch = Math.atan2(view.forward.y, Math.hypot(view.forward.x, view.forward.z));
    camera.rotation.set(pitch, -yaw, 0, "YXZ");
    mark("views", view.id);
    if (share) syncLink();
    redraw();
  }
  function frameModel(asset) {
    const distance = asset.span * 0.53 / Math.sin(21 * deg);
    return {id:"", name:"Fit", mode:"orbit", fov:42, minAspect:1, distance,
      eye:asset.center.clone().add(new V(0,0,distance)), forward:new V(0,0,-1)};
  }

  function redraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const held = code => Number(keys.has(code));
  function draw(now) {
    frame = 0;
    if (!current) return;
    const dt = previousTime ? Math.min((now - previousTime)/1000, .06) : 1/60;
    const x = held("ArrowRight") - held("ArrowLeft");
    const y = held("ArrowUp") - held("ArrowDown");
    if (x || y || spin) turn((x * 1.35 + (spin ? .19 : 0)) * dt, y * 1.35 * dt);
    const step = forward().multiplyScalar(held("KeyW") - held("KeyS"))
      .addScaledVector(right(), held("KeyD") - held("KeyA"));
    step.y += held("KeyE") - held("KeyQ");
    const speed = keys.has("Shift") ? .68 : .15;
    camera.position.addScaledVector(step.normalize(), dt * current.span * speed);
    const moving = spin || keys.size > 0;
    previousTime = moving ? now : 0;
    if (moving) redraw();
    // Widen the vertical field on narrow displays without relocating the camera.
    const factor = Math.max(1, selected.minAspect / camera.aspect);
    camera.fov = 2 * Math.atan(Math.tan(fov * deg / 2) * factor) / deg;
    camera.near = current.span * .0001;
    camera.far = camera.position.distanceTo(current.center) + current.span * 2;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function resize() {
    const {clientWidth:w, clientHeight:h} = stage;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    redraw();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  $("orbit").onclick = () => setMode("orbit");
  $("explore").onclick = () => setMode("explore");
  $("reset").onclick = () => applyView(selected);
  $("playback").onclick = () => play(!spin);
  $("expand").hidden = !document.fullscreenEnabled;
  $("expand").onclick = () => document.fullscreenElement ?
    document.exitFullscreen() : document.documentElement.requestFullscreen();

  canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (!current) return;
    canvas.focus({preventScroll:true});
    play(false);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  };
  const pinch = () => {
    const [a,b] = pointers.values();
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  };
  canvas.onpointermove = e => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const before = pointers.size === 2 && pinch();
    pointers.set(e.pointerId, e);
    const dx = e.clientX - old.clientX, dy = e.clientY - old.clientY;
    if (before) {
      pan(dx/2, dy/2);
      travel(Math.log(pinch() / before));
    } else if (e.buttons & 6 || e.shiftKey) pan(dx, dy);
    else {
      const scale = camera.fov * deg * 1.55 / canvas.clientHeight;
      const sign = mode === "orbit" ? 1 : -1;
      turn(sign * dx * scale, -sign * dy * scale);
    }
  };
  canvas.onlostpointercapture = canvas.onpointerup = canvas.onpointercancel = e => pointers.delete(e.pointerId);
  canvas.onwheel = e => {
    if (!current) return;
    e.preventDefault();
    play(false);
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
    travel(Math.max(-.7, Math.min(.7, -delta * .0013)));
  };
  const motion = /^(Key[WASDQE]|Arrow(Left|Right|Up|Down))$/;
  addEventListener("keydown", e => {
    if (!current || $("help").open || $("source").open || e.altKey || e.metaKey || e.ctrlKey) return;
    if (motion.test(e.code)) {
      e.preventDefault();
      play(false);
      if (e.code.startsWith("Key") && mode !== "explore") setMode("explore");
      if (e.shiftKey) keys.add("Shift");
      keys.add(e.code);
      redraw();
      return;
    }
    if (e.key === "Shift" && keys.size) keys.add("Shift");
    if (e.repeat) return;
    if (e.code === "Space" && e.target.tagName !== "BUTTON") { e.preventDefault(); play(!spin); }
    if (e.code === "KeyR") applyView(selected);
    if (e.code === "KeyF" && document.fullscreenEnabled) $("expand").click();
    if (/^[1-9]$/.test(e.key)) $("models").children[Number(e.key)-1]?.click();
  });
  addEventListener("keyup", e => {
    keys.delete(e.code);
    if (!e.shiftKey || keys.size === 1 && keys.has("Shift")) keys.delete("Shift");
  });
  addEventListener("blur", () => { keys.clear(); pointers.clear(); play(false); });

  $("about").onclick = () => {
    play(false);
    keys.clear();
    $("settings").hidden = !current;
    if (current) {
      const xyz = v => v.toArray().map(n => +n.toPrecision(7)).join(", ");
      $("pose-text").value = [
        "[view " + (current.model.id || "model") + ".custom]",
        "name = My view", "location = " + xyz(camera.position), "direction = " + xyz(forward()),
        "mode = " + mode, "distance = " + +distance.toPrecision(7), "fov = " + fov, "min_aspect = " + selected.minAspect
      ].join("\n");
    }
    $("help").showModal();
  };
  $("pose-text").onclick = e => e.target.select();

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

  function show(asset, model, viewId, local, share) {
    const views = model.views.length ? model.views : [frameModel(asset)];
    const currentId = current?.model.id;
    const sameGroup = model.group && current?.model.group === model.group;
    const view = views.find(v => v.id === (viewId || (sameGroup && selected.id))) || views[0];
    if (current) {
      scene.remove(current.root);
      if (!cache.has(current.model.id)) release(current);
    }
    current = {...asset, model, local};
    scene.add(current.root);
    $("name").textContent = model.name;
    document.title = model.name + " · Model viewer";
    $("description").textContent = model.description || "";
    credits(model);
    mark("models", model.id);
    $("views").replaceChildren();
    for (const v of views) tab("views", v.id, v.name, () => applyView(v));
    if (sameGroup && !viewId && model.id !== currentId) {
      selected = view;
      mark("views", selected.id);
      if (share) syncLink();
      redraw();
    } else applyView(view, share);
    // Retain only the last two catalog models. Local files are released on switching.
    if (model.id) {
      cache.delete(model.id);
      cache.set(model.id, asset);
      if (cache.size > 2) {
        const [oldId, old] = cache.entries().next().value;
        cache.delete(oldId);
        release(old);
      }
    }
  }
  async function load({model, file, path, viewId, share = false}) {
    const token = ++generation;
    request?.abort();
    request = new AbortController();
    play(false);
    keys.clear();
    status("Opening model…");
    try {
      let url;
      if (!file) {
        if (!hosted) throw Error("Visit the website to see the collection, or choose Load model to open a local file.");
        url = new URL(model?.file || path, location.href);
        if (!/^(http:|https:)$/.test(url.protocol) || url.origin !== location.origin || !/\.glb$/i.test(url.pathname))
          throw Error("Enter the address of a .glb model on this site.");
      }
      const filename = file?.name || decodeURIComponent(url.pathname.split("/").pop());
      model ||= {name:filename, file:path, views:[]};
      let asset = cache.get(model.id);
      if (!asset) {
        const response = file || await fetch(url, {signal:request.signal, mode:"same-origin"});
        if (!file && !response.ok) throw Error("Could not open " + filename + ". Choose another model.");
        const data = await response.arrayBuffer();
        if (token !== generation) return;
        asset = await parse(data);
        if (token !== generation) { release(asset); return; }
        asset.span = asset.size.length();
      }
      show(asset, model, viewId, Boolean(file), share || Boolean(file));
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = file ? URL.createObjectURL(file) : null;
      $("download").href = objectUrl || url.href;
      $("download").download = filename;
      $("download").hidden = false;
      status("");
    } catch (err) {
      if (token !== generation) return;
      status(file ? "Choose a valid .glb model with all images included." :
        err.message || "Could not open this model. Check the address or choose another model.");
      if (current) setTimeout(() => { if (generation === token) status(""); }, 5000);
    }
  }

  $("load").onclick = () => {
    keys.clear();
    play(false);
    $("model-path").value = current?.model.file || "";
    $("source").showModal();
    if (hosted) $("model-path").select();
  };
  $("server").onsubmit = e => {
    e.preventDefault();
    const path = $("model-path").value.trim();
    if (!path) return;
    $("source").close();
    load({model:modelFor(path), path, share:true});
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
  window.addEventListener("dragover", e => { e.preventDefault(); document.body.classList.add("drag"); });
  window.addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("drag"); });
  window.addEventListener("drop", e => {
    e.preventDefault();
    document.body.classList.remove("drag");
    const file = e.dataTransfer.files[0];
    if (file) load({file});
  });

  async function start() {
    if (!hosted) {
      status("Visit the website to see the collection, or choose Load model to open a local file.");
      return;
    }
    try {
      const response = await fetch("models.ini", {cache:"no-cache"});
      if (!response.ok) throw Error("Could not open models.ini.");
      for (const [id, model] of readCatalog(await response.text())) {
        models.set(id, model);
        tab("models", id, model.name, () => load({model, share:true}));
      }
      if (generation) return;
      const query = new URLSearchParams(location.search);
      const path = query.get("model"), viewId = query.get("view");
      const model = path ? modelFor(path) : models.values().next().value;
      load({model, path, viewId});
    } catch (err) {
      if (!generation) status(err.message + " You can still load a model.");
    }
  }
  start();
})();
