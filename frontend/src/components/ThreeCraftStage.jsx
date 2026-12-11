import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Luminous Pearl-Ivory & Emerald 3D WebGL Stage (Zoho Enterprise Aesthetic)
 * - Soft daylight studio rippling silk wave
 * - Fluted pearl shell opening smoothly in 3D
 * - Textured 3D embroidered eco-bag rising gently with crisp lighting
 */
export default function ThreeCraftStage({ progressRef }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf4f7f6, 0.04);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.25, 7.6);

    // Bright, pleasant studio lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.2);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x14b8a6, 2.0, 20);
    rimLight.position.set(-4.5, 2.5, -2.5);
    scene.add(rimLight);

    const coreGlow = new THREE.PointLight(0xfbbf24, 1.6, 12);
    coreGlow.position.set(0, 0.6, 1.2);
    scene.add(coreGlow);

    // 1. Silky Pearl-Teal Rippling Wave Surface
    const waveGeo = new THREE.PlaneGeometry(28, 28, 80, 80);
    waveGeo.rotateX(-Math.PI / 2);
    const waveBaseY = new Float32Array(waveGeo.attributes.position.count);
    for (let i = 0; i < waveGeo.attributes.position.count; i++) {
      waveBaseY[i] = waveGeo.attributes.position.getY(i);
    }

    const waveMat = new THREE.MeshStandardMaterial({
      color: 0xe6f4f1,
      roughness: 0.25,
      metalness: 0.15,
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.y = -1.65;
    scene.add(waveMesh);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x0f766e,
      wireframe: true,
      transparent: true,
      opacity: 0.06,
    });
    const waveWire = new THREE.Mesh(waveGeo, wireMat);
    waveWire.position.y = -1.63;
    scene.add(waveWire);

    // 2. Sculpted 3D Fluted Pearl Shell
    const vaultGroup = new THREE.Group();
    vaultGroup.position.set(0, -0.35, 0);
    scene.add(vaultGroup);

    const buildFlutedShell = (isTop) => {
      const group = new THREE.Group();
      const shellGeo = new THREE.SphereGeometry(2.05, 44, 26, 0, Math.PI, 0, Math.PI * 0.52);
      const pos = shellGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const angle = Math.atan2(x, z);
        const flute = Math.sin(angle * 16) * 0.075;
        const rScale = 1 + flute;
        pos.setXYZ(i, x * rScale, y * 0.55, z * rScale);
      }
      shellGeo.computeVertexNormals();

      const shellMat = new THREE.MeshStandardMaterial({
        color: isTop ? 0xffffff : 0xf1f5f9,
        roughness: 0.35,
        metalness: 0.08,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(shellGeo, shellMat);
      if (isTop) {
        mesh.rotation.x = Math.PI;
        mesh.position.z = 0.05;
      } else {
        mesh.rotation.x = Math.PI * 0.5;
        mesh.position.y = -0.35;
      }
      group.add(mesh);

      const rimGeo = new THREE.TorusGeometry(2.02, 0.03, 12, 64, Math.PI);
      const rimMat = new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.3,
        metalness: 0.5,
      });
      const rim = new THREE.Mesh(rimGeo, rimMat);
      if (isTop) {
        rim.rotation.x = Math.PI * 0.5;
      } else {
        rim.rotation.x = -Math.PI * 0.5;
        rim.position.y = -0.35;
      }
      group.add(rim);

      return group;
    };

    const bottomShell = buildFlutedShell(false);
    const topHinge = new THREE.Group();
    topHinge.position.set(0, -0.35, -1.85);
    const topShell = buildFlutedShell(true);
    topShell.position.set(0, 0.35, 1.85);
    topHinge.add(topShell);

    vaultGroup.add(bottomShell);
    vaultGroup.add(topHinge);

    // 3. 3D Textured Eco-Bag Rising Inside the Shell
    const loader = new THREE.TextureLoader();
    const frontTex = loader.load('/products/embroidered-bag.jpg');
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.repeat.set(0.42, 0.45);
    frontTex.offset.set(0.29, 0.14);

    const juteTex = loader.load('/products/jute-shopping-bag.jpg');
    juteTex.colorSpace = THREE.SRGBColorSpace;
    juteTex.repeat.set(0.45, 0.48);
    juteTex.offset.set(0.28, 0.14);

    const bagGroup = new THREE.Group();
    bagGroup.position.set(0, -0.3, 0);
    scene.add(bagGroup);

    const bodyGeo = new THREE.BoxGeometry(1.45, 1.55, 0.55, 8, 8, 4);
    const bPos = bodyGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const bx = bPos.getX(i);
      const by = bPos.getY(i);
      const bz = bPos.getZ(i);
      const taper = 1 + (by / 1.55) * 0.08;
      const belly = (1 - Math.abs(bx / 0.75) * 0.35) * 0.06;
      bPos.setXYZ(i, bx * taper, by, bz + (bz > 0 ? belly : -belly));
    }
    bodyGeo.computeVertexNormals();

    const sideMat = new THREE.MeshStandardMaterial({ map: juteTex, roughness: 0.68, metalness: 0.04 });
    const faceMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.48, metalness: 0.08 });
    const bagMesh = new THREE.Mesh(bodyGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
    bagGroup.add(bagMesh);

    const handleGeo = new THREE.TorusGeometry(0.42, 0.055, 14, 36, Math.PI);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.55 });
    const handleFront = new THREE.Mesh(handleGeo, handleMat);
    handleFront.position.set(0, 0.75, 0.16);
    const handleBack = new THREE.Mesh(handleGeo, handleMat);
    handleBack.position.set(0, 0.75, -0.16);
    bagGroup.add(handleFront);
    bagGroup.add(handleBack);

    const tagGeo = new THREE.BoxGeometry(0.24, 0.36, 0.02);
    const tagMat = new THREE.MeshStandardMaterial({ color: 0xd9b675, roughness: 0.65 });
    const tagMesh = new THREE.Mesh(tagGeo, tagMat);
    tagMesh.position.set(0.42, 0.45, 0.34);
    tagMesh.rotation.z = -0.18;
    bagGroup.add(tagMesh);

    // 4. Floating Emerald & Amber Pearls
    const particleCount = 120;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 1] = Math.random() * 8 - 2.5;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
      pSpeeds[i] = 0.004 + Math.random() * 0.01;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x0f766e,
      size: 0.055,
      transparent: true,
      opacity: 0.35,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const scrollP = Math.max(0, Math.min(1, progressRef?.current ?? 0));

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      const wAttr = waveGeo.attributes.position;
      for (let i = 0; i < wAttr.count; i++) {
        const vx = wAttr.getX(i);
        const vz = wAttr.getZ(i);
        const distPointer = Math.hypot(vx - pointer.x * 3, vz - pointer.y * 3);
        const ripple =
          Math.sin(vx * 0.75 + t * 1.4) * 0.14 +
          Math.cos(vz * 0.85 + t * 1.1) * 0.14 +
          Math.sin(distPointer * 1.8 - t * 3.0) * Math.exp(-distPointer * 0.35) * 0.16;
        wAttr.setY(i, waveBaseY[i] + ripple);
      }
      wAttr.needsUpdate = true;
      waveGeo.computeVertexNormals();

      const openFactor = Math.min(1, scrollP / 0.42);
      const easedOpen = 1 - Math.pow(1 - openFactor, 3);
      topHinge.rotation.x = -easedOpen * (Math.PI * 0.68);
      vaultGroup.rotation.y = pointer.x * 0.22 + Math.sin(t * 0.3) * 0.06;

      const diveFactor = Math.max(0, (scrollP - 0.52) / 0.48);
      vaultGroup.position.y = -0.35 - diveFactor * 2.4;

      const riseFactor = Math.min(1, Math.max(0, (scrollP - 0.12) / 0.45));
      bagGroup.position.y = -0.55 + riseFactor * 0.95 + Math.sin(t * 1.5) * 0.06;
      bagGroup.scale.setScalar(0.55 + riseFactor * 0.65);
      bagGroup.rotation.y = scrollP * Math.PI * 2.1 + pointer.x * 0.45 + t * 0.18;
      bagGroup.rotation.x = pointer.y * 0.18 + Math.sin(t * 0.8) * 0.05;

      camera.position.x = pointer.x * 0.45;
      camera.position.y = 1.25 - diveFactor * 0.55 - pointer.y * 0.25;
      camera.position.z = 7.6 - scrollP * 2.1;
      camera.lookAt(0, bagGroup.position.y * 0.4, 0);

      const pAttr = pGeo.attributes.position;
      for (let i = 0; i < particleCount; i++) {
        let py = pAttr.getY(i) + pSpeeds[i] * (1 + scrollP * 2.2);
        if (py > 5.5) py = -2.5;
        pAttr.setY(i, py);
      }
      pAttr.needsUpdate = true;
      particles.rotation.y = t * 0.04;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      waveGeo.dispose();
      waveMat.dispose();
      wireMat.dispose();
      bodyGeo.dispose();
      handleGeo.dispose();
      tagGeo.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef]);

  return <div ref={mountRef} className="h-full w-full" />;
}
