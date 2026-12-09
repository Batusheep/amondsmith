"use strict";

{
  const section = document.querySelector(".hero-review");
  const sculpture = section.querySelector(".hero-sculpture");
  const card = section.querySelector(".hero-context");
  const canvas = sculpture.querySelector("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });

  if (gl && window.amondRibbon) initializeRibbon();

  function initializeRibbon() {
    const vertexSource = `
      attribute vec3 position;
      attribute vec3 normal;
      uniform vec3 angles;
      uniform float aspect;
      uniform float lift;
      uniform float fitScale;
      varying vec3 surface;
      varying vec3 direction;

      vec2 rotate(vec2 value, float angle) {
        float s = sin(angle);
        float c = cos(angle);
        return vec2(c * value.x - s * value.y, s * value.x + c * value.y);
      }

      vec3 orient(vec3 value) {
        value.xz = rotate(value.xz, angles.y);
        value.yz = rotate(value.yz, angles.x);
        value.xy = rotate(value.xy, angles.z);
        return value;
      }

      void main() {
        surface = orient(position);
        direction = orient(normal);
        float fit = min(1.0, aspect) * fitScale;
        float depth = 1.0 - 0.17 * surface.z;
        gl_Position = vec4(
          surface.x * fit / aspect,
          surface.y * fit + lift - 0.052,
          -surface.z * 0.38,
          depth
        );
      }
    `;
    const fragmentSource = `
      precision mediump float;
      uniform vec3 hoverLight;
      uniform vec3 accentColor;
      varying vec3 surface;
      varying vec3 direction;

      void main() {
        vec3 view = normalize(vec3(-surface.xy * 0.17, 1.0));
        vec3 n = normalize(direction);
        if (dot(n, view) < 0.0) n = -n;
        vec3 ref = reflect(-view, n);
        vec3 key = normalize(vec3(-0.54, 0.77, 0.34));
        vec3 fill = normalize(vec3(0.79, 0.32, 0.48));
        vec3 low = normalize(vec3(0.12, -0.78, 0.68));

        float softLight = max(dot(n, key), 0.0);
        float rim = pow(1.0 - clamp(dot(view, n), 0.0, 1.0), 2.5);
        float softbox = pow(max(dot(ref, key), 0.0), 8.0) * 0.38
                      + pow(max(dot(ref, fill), 0.0), 22.0) * 0.22;
        float darkReflection = pow(max(dot(ref, low), 0.0), 2.0) * 0.19;
        vec3 tone = vec3(0.67, 0.67, 0.70) + (softLight * 0.17 + softbox - darkReflection);
        tone = mix(tone, vec3(0.96, 0.94, 0.95), rim * 0.56);

        vec2 glow = (surface.xy - vec2(0.21, -0.62)) * vec2(2.5, 3.9);
        float tintLight = exp(-dot(glow, glow)) * (0.26 + 0.28 * max(dot(ref, low), 0.0));
        tone = mix(tone, mix(accentColor, vec3(1.0), 0.10), tintLight);
        if (hoverLight.z > 0.0) {
          float distanceToPointer = distance(gl_FragCoord.xy, hoverLight.xy);
          float proximity = 1.0 - smoothstep(0.10 * hoverLight.z, hoverLight.z, distanceToPointer);
          vec3 tintedMetal = accentColor * (0.80 + 0.20 * softLight) + softbox * 0.50;
          tone = mix(tone, tintedMetal, proximity * (0.84 - 0.20 * rim));
        }
        gl_FragColor = vec4(clamp(tone, 0.0, 1.0), 1.0);
      }
    `;

    const program = createProgram(vertexSource, fragmentSource);
    if (!program) return;

    const data = window.amondRibbon;
    const vertices = new Int16Array(decode(data.vertices));
    const indices = new Uint16Array(decode(data.indices));
    const meshBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, meshBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.clearColor(0, 0, 0, 0);

    const vertexPosition = gl.getAttribLocation(program, "position");
    const vertexNormal = gl.getAttribLocation(program, "normal");
    const angleLocation = gl.getUniformLocation(program, "angles");
    const aspectLocation = gl.getUniformLocation(program, "aspect");
    const liftLocation = gl.getUniformLocation(program, "lift");
    const fitLocation = gl.getUniformLocation(program, "fitScale");
    const hoverLightLocation = gl.getUniformLocation(program, "hoverLight");
    const accentLocation = gl.getUniformLocation(program, "accentColor");
    const refraction = createRefraction();
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const target = { x: 0, y: 0 };
    const position = { x: 0, y: 0 };
    const hover = { x: -1, y: -1 };
    let frame = 0;
    let elapsed = 0;
    let lastFrame;
    let aspect = 1;
    let fitScale = 0.90;
    let drift = 1;
    let accent = [0.83, 0.06, 0.24];

    function draw(now) {
      frame = 0;
      const moving = section.dataset.motion === "running" && !reduceMotion.matches;
      if (moving) {
        const delta = lastFrame === undefined ? 0 : Math.min(now - lastFrame, 50);
        elapsed += delta;
        const ease = 1 - Math.exp(-delta / 185);
        position.x += (target.x - position.x) * ease;
        position.y += (target.y - position.y) * ease;
      }
      lastFrame = moving ? now : undefined;

      gl.bindFramebuffer(gl.FRAMEBUFFER, refraction?.target() ?? null);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, meshBuffer);
      gl.enableVertexAttribArray(vertexPosition);
      gl.enableVertexAttribArray(vertexNormal);
      gl.vertexAttribPointer(vertexPosition, 3, gl.SHORT, true, 12, 0);
      gl.vertexAttribPointer(vertexNormal, 3, gl.SHORT, true, 12, 6);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(aspectLocation, aspect);
      gl.uniform1f(fitLocation, fitScale);
      const phase = elapsed * (1 + (drift - 1) * 0.22);
      gl.uniform3f(
        angleLocation,
        0.99 + position.y * 0.24 + 0.048 * drift * Math.sin(phase / 2200),
        -0.56 + position.x * 0.34 + 0.12 * drift * Math.sin(phase / 3200),
        -0.21 + position.x * 0.10 + 0.045 * (drift - 1) * Math.sin(phase / 2800)
      );
      gl.uniform1f(liftLocation, 0.025 * drift * Math.sin(phase / 2600));
      const onCanvas = hover.x >= 0 && hover.x <= 1 && hover.y >= 0 && hover.y <= 1;
      const lightRadius = onCanvas && !reduceMotion.matches ? Math.min(canvas.width, canvas.height) * 0.29 : 0;
      gl.uniform3f(hoverLightLocation, hover.x * canvas.width, hover.y * canvas.height, lightRadius);
      gl.uniform3fv(accentLocation, accent);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      gl.disableVertexAttribArray(vertexNormal);
      refraction?.draw(accent);

      if (moving) queueDraw();
    }

    function queueDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function updateAccent() {
      const color = getComputedStyle(section).getPropertyValue("--theme-accent").trim();
      if (!/^#[\da-f]{6}$/i.test(color)) return;
      accent = [1, 3, 5].map(offset => Number.parseInt(color.slice(offset, offset + 2), 16) / 255);
      queueDraw();
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const density = Math.min(devicePixelRatio || 1, 1.6);
      const width = Math.round(bounds.width * density);
      const height = Math.round(bounds.height * density);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      aspect = bounds.width / bounds.height;
      const style = getComputedStyle(sculpture);
      fitScale = parseFloat(style.getPropertyValue("--ribbon-fit")) || 0.90;
      drift = parseFloat(style.getPropertyValue("--ribbon-drift")) || 1;
      gl.viewport(0, 0, canvas.width, canvas.height);
      refraction?.resize(bounds);
      queueDraw();
    }

    function followPointer(event) {
      if (event.pointerType !== "mouse" || reduceMotion.matches) return;
      const bounds = section.getBoundingClientRect();
      const art = canvas.getBoundingClientRect();
      target.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      target.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      hover.x = (event.clientX - art.left) / art.width;
      hover.y = (art.bottom - event.clientY) / art.height;
      queueDraw();
    }

    const observer = new MutationObserver(queueDraw);
    const resizeObserver = new ResizeObserver(resize);
    function fallBack() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      reduceMotion.removeEventListener("change", queueDraw);
      document.removeEventListener("amond-accent-change", updateAccent);
      document.removeEventListener("amond-style-change", resize);
      section.removeEventListener("pointermove", followPointer);
      section.removeEventListener("pointerleave", resetPointer);
      delete card.dataset.refraction;
      canvas.hidden = true;
      delete sculpture.dataset.renderer;
    }

    function resetPointer() {
      target.x = 0;
      target.y = 0;
      hover.x = -1;
      hover.y = -1;
      queueDraw();
    }

    canvas.hidden = false;
    updateAccent();
    resize();
    sculpture.dataset.renderer = "webgl";
    observer.observe(section, { attributes: true, attributeFilter: ["data-motion"] });
    resizeObserver.observe(canvas);
    resizeObserver.observe(card);
    reduceMotion.addEventListener("change", queueDraw);
    document.addEventListener("amond-accent-change", updateAccent);
    document.addEventListener("amond-style-change", resize);
    section.addEventListener("pointermove", followPointer);
    section.addEventListener("pointerleave", resetPointer);
    canvas.addEventListener("webglcontextlost", fallBack, { once: true });
  }

  function createRefraction() {
    const vertexSource = `
      attribute vec2 position;
      varying vec2 uv;
      void main() {
        uv = position * 0.5 + 0.5;
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `;
    const fragmentSource = `
      precision highp float;
      varying vec2 uv;
      uniform sampler2D scene;
      uniform vec2 sceneSize;
      uniform vec4 cardBounds;
      uniform float radius;
      uniform vec3 accentColor;

      void main() {
        // Work in CSS pixels so the glass bevel keeps its width at any density.
        vec2 halfSize = cardBounds.zw * 0.5;
        vec2 point = uv * sceneSize - cardBounds.xy - halfSize;
        vec2 corner = abs(point) - halfSize + radius;
        vec2 arc = max(corner, 0.0);
        float distanceFromEdge = length(arc) + min(max(corner.x, corner.y), 0.0) - radius;
        vec4 original = texture2D(scene, uv);
        if (distanceFromEdge >= 0.0) {
          gl_FragColor = original;
          return;
        }

        vec2 normal = length(arc) > 0.001
          ? normalize(arc) * sign(point)
          : (corner.x > corner.y ? vec2(sign(point.x), 0.0) : vec2(0.0, sign(point.y)));
        float bevel = 1.0 - smoothstep(0.0, 32.0, -distanceFromEdge);
        vec2 shift = normal * (27.0 * bevel) - point * 0.032;
        vec2 samplePoint = uv + shift / sceneSize;
        vec4 refracted = texture2D(scene, samplePoint);

        // The tint follows the lit surface and softens past its silhouette.
        vec2 spill = vec2(12.0, 9.0) / sceneSize;
        vec4 nearby = (texture2D(scene, samplePoint + vec2(spill.x, 0.0))
                     + texture2D(scene, samplePoint - vec2(spill.x, 0.0))
                     + texture2D(scene, samplePoint + vec2(0.0, spill.y))
                     + texture2D(scene, samplePoint - vec2(0.0, spill.y))) * 0.25;
        float chroma = max(max(nearby.r, nearby.g), nearby.b) - min(min(nearby.r, nearby.g), nearby.b);
        float light = min(0.28, nearby.a * (0.12 + 0.045 * bevel) + 0.68 * chroma);
        vec3 glassTint = mix(accentColor, vec3(1.0), 0.17);
        vec4 tintedGlass = refracted * (1.0 - light) + vec4(glassTint * light, light);
        gl_FragColor = mix(original, tintedGlass, smoothstep(0.0, 1.25, -distanceFromEdge));
      }
    `;
    const program = createProgram(vertexSource, fragmentSource);
    if (!program) return;

    const position = gl.getAttribLocation(program, "position");
    const size = gl.getUniformLocation(program, "sceneSize");
    const lens = gl.getUniformLocation(program, "cardBounds");
    const corner = gl.getUniformLocation(program, "radius");
    const tint = gl.getUniformLocation(program, "accentColor");
    const screenTriangle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, screenTriangle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const framebuffer = gl.createFramebuffer();
    const depth = gl.createRenderbuffer();
    const scene = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    let active = false;
    let complete = false;
    let viewport;
    let cardBounds;
    let radius;
    let textureWidth = 0;
    let textureHeight = 0;

    return { target: () => active ? framebuffer : null, draw, resize };

    function resize(bounds) {
      const box = card.getBoundingClientRect();
      const overlaps = box.top < bounds.bottom && box.bottom > bounds.top
        && box.left < bounds.right && box.right > bounds.left;
      active = false;
      if (overlaps) {
        if (textureWidth !== canvas.width || textureHeight !== canvas.height) {
          textureWidth = canvas.width;
          textureHeight = canvas.height;
          gl.bindTexture(gl.TEXTURE_2D, scene);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, textureWidth, textureHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, textureWidth, textureHeight);
          gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
          complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
        viewport = [bounds.width, bounds.height];
        // WebGL measures Y from the bottom of the canvas.
        cardBounds = [box.left - bounds.left, bounds.bottom - box.bottom, box.width, box.height];
        radius = parseFloat(getComputedStyle(card).borderTopLeftRadius);
        active = complete;
      }
      card.toggleAttribute("data-refraction", active);
    }

    function draw(accent) {
      if (!active) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.uniform2f(size, ...viewport);
      gl.uniform4f(lens, ...cardBounds);
      gl.uniform1f(corner, radius);
      gl.uniform3fv(tint, accent);
      gl.bindBuffer(gl.ARRAY_BUFFER, screenTriangle);
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  function createProgram(vertexSource, fragmentSource) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
      if (compiled) gl.attachShader(program, shader);
      gl.deleteShader(shader);
      if (!compiled) {
        gl.deleteProgram(program);
        return null;
      }
    }
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    return null;
  }

  function decode(value) {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0)).buffer;
  }
}
