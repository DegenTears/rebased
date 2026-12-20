import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { FOIL_PRESETS, FoilParams, GRADE_META } from '../data/assets';

export interface SilverFoilCanvasHandle {
  captureCanvasDataUrl: () => string | null;
}

interface SilverFoilCanvasProps {
  imageUrl: string;
  alt: string;
  pointerX: number; // -1 to 1
  pointerY: number; // -1 to 1
  foil: FoilParams;
  audioEnergy?: number; // 0 to 1
  revealFlash?: number; // 0 to 1
  className?: string;
}

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    vUv.y = 1.0 - vUv.y;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform vec2 uResolution;
  uniform float uImageAspect;
  uniform vec2 uPointer;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uGlimmerDensity;
  uniform float uBrushedGrain;
  uniform float uPreset;
  uniform float uGrade;
  uniform float uSeed;
  uniform float uAudioEnergy;
  uniform float uRevealFlash;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  vec2 coverUv(vec2 uv, float canvasAspect, float imgAspect) {
    vec2 scaled = uv - 0.5;
    if (canvasAspect > imgAspect) {
      scaled.y *= imgAspect / canvasAspect;
    } else {
      scaled.x *= canvasAspect / imgAspect;
    }
    return scaled + 0.5;
  }

  float microFlakes(vec2 uv, vec3 viewDir, float scale, float density, float seedOffset) {
    vec2 g = uv * scale + seedOffset * 13.7;
    vec2 id = floor(g);
    vec2 gv = fract(g) - 0.5;

    vec2 rnd = hash22(id);
    vec2 offset = (rnd - 0.5) * 0.65;
    float d = length(gv - offset);

    vec3 flakeN = normalize(vec3(
      (rnd.x - 0.5) * 1.48,
      (rnd.y - 0.5) * 1.48,
      1.0
    ));

    float sparkleAlign = max(0.0, dot(flakeN, viewDir));
    float glint = pow(sparkleAlign, 20.0);
    float spot = smoothstep(0.25, 0.02, d);
    float threshold = step(1.0 - clamp(density * 0.44, 0.05, 0.88), hash12(id + 17.3 + seedOffset * 5.0));

    return spot * glint * threshold;
  }

  void main() {
    float canvasAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 texUv = coverUv(vUv, canvasAspect, uImageAspect);

    vec3 rawColor = vec3(0.06, 0.065, 0.075);
    if (uHasTexture > 0.5) {
      rawColor = texture2D(uTexture, texUv).rgb;
    }

    // Estimate sculptural bevel normal from luminance gradient
    vec2 texel = vec2(1.6 / max(uResolution.x, 1.0), 1.6 / max(uResolution.y, 1.0));
    float lC = luma(rawColor);
    float lR = uHasTexture > 0.5 ? luma(texture2D(uTexture, texUv + vec2(texel.x, 0.0)).rgb) : lC;
    float lL = uHasTexture > 0.5 ? luma(texture2D(uTexture, texUv - vec2(texel.x, 0.0)).rgb) : lC;
    float lU = uHasTexture > 0.5 ? luma(texture2D(uTexture, texUv - vec2(0.0, texel.y)).rgb) : lC;
    float lD = uHasTexture > 0.5 ? luma(texture2D(uTexture, texUv + vec2(0.0, texel.y)).rgb) : lC;

    vec3 surfNormal = normalize(vec3((lL - lR) * 3.5, (lU - lD) * 3.5, 1.0));
    float metalMask = smoothstep(0.09, 0.72, lC);
    float edgeMask = clamp(length(vec2(lL - lR, lU - lD)) * 4.5, 0.0, 1.0);

    // Directional anisotropic brushed grain varied slightly by per-edition seed
    float angle = -0.22 + (uSeed - 0.5) * 0.35;
    mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
    vec2 brushedCoord = rot * (vUv - 0.5);
    float fineHairline = noise(vec2(brushedCoord.x * 26.0, brushedCoord.y * 420.0));
    float midBrush = noise(vec2(brushedCoord.x * 8.0, brushedCoord.y * 140.0));
    float brushPattern = mix(0.5, fineHairline * 0.65 + midBrush * 0.35, uBrushedGrain);

    surfNormal = normalize(surfNormal + vec3(0.0, (brushPattern - 0.5) * 0.36 * uBrushedGrain, 0.0));

    // Light & view vectors driven by mouse tilt + subtle living drift
    vec2 pointer = uPointer;
    float drift = sin(uTime * 0.58 + uSeed * 6.28) * 0.08;
    vec3 lightDir = normalize(vec3(
      pointer.x * 1.18 + drift,
      -pointer.y * 1.18 + cos(uTime * 0.44 + uSeed * 4.0) * 0.06,
      0.92
    ));
    vec3 viewDir = normalize(vec3(pointer.x * 0.68, -pointer.y * 0.68, 1.0));
    vec3 halfVec = normalize(lightDir + viewDir);

    vec2 centered = vUv - 0.5;
    float diag = dot(centered, normalize(vec2(0.76, 0.65)));
    float sweepCenter = pointer.x * 0.50 - pointer.y * 0.34 + sin(uTime * 0.7 + uSeed * 6.0) * 0.045;
    float primaryRibbon = exp(-pow((diag - sweepCenter) * 4.2, 2.0));
    float secondaryRibbon = exp(-pow((diag - sweepCenter * 1.45 + 0.32) * 8.5, 2.0)) * 0.58;
    float harmonicWave = sin((diag - sweepCenter) * 28.0 + uTime * 2.6) * 0.5 + 0.5;

    float specSharp = pow(max(0.0, dot(surfNormal, halfVec)), 34.0);
    float specBroad = pow(max(0.0, dot(surfNormal, halfVec)), 7.5);

    // Dual-layer crystalline metallic micro-flakes
    float flakesFine = microFlakes(vUv + pointer * 0.012, halfVec, 96.0, uGlimmerDensity, uSeed);
    float flakesCoarse = microFlakes(vUv * 1.12 - pointer * 0.018, halfVec, 48.0, uGlimmerDensity * 0.85, uSeed + 0.41);
    float totalFlakes = (flakesFine * 1.15 + flakesCoarse * 0.95) * (0.35 + 0.85 * primaryRibbon + 0.55 * metalMask);

    // Grade-specific physical metallic re-lighting of base sculpture & foil optics
    vec3 baseColor = rawColor;
    vec3 foilTint = vec3(0.95, 0.97, 1.0);
    vec3 flakeColor = vec3(1.0);
    vec3 rimColor = vec3(0.92, 0.95, 1.0);

    if (uGrade < 0.5) {
      // 0: Sterling Silver Grade
      vec3 silverPure = vec3(0.96, 0.975, 1.0);
      vec3 silverIce = vec3(0.84, 0.90, 0.99);
      foilTint = mix(silverPure, silverIce, 0.5 + 0.5 * sin(diag * 7.5 + pointer.x * 3.5 + uSeed * 5.0));
      flakeColor = vec3(0.98, 0.99, 1.0);
      rimColor = foilTint;
    } else if (uGrade < 1.5) {
      // 1: 24K Bullion Gold Grade — rich molten gold metallic remapping over matte obsidian
      vec3 goldShadow = vec3(0.28, 0.19, 0.06);
      vec3 goldMid = vec3(0.86, 0.65, 0.25);
      vec3 goldHot = vec3(1.0, 0.94, 0.74);
      vec3 gradedMetal = mix(goldShadow, goldMid, smoothstep(0.05, 0.58, lC));
      gradedMetal = mix(gradedMetal, goldHot, smoothstep(0.55, 0.96, lC));
      baseColor = mix(rawColor * vec3(1.02, 0.96, 0.86), gradedMetal, metalMask * 0.88);
      foilTint = mix(vec3(0.98, 0.83, 0.46), vec3(1.0, 0.96, 0.82), primaryRibbon);
      flakeColor = vec3(1.0, 0.96, 0.82);
      rimColor = vec3(0.97, 0.82, 0.48);
    } else if (uGrade < 2.5) {
      // 2: Kinetic Neon Grade — dark anodized chrome + electric cyan/ultraviolet edge & ribbon prism
      float phase = diag * 8.5 + pointer.x * 4.5 + uTime * 0.85 + uSeed * 6.28;
      vec3 cyan = vec3(0.28, 0.91, 0.99);
      vec3 violet = vec3(0.76, 0.42, 0.99);
      vec3 iceWhite = vec3(0.94, 0.98, 1.0);
      vec3 neonSpectrum = mix(cyan, violet, 0.5 + 0.5 * sin(phase));
      baseColor = mix(rawColor * vec3(0.78, 0.86, 0.98), rawColor * (0.65 + 0.72 * neonSpectrum), metalMask * 0.72);
      baseColor += neonSpectrum * edgeMask * (0.28 + 0.35 * primaryRibbon);
      foilTint = mix(neonSpectrum, iceWhite, 0.35 * primaryRibbon);
      flakeColor = mix(cyan, iceWhite, 0.62);
      rimColor = neonSpectrum;
    } else {
      // 3: Specialised Members Grade — rose-platinum, pearl champagne, and diamond prism iridescence
      float p = diag * 10.0 + pointer.x * 5.2 - pointer.y * 3.0 + uSeed * 6.28;
      vec3 rosePlat = vec3(0.97, 0.83, 0.90);
      vec3 champagnePearl = vec3(0.96, 0.88, 0.76);
      vec3 diamondIce = vec3(0.86, 0.93, 1.0);
      vec3 pearlMix = mix(rosePlat, champagnePearl, 0.5 + 0.5 * sin(p));
      pearlMix = mix(pearlMix, diamondIce, 0.35 + 0.35 * cos(p * 1.3));
      baseColor = mix(rawColor, rawColor * mix(vec3(1.0), pearlMix * 1.12, 0.68), metalMask);
      // Subtle diamond geometric micro-grid shimmer exclusive to Members tier
      vec2 facetGrid = abs(fract((rot * vUv) * 28.0) - 0.5);
      float diamondMesh = smoothstep(0.47, 0.5, max(facetGrid.x, facetGrid.y)) * primaryRibbon * 0.25;
      baseColor += pearlMix * diamondMesh;
      foilTint = mix(pearlMix, vec3(1.0), 0.38);
      flakeColor = mix(vec3(1.0), pearlMix, 0.35);
      rimColor = pearlMix;
    }

    // Preset-specific optical tuning layered cleanly on top of Grade
    float ribbonWeight = 0.44;
    float flakeWeight = 0.95;
    float baseContrast = 1.0;

    if (uPreset < 0.5) {
      ribbonWeight = 0.54;
      flakeWeight = 0.82;
    } else if (uPreset < 1.5) {
      ribbonWeight = 0.36;
      flakeWeight = 0.58;
    } else if (uPreset < 2.5) {
      ribbonWeight = 0.48;
      flakeWeight = 1.42;
    } else if (uPreset < 3.5) {
      ribbonWeight = 0.30;
      flakeWeight = 0.88;
      baseContrast = 1.16;
      baseColor = pow(max(baseColor, vec3(0.0)), vec3(1.14));
    } else if (uPreset < 4.5) {
      ribbonWeight = 0.56;
      flakeWeight = 1.08;
    } else if (uPreset < 5.5) {
      ribbonWeight = 0.58;
      flakeWeight = 1.32;
    } else {
      ribbonWeight = 0.62;
      flakeWeight = 1.52;
    }

    float audioPulse = uAudioEnergy * (0.30 + 0.42 * harmonicWave) * (0.4 + 0.6 * metalMask);

    // Precision etched foil border (double-etched for Specialised Members)
    vec2 edgeDist = min(vUv, 1.0 - vUv);
    float borderEdge = min(edgeDist.x, edgeDist.y);
    float innerEtch = smoothstep(0.018, 0.015, borderEdge) - smoothstep(0.015, 0.012, borderEdge);
    float membersSecondEtch = uGrade > 2.5
      ? (smoothstep(0.032, 0.029, borderEdge) - smoothstep(0.029, 0.026, borderEdge)) * 0.8
      : 0.0;
    float outerRim = smoothstep(0.024, 0.0, borderEdge);
    float rimGlint = (outerRim * 0.48 + innerEtch * 0.72 + membersSecondEtch) * (0.4 + 0.85 * primaryRibbon);

    // Final composite
    vec3 color = baseColor * baseContrast;
    float sheen = (primaryRibbon * ribbonWeight + secondaryRibbon * 0.28) * (0.28 + 0.72 * metalMask);
    sheen *= (0.78 + 0.44 * brushPattern);
    color += foilTint * sheen * uIntensity;
    color += foilTint * (specSharp * 0.65 + specBroad * 0.18 * metalMask) * uIntensity;
    color += flakeColor * totalFlakes * flakeWeight * uIntensity;
    color += rimColor * audioPulse * uIntensity;
    color += rimColor * rimGlint * uIntensity;

    // Liquid metallic reveal flash sweep when newly unpacked
    if (uRevealFlash > 0.001) {
      float flashBand = exp(-pow((vUv.y - (1.0 - uRevealFlash)) * 5.0, 2.0));
      color += mix(vec3(1.0), rimColor, 0.35) * (flashBand * 1.35 + uRevealFlash * 0.48);
    }

    float vig = smoothstep(0.96, 0.28, length(centered * vec2(1.0, 0.85)));
    color *= mix(0.84, 1.0, vig);
    color = color / (1.0 + color * 0.16);

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const SilverFoilCanvas = forwardRef<SilverFoilCanvasHandle, SilverFoilCanvasProps>(
  (
    {
      imageUrl,
      alt,
      pointerX,
      pointerY,
      foil,
      audioEnergy = 0,
      revealFlash = 0,
      className = '',
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [webglFailed, setWebglFailed] = useState(false);
    const [imgLoaded, setImgLoaded] = useState(false);

    const stateRef = useRef({
      pointerX,
      pointerY,
      smoothX: pointerX,
      smoothY: pointerY,
      foil,
      audioEnergy,
      revealFlash,
      imageAspect: 0.75,
      hasTexture: false,
    });

    useEffect(() => {
      stateRef.current.pointerX = pointerX;
      stateRef.current.pointerY = pointerY;
      stateRef.current.foil = foil;
      stateRef.current.audioEnergy = audioEnergy;
      stateRef.current.revealFlash = revealFlash;
    }, [pointerX, pointerY, foil, audioEnergy, revealFlash]);

    useImperativeHandle(ref, () => ({
      captureCanvasDataUrl: () => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        try {
          return canvas.toDataURL('image/png');
        } catch {
          return null;
        }
      },
    }));

    const glRef = useRef<WebGLRenderingContext | null>(null);
    const textureRef = useRef<WebGLTexture | null>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });

      if (!gl) {
        setWebglFailed(true);
        return;
      }
      glRef.current = gl;

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) {
        setWebglFailed(true);
        return;
      }

      const program = gl.createProgram();
      if (!program) {
        setWebglFailed(true);
        return;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        setWebglFailed(true);
        return;
      }

      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const posLoc = gl.getAttribLocation(program, 'aPosition');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const texture = gl.createTexture();
      textureRef.current = texture;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([14, 15, 18, 255])
      );

      const locs = {
        uTexture: gl.getUniformLocation(program, 'uTexture'),
        uHasTexture: gl.getUniformLocation(program, 'uHasTexture'),
        uResolution: gl.getUniformLocation(program, 'uResolution'),
        uImageAspect: gl.getUniformLocation(program, 'uImageAspect'),
        uPointer: gl.getUniformLocation(program, 'uPointer'),
        uTime: gl.getUniformLocation(program, 'uTime'),
        uIntensity: gl.getUniformLocation(program, 'uIntensity'),
        uGlimmerDensity: gl.getUniformLocation(program, 'uGlimmerDensity'),
        uBrushedGrain: gl.getUniformLocation(program, 'uBrushedGrain'),
        uPreset: gl.getUniformLocation(program, 'uPreset'),
        uGrade: gl.getUniformLocation(program, 'uGrade'),
        uSeed: gl.getUniformLocation(program, 'uSeed'),
        uAudioEnergy: gl.getUniformLocation(program, 'uAudioEnergy'),
        uRevealFlash: gl.getUniformLocation(program, 'uRevealFlash'),
      };

      const startTime = performance.now();
      let rafId = 0;

      const resizeIfNeeded = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
      };

      const render = (now: number) => {
        resizeIfNeeded();

        const s = stateRef.current;
        s.smoothX += (s.pointerX - s.smoothX) * 0.14;
        s.smoothY += (s.pointerY - s.smoothY) * 0.14;

        const presetObj = FOIL_PRESETS.find((p) => p.id === s.foil.preset);
        const presetIdx = presetObj ? presetObj.shaderIndex : 0;
        const gradeIdx = GRADE_META[s.foil.grade]?.shaderGradeIndex ?? 0;

        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);

        gl.uniform1i(locs.uTexture, 0);
        gl.uniform1f(locs.uHasTexture, s.hasTexture ? 1.0 : 0.0);
        gl.uniform2f(locs.uResolution, canvas.width, canvas.height);
        gl.uniform1f(locs.uImageAspect, s.imageAspect);
        gl.uniform2f(locs.uPointer, s.smoothX, s.smoothY);
        gl.uniform1f(locs.uTime, (now - startTime) * 0.001);
        gl.uniform1f(locs.uIntensity, s.foil.intensity);
        gl.uniform1f(locs.uGlimmerDensity, s.foil.glimmerDensity);
        gl.uniform1f(locs.uBrushedGrain, s.foil.brushedGrain);
        gl.uniform1f(locs.uPreset, presetIdx);
        gl.uniform1f(locs.uGrade, gradeIdx);
        gl.uniform1f(locs.uSeed, s.foil.seed ?? 0.3);
        gl.uniform1f(locs.uAudioEnergy, s.audioEnergy);
        gl.uniform1f(locs.uRevealFlash, s.revealFlash);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);

      return () => {
        cancelAnimationFrame(rafId);
        gl.deleteTexture(texture);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        glRef.current = null;
        textureRef.current = null;
      };
    }, []);

    useEffect(() => {
      let active = true;
      setImgLoaded(false);
      stateRef.current.hasTexture = false;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        if (!active) return;
        const gl = glRef.current;
        const texture = textureRef.current;
        if (gl && texture) {
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          stateRef.current.imageAspect = img.naturalWidth / Math.max(img.naturalHeight, 1);
          stateRef.current.hasTexture = true;
        }
        setImgLoaded(true);
      };
      img.src = imageUrl;

      return () => {
        active = false;
      };
    }, [imageUrl]);

    if (webglFailed) {
      const sheenX = 50 + pointerX * 32;
      const sheenY = 50 + pointerY * 32;
      const gradeMeta = GRADE_META[foil.grade];
      return (
        <div className={`relative w-full h-full overflow-hidden bg-[#0b0c0f] ${className}`}>
          <img
            src={imageUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-150"
            style={{
              opacity: Math.min(0.85, 0.42 * foil.intensity),
              background: `radial-gradient(circle at ${sheenX}% ${sheenY}%, ${gradeMeta.accentHex} 0%, ${gradeMeta.glowRgba} 40%, transparent 72%)`,
            }}
          />
        </div>
      );
    }

    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#0b0c0f] ${className}`}>
        <canvas ref={canvasRef} aria-label={alt} role="img" className="block w-full h-full" />
        {!imgLoaded && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center">
            <span className="text-xs font-mono tracking-widest text-zinc-500">LOADING FOIL</span>
          </div>
        )}
      </div>
    );
  }
);

SilverFoilCanvas.displayName = 'SilverFoilCanvas';
