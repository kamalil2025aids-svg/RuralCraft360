import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Subtle, ultra-pleasant light SaaS Three.js ambient wave & floating botanical particles
 * behind the clean Zoho-style ERP workspace.
 */
export default function ThreeAmbientBackdrop() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 80);
    camera.position.set(0, 2.2, 8);

    // Subtle soft teal & sky-blue wave mesh on light canvas
    const planeGeo = new THREE.PlaneGeometry(24, 18, 42, 32);
    planeGeo.rotateX(-Math.PI / 2.2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x0f766e,
      wireframe: true,
      transparent: true,
      opacity: 0.045,
    });
    const wavePlane = new THREE.Mesh(planeGeo, wireMat);
    wavePlane.position.y = -2.2;
    scene.add(wavePlane);

    const count = 65;
    const pGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = Math.random() * 8 - 2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x14b8a6,
      size: 0.055,
      transparent: true,
      opacity: 0.25,
    });
    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);

    const pointer = { x: 0, y: 0 };
    const onMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let raf;
    const clock = new THREE.Clock();

    const renderLoop = () => {
      raf = requestAnimationFrame(renderLoop);
      if (document.hidden) return;
      const t = clock.getElapsedTime();

      const attr = planeGeo.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const x = attr.getX(i);
        const z = attr.getZ(i);
        const y = Math.sin(x * 0.45 + t * 0.55) * 0.22 + Math.cos(z * 0.5 + t * 0.45) * 0.22;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;

      const pAttr = pGeo.attributes.position;
      for (let i = 0; i < count; i++) {
        let py = pAttr.getY(i) + 0.003;
        if (py > 5.5) py = -2.2;
        pAttr.setY(i, py);
      }
      pAttr.needsUpdate = true;

      camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.03;
      camera.position.y += (2.2 - pointer.y * 0.2 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    renderLoop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      planeGeo.dispose();
      wireMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 opacity-85"
    />
  );
}
