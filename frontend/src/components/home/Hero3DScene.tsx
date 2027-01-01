"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { api, Station } from "@/lib/api";

interface ProvinceFeature {
  name: string;
  polys: number[][][][];
}

interface CompactGeo {
  features: ProvinceFeature[];
}

// Vietnam bounding box (mainland + Hoàng Sa & Trường Sa archipelagos)
const MIN_LNG = 102.0;
const MAX_LNG = 117.9;
const MIN_LAT = 7.3;
const MAX_LAT = 23.5;
const COS_MID_LAT = 0.961; // cos(16 deg)

// Project (lng, lat) -> 3D world coords centered around (0, 0)
function project3D(lng: number, lat: number): [number, number] {
  const cx = 108.4; // Weight slightly toward mainland so Hoàng Sa & Trường Sa fit cleanly on the right
  const cy = (MIN_LAT + MAX_LAT) / 2;
  const scale = 0.39;
  return [(lng - cx) * COS_MID_LAT * scale, (lat - cy) * scale];
}

// Project (lng, lat) -> SVG coords in viewBox "0 0 500 560"
function projectSvg(lng: number, lat: number): [number, number] {
  const xNorm = ((lng - MIN_LNG) * COS_MID_LAT) / ((MAX_LNG - MIN_LNG) * COS_MID_LAT);
  const yNorm = (MAX_LAT - lat) / (MAX_LAT - MIN_LAT);
  return [+(18 + xNorm * 460).toFixed(1), +(18 + yNorm * 524).toFixed(1)];
}

const ARCHIPELAGOS = [
  { label: "Quần đảo Hoàng Sa", lng: 112.0, lat: 16.45 },
  { label: "Quần đảo Trường Sa", lng: 114.2, lat: 9.75 },
];

function StaticVietnamMap({
  provinces,
  stations,
}: {
  provinces: ProvinceFeature[];
  stations: Station[];
}) {
  const svgPaths = useMemo(() => {
    return provinces.map((p) => {
      const dParts: string[] = [];
      p.polys.forEach((poly) => {
        poly.forEach((ring) => {
          ring.forEach(([lng, lat], idx) => {
            const [x, y] = projectSvg(lng, lat);
            dParts.push(`${idx === 0 ? "M" : "L"}${x},${y}`);
          });
          dParts.push("Z");
        });
      });
      return { name: p.name, d: dParts.join(" ") };
    });
  }, [provinces]);

  const svgStations = useMemo(() => {
    return stations
      .filter(
        (s) =>
          s.lng >= MIN_LNG &&
          s.lng <= MAX_LNG &&
          s.lat >= MIN_LAT &&
          s.lat <= MAX_LAT
      )
      .slice(0, 350)
      .map((s) => {
        const [cx, cy] = projectSvg(s.lng, s.lat);
        return {
          id: s.id,
          cx,
          cy,
          isVgreen: s.sourceType === "VGREEN",
        };
      });
  }, [stations]);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/90 dark:from-slate-950 dark:via-emerald-950/85 dark:to-teal-950"
    >
      <div className="absolute right-[8%] top-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-emerald-400/20 dark:bg-emerald-500/20 blur-3xl" />
      <div className="absolute bottom-0 left-1/4 h-80 w-80 rounded-full bg-teal-300/20 dark:bg-teal-400/15 blur-3xl" />

      {svgPaths.length > 0 && (
        <svg
          viewBox="0 0 500 560"
          className="absolute right-2 sm:right-[6%] lg:right-[10%] xl:right-[14%] top-1/2 -translate-y-1/2 h-[96%] max-h-[780px] w-auto opacity-95"
          fill="none"
        >
          {/* 63 Provinces (including Hoàng Sa & Trường Sa) */}
          {svgPaths.map((p) => (
            <path
              key={p.name}
              d={p.d}
              className="fill-emerald-500/10 stroke-emerald-600/55 dark:fill-emerald-400/10 dark:stroke-emerald-400/55"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          ))}

          {/* Archipelago markers & labels */}
          {ARCHIPELAGOS.map((a) => {
            const [ax, ay] = projectSvg(a.lng, a.lat);
            return (
              <g key={a.label}>
                <circle
                  cx={ax}
                  cy={ay}
                  r="14"
                  className="fill-emerald-500/10 stroke-emerald-600/40 dark:stroke-emerald-400/40"
                  strokeDasharray="2 2"
                  strokeWidth="0.8"
                />
                <circle
                  cx={ax}
                  cy={ay}
                  r="2.2"
                  className="fill-emerald-600 dark:fill-emerald-300"
                />
                <text
                  x={ax}
                  y={ay + 24}
                  textAnchor="middle"
                  className="fill-emerald-800/80 dark:fill-emerald-300/85 text-[8.5px] font-semibold"
                >
                  {a.label}
                </text>
              </g>
            );
          })}

          {/* Real Charging Stations */}
          {svgStations.map((st) => (
            <circle
              key={st.id}
              cx={st.cx}
              cy={st.cy}
              r={st.isVgreen ? 2.1 : 2.5}
              className={
                st.isVgreen
                  ? "fill-sky-600 dark:fill-sky-400"
                  : "fill-emerald-600 dark:fill-emerald-300"
              }
              opacity="0.88"
            />
          ))}
        </svg>
      )}
    </div>
  );
}

export default function Hero3DScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [provinces, setProvinces] = useState<ProvinceFeature[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [webglReady, setWebglReady] = useState(false);

  // Load compact 63-province GeoJSON & live station sample
  useEffect(() => {
    let cancelled = false;
    fetch("/data/vn-provinces-compact.json")
      .then((r) => r.json())
      .then((d: CompactGeo) => {
        if (!cancelled && Array.isArray(d.features)) {
          setProvinces(d.features);
        }
      })
      .catch(() => {});

    api
      .listStationsViewport({
        minLat: MIN_LAT,
        maxLat: MAX_LAT,
        minLng: MIN_LNG,
        maxLng: MAX_LNG,
        limit: 420,
      })
      .then((list) => {
        if (!cancelled) setStations(list);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || provinces.length === 0) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.zIndex = "1";
    container.appendChild(renderer.domElement);

    const readyTimer = setTimeout(() => setWebglReady(true), 60);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, isMobile ? -0.05 : -0.3, isMobile ? 6.0 : 6.8);
    camera.lookAt(0, 0, 0);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(isMobile ? 0 : 1.25, isMobile ? 0.05 : 0, 0);
    rootGroup.rotation.x = -0.18;
    rootGroup.rotation.y = -0.12;
    scene.add(rootGroup);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // 1. Build 63-province boundary segments
    const lineVertices: number[] = [];
    provinces.forEach((p) => {
      p.polys.forEach((poly) => {
        poly.forEach((ring) => {
          for (let i = 0; i < ring.length - 1; i++) {
            const [x1, y1] = project3D(ring[i][0], ring[i][1]);
            const [x2, y2] = project3D(ring[i + 1][0], ring[i + 1][1]);
            lineVertices.push(x1, y1, 0, x2, y2, 0);
          }
        });
      });
    });

    const borderGeo = track(new THREE.BufferGeometry());
    borderGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(lineVertices, 3)
    );
    const borderMat = track(
      new THREE.LineBasicMaterial({
        color: 0x059669,
        transparent: true,
        opacity: 0.72,
      })
    );
    const borderLines = new THREE.LineSegments(borderGeo, borderMat);
    rootGroup.add(borderLines);

    // 2. Plot real station coordinates slightly above map plane
    const validStations = stations.filter(
      (s) =>
        s.lng >= MIN_LNG &&
        s.lng <= MAX_LNG &&
        s.lat >= MIN_LAT &&
        s.lat <= MAX_LAT
    );
    const stPositions = new Float32Array(validStations.length * 3);
    validStations.forEach((s, i) => {
      const [sx, sy] = project3D(s.lng, s.lat);
      stPositions[i * 3] = sx;
      stPositions[i * 3 + 1] = sy;
      stPositions[i * 3 + 2] = 0.06;
    });
    const stGeo = track(new THREE.BufferGeometry());
    stGeo.setAttribute("position", new THREE.BufferAttribute(stPositions, 3));
    const stMat = track(
      new THREE.PointsMaterial({
        color: 0x0284c7,
        size: isMobile ? 0.06 : 0.075,
        transparent: true,
        opacity: 0.9,
      })
    );
    const stPoints = new THREE.Points(stGeo, stMat);
    rootGroup.add(stPoints);

    // 3. Major city pulse rings (Hà Nội, Đà Nẵng, TP.HCM)
    const hubs: Array<[number, number]> = [
      [105.85, 21.03],
      [108.2, 16.05],
      [106.7, 10.78],
    ];
    const hubRings: THREE.Mesh[] = [];
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    hubs.forEach(([lng, lat]) => {
      const [hx, hy] = project3D(lng, lat);
      const rGeo = track(new THREE.RingGeometry(0.08, 0.12, 24));
      const mesh = new THREE.Mesh(rGeo, ringMat);
      mesh.position.set(hx, hy, 0.08);
      rootGroup.add(mesh);
      hubRings.push(mesh);
    });

    // Sync colors dynamically with Light / Dark theme
    const applyThemeColors = () => {
      const isDark = document.documentElement.classList.contains("dark");
      borderMat.color.setHex(isDark ? 0x34d399 : 0x059669);
      borderMat.opacity = isDark ? 0.65 : 0.72;
      stMat.color.setHex(isDark ? 0x38bdf8 : 0x0284c7);
      ringMat.color.setHex(isDark ? 0x6ee7b7 : 0x059669);
    };
    applyThemeColors();

    const themeObserver = new MutationObserver(applyThemeColors);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      const mobile = window.innerWidth < 768;
      rootGroup.position.set(mobile ? 0 : 1.25, mobile ? 0.05 : 0, 0);
      camera.position.set(0, mobile ? -0.05 : -0.3, mobile ? 6.0 : 6.8);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let isVisible = true;
    let isTabVisible = document.visibilityState === "visible";

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const onVisibility = () => {
      isTabVisible = document.visibilityState === "visible";
    };
    document.addEventListener("visibilitychange", onVisibility);

    let rafId = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible || !isTabVisible) return;

      const tSec = now * 0.001;
      const targetRotY = -0.12 + pointerX * 0.16;
      const targetRotX = -0.18 + pointerY * 0.1;
      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.05;

      hubRings.forEach((mesh, idx) => {
        const s = 1 + 0.35 * Math.sin(tSec * 2.4 + idx * 1.1);
        mesh.scale.set(s, s, 1);
      });

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      clearTimeout(readyTimer);
      cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [provinces, stations]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[350px] sm:h-[400px] md:absolute md:inset-0 md:h-auto overflow-hidden bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/90 dark:from-slate-950 dark:via-emerald-950/85 dark:to-teal-950"
    >
      {!webglReady && (
        <StaticVietnamMap provinces={provinces} stations={stations} />
      )}
    </div>
  );
}
