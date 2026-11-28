import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { 
  RotateCw, 
  Pause, 
  Play, 
  Eye, 
  MapPin, 
  Wind, 
  Layers, 
  Activity, 
  AlertTriangle,
  Sparkles,
  Info
} from 'lucide-react';
import { getAQIInfoByStandard, resolveActiveAQI } from '../../utils/aqiUtils';

// Sensor beacon locations within the procedural city
const SENSOR_NODES = [
  { id: 'node-central', name: 'Metro Center Plaza', x: 0, z: 0, type: 'Urban Transit Hub', elevation: 12 },
  { id: 'node-green', name: 'Botanical Eco-Park', x: -6, z: 4, type: 'Green Buffer Zone', elevation: 4 },
  { id: 'node-tech', name: 'Innovation District', x: 5, z: -5, type: 'Commercial Sector', elevation: 16 },
  { id: 'node-north', name: 'Northern Arterial Corridor', x: -4, z: -6, type: 'Traffic Monitoring', elevation: 8 }
];

export default function City3DExperience({ 
  liveData, 
  aqiStandard = 'IN', 
  selectedCity 
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  
  // Interactive Controls State
  const [isRotating, setIsRotating] = useState(true);
  const [activeZone, setActiveZone] = useState(SENSOR_NODES[0]);
  const [viewMode2D, setViewMode2D] = useState(false);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [hazeDescription, setHazeDescription] = useState('Clear atmosphere');

  // Extract real AQI value via unified resolver
  const resolved = resolveActiveAQI(liveData, aqiStandard);
  const currentAQI = resolved.value;
  const aqiCategory = resolved.category;
  const aqiInfo = resolved.info;
  const prominent = resolved.prominent;

  // Determine atmospheric haze color & density based strictly on real AQI severity
  const getAtmosphericHazeConfig = useCallback((aqi, severity) => {
    if (aqi === null || aqi === undefined || severity === -1) {
      return {
        fogColor: 0xCBD5E1,
        fogDensity: 0.025,
        ambientColor: 0xE2E8F0,
        lightIntensity: 1.2,
        particleColor: 0x94A3B8,
        description: 'Atmospheric telemetry unavailable — base urban geometry'
      };
    }
    if (severity === 0) {
      return {
        fogColor: 0xDDF7EF, // soft mint
        fogDensity: 0.012,
        ambientColor: 0xF0FDFB,
        lightIntensity: 1.6,
        particleColor: 0x0D9F8C,
        description: 'Clean air • High optical visibility • Minimal particulate scatter'
      };
    }
    if (severity === 1) {
      return {
        fogColor: 0xE2F1EC,
        fogDensity: 0.020,
        ambientColor: 0xEDF8F5,
        lightIntensity: 1.4,
        particleColor: 0x0D9F8C,
        description: 'Satisfactory • Slight atmospheric moisture & ambient haze'
      };
    }
    if (severity === 2) {
      return {
        fogColor: 0xF3E8D2, // warm amber haze
        fogDensity: 0.035,
        ambientColor: 0xFAF3E0,
        lightIntensity: 1.1,
        particleColor: 0xD97706,
        description: 'Moderate particulate haze • Scattering visible on horizon'
      };
    }
    if (severity === 3) {
      return {
        fogColor: 0xEAD2C2, // orange-tinted smog
        fogDensity: 0.052,
        ambientColor: 0xF2DDD0,
        lightIntensity: 0.9,
        particleColor: 0xEA580C,
        description: 'Poor air quality • Noticeable urban smog & optical obstruction'
      };
    }
    if (severity === 4) {
      return {
        fogColor: 0xD8B8B5, // reddish smog layer
        fogDensity: 0.072,
        ambientColor: 0xDDBEBB,
        lightIntensity: 0.75,
        particleColor: 0xDC2626,
        description: 'Very poor • Dense particulate inversion blanket over urban canopy'
      };
    }
    return {
      fogColor: 0x9E7579, // severe deep haze
      fogDensity: 0.095,
      ambientColor: 0xAA7F84,
      lightIntensity: 0.6,
      particleColor: 0x881337,
      description: 'Severe hazardous smog • Extreme atmospheric opacity & particulate density'
    };
  }, []);

  // Three.js Lifecycle
  useEffect(() => {
    if (viewMode2D) return;

    const container = containerRef.current;
    if (!container) return;

    // Check WebGL availability
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) {
        setWebGLSupported(false);
        setViewMode2D(true);
        return;
      }
    } catch (e) {
      setWebGLSupported(false);
      setViewMode2D(true);
      return;
    }

    const width = container.clientWidth;
    const height = container.clientHeight || 420;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(18, 16, 22);
    camera.lookAt(0, 2, 0);

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 3. Dynamic Atmospheric Haze based on real AQI severity
    const hazeConfig = getAtmosphericHazeConfig(currentAQI, resolved.severity);
    setHazeDescription(hazeConfig.description);
    scene.fog = new THREE.FogExp2(hazeConfig.fogColor, hazeConfig.fogDensity);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(hazeConfig.ambientColor, hazeConfig.lightIntensity);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xFFFFFF, 1.4);
    sunLight.position.set(15, 25, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 60;
    sunLight.shadow.camera.left = -15;
    sunLight.shadow.camera.right = 15;
    sunLight.shadow.camera.top = 15;
    sunLight.shadow.camera.bottom = -15;
    scene.add(sunLight);

    const tealAccentLight = new THREE.PointLight(0x0D9F8C, 1.5, 30);
    tealAccentLight.position.set(0, 8, 0);
    scene.add(tealAccentLight);

    // 5. Ground & Road Grid
    const groundGeo = new THREE.PlaneGeometry(38, 38);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0B1925,
      roughness: 0.85,
      metalness: 0.1
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Roads & Transit Grid
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x172B3A, roughness: 0.7 });
    const transitGlowMat = new THREE.MeshBasicMaterial({ color: 0x0D9F8C });

    // Cross roads
    const roadX = new THREE.Mesh(new THREE.PlaneGeometry(36, 1.8), roadMat);
    roadX.rotation.x = -Math.PI / 2;
    roadX.position.y = 0.02;
    scene.add(roadX);

    const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 36), roadMat);
    roadZ.rotation.x = -Math.PI / 2;
    roadZ.position.y = 0.02;
    scene.add(roadZ);

    // Glowing Eco-Mobility Transit Arteries
    const transitLine1 = new THREE.Mesh(new THREE.PlaneGeometry(36, 0.15), transitGlowMat);
    transitLine1.rotation.x = -Math.PI / 2;
    transitLine1.position.set(0, 0.03, 0.4);
    scene.add(transitLine1);

    const transitLine2 = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 36), transitGlowMat);
    transitLine2.rotation.x = -Math.PI / 2;
    transitLine2.position.set(0.4, 0.03, 0);
    scene.add(transitLine2);

    // 6. Procedural Buildings Group
    const cityGroup = new THREE.Group();
    scene.add(cityGroup);

    // Varied building materials
    const buildingMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x1E3A52, roughness: 0.3, metalness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0x2A4B67, roughness: 0.2, metalness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x142838, roughness: 0.5, metalness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: 0x0F2231, roughness: 0.4, metalness: 0.5 })
    ];

    const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xDDF7EF });
    const parkGreenMat = new THREE.MeshStandardMaterial({ color: 0x0A8272, roughness: 0.9 });

    // Generate grid of architectural blocks
    const gridSize = 5;
    const spacing = 3.2;
    const offset = ((gridSize - 1) * spacing) / 2;

    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        // Skip central roads
        const xPos = i * spacing - offset;
        const zPos = j * spacing - offset;

        // Skip exact road center
        if (Math.abs(xPos) < 1.4 || Math.abs(zPos) < 1.4) continue;

        // Create Eco-Park in one sector
        if (i === 1 && j === 4) {
          const parkMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 2.4), parkGreenMat);
          parkMesh.position.set(xPos, 0.1, zPos);
          parkMesh.receiveShadow = true;
          cityGroup.add(parkMesh);

          // Trees
          for (let t = 0; t < 5; t++) {
            const treeCone = new THREE.Mesh(
              new THREE.ConeGeometry(0.35, 0.8, 6),
              new THREE.MeshStandardMaterial({ color: 0x059669 })
            );
            treeCone.position.set(xPos + (Math.random() - 0.5) * 1.6, 0.5, zPos + (Math.random() - 0.5) * 1.6);
            cityGroup.add(treeCone);
          }
          continue;
        }

        // Procedural height based on distance from center
        const distFromCenter = Math.sqrt(xPos * xPos + zPos * zPos);
        const baseHeight = Math.max(1.5, (12 - distFromCenter * 1.2) + Math.sin(i * 3 + j * 5) * 2.5);
        const width = 1.6 + (Math.sin(i * 7 + j) * 0.4);
        const depth = 1.6 + (Math.cos(i + j * 3) * 0.4);

        const bMat = buildingMaterials[(i + j) % buildingMaterials.length];
        const buildingGeo = new THREE.BoxGeometry(width, baseHeight, depth);
        const building = new THREE.Mesh(buildingGeo, bMat);
        building.position.set(xPos, baseHeight / 2, zPos);
        building.castShadow = true;
        building.receiveShadow = true;
        cityGroup.add(building);

        // Rooftop antenna or accent for taller buildings
        if (baseHeight > 7) {
          const antennaGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6);
          const antenna = new THREE.Mesh(antennaGeo, windowGlowMat);
          antenna.position.set(xPos, baseHeight + 0.9, zPos);
          cityGroup.add(antenna);
        }
      }
    }

    // 7. Interactive Sensor Beacons
    const beaconGroup = new THREE.Group();
    scene.add(beaconGroup);

    const beaconMeshes = [];
    SENSOR_NODES.forEach((node) => {
      const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, node.elevation, 8);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x3CCDB4 });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(node.x, node.elevation / 2, node.z);
      beaconGroup.add(pole);

      // Glowing pulsing beacon orb
      const orbGeo = new THREE.SphereGeometry(0.45, 16, 16);
      const orbMat = new THREE.MeshBasicMaterial({ color: 0x0D9F8C });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(node.x, node.elevation + 0.3, node.z);
      orb.userData = { nodeData: node };
      beaconGroup.add(orb);
      beaconMeshes.push(orb);

      // Pulse ring
      const ringGeo = new THREE.RingGeometry(0.3, 0.6, 24);
      const ringMat = new THREE.MeshBasicMaterial({ 
        color: 0xDDF7EF, 
        side: THREE.DoubleSide, 
        transparent: true, 
        opacity: 0.6 
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(node.x, node.elevation + 0.35, node.z);
      beaconGroup.add(ring);
    });

    // 8. Atmospheric Floating Particles
    const particleCount = 180;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);

    for (let p = 0; p < particleCount * 3; p += 3) {
      particlePositions[p] = (Math.random() - 0.5) * 32;
      particlePositions[p + 1] = Math.random() * 14 + 0.5;
      particlePositions[p + 2] = (Math.random() - 0.5) * 32;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const particleMat = new THREE.PointsMaterial({
      color: hazeConfig.particleColor,
      size: 0.18,
      transparent: true,
      opacity: 0.55
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 9. Interactive Drag / Orbit State
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let angleHorizontal = Math.PI / 4;
    let angleVertical = 0.55;
    const radius = 28;

    const updateCameraPosition = () => {
      camera.position.x = radius * Math.cos(angleVertical) * Math.sin(angleHorizontal);
      camera.position.y = radius * Math.sin(angleVertical);
      camera.position.z = radius * Math.cos(angleVertical) * Math.cos(angleHorizontal);
      camera.lookAt(0, 2.5, 0);
    };

    const handlePointerDown = (e) => {
      isDragging = true;
      prevMouseX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
      prevMouseY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
    };

    const handlePointerMove = (e) => {
      if (!isDragging) return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
      const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

      const deltaX = clientX - prevMouseX;
      const deltaY = clientY - prevMouseY;

      angleHorizontal -= deltaX * 0.007;
      angleVertical = Math.max(0.15, Math.min(1.2, angleVertical + deltaY * 0.007));

      prevMouseX = clientX;
      prevMouseY = clientY;
      updateCameraPosition();
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousedown', handlePointerDown);
    domElement.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);

    domElement.addEventListener('touchstart', handlePointerDown, { passive: true });
    domElement.addEventListener('touchmove', handlePointerMove, { passive: true });
    window.addEventListener('touchend', handlePointerUp);

    // Raycaster for clicking sensor beacons
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleCanvasClick = (e) => {
      const rect = domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(beaconMeshes);
      if (intersects.length > 0) {
        const clickedData = intersects[0].object.userData.nodeData;
        if (clickedData) {
          setActiveZone(clickedData);
        }
      }
    };
    domElement.addEventListener('click', handleCanvasClick);

    // 10. Animation Loop
    let animationFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Gentle auto-rotation when user is not manually dragging and isRotating is enabled
      if (isRotating && !isDragging) {
        angleHorizontal += 0.002;
        updateCameraPosition();
      }

      // Gentle drift for atmospheric particles
      const positions = particleGeo.attributes.position.array;
      for (let i = 1; i < positions.length; i += 3) {
        positions[i] -= 0.015;
        if (positions[i] < 0.2) positions[i] = 14;
      }
      particleGeo.attributes.position.needsUpdate = true;

      // Pulse sensor rings
      beaconGroup.children.forEach((child, idx) => {
        if (child.geometry instanceof THREE.RingGeometry) {
          const s = 1 + Math.sin(elapsedTime * 3 + idx) * 0.2;
          child.scale.set(s, s, s);
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    // 11. Handle Resize
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight || 420;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchend', handlePointerUp);
      domElement.removeEventListener('mousedown', handlePointerDown);
      domElement.removeEventListener('mousemove', handlePointerMove);
      domElement.removeEventListener('touchstart', handlePointerDown);
      domElement.removeEventListener('touchmove', handlePointerMove);
      domElement.removeEventListener('click', handleCanvasClick);
      renderer.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    };
  }, [viewMode2D, isRotating, currentAQI, resolved.severity, getAtmosphericHazeConfig]);

  return (
    <div 
      className="relative w-full rounded-3xl overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 border border-navy-700/60 shadow-glass text-white"
      role="region"
      aria-label={`3D Miniature City Atmospheric Simulation for ${selectedCity?.name || 'City'}. Current AQI is ${currentAQI ?? 'unavailable'} (${aqiCategory}). ${hazeDescription}`}
    >
      {/* Accessible screen-reader text summary */}
      <div className="sr-only">
        Atmospheric simulation for {selectedCity?.name}. Live Air Quality Index is {currentAQI} ({aqiCategory}). 
        Prominent pollutant: {prominent}. Environmental conditions: {hazeDescription}.
      </div>
      
      {/* Top Overlay Header */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="flex items-center space-x-2 bg-navy-950/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 pointer-events-auto">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-xs font-semibold tracking-wide text-slate-200">
            Miniature 3D City • {selectedCity?.name || 'Urban Grid'}
          </span>
          <span className="text-slate-400">|</span>
          <span className="text-xs font-mono text-teal-300">
            {currentAQI !== null ? `${aqiStandard} ${currentAQI} (${aqiCategory})` : 'Telemetry Standby'}
          </span>
        </div>

        {/* View Controls Pill */}
        <div className="flex items-center space-x-1.5 bg-navy-950/70 backdrop-blur-md p-1 rounded-full border border-white/10 pointer-events-auto text-xs">
          <button
            onClick={() => setIsRotating(!isRotating)}
            className={`p-1.5 rounded-full transition-colors ${isRotating ? 'bg-teal-500/20 text-teal-300' : 'text-slate-400 hover:text-white'}`}
            title={isRotating ? 'Pause ambient rotation' : 'Resume ambient rotation'}
            aria-label={isRotating ? 'Pause camera rotation' : 'Play camera rotation'}
          >
            {isRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setViewMode2D(!viewMode2D)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${viewMode2D ? 'bg-teal-500 text-white' : 'text-slate-300 hover:text-white'}`}
            title="Toggle between Interactive 3D and 2D Schematic"
          >
            {viewMode2D ? 'Switch to 3D' : '2D Fallback'}
          </button>
        </div>
      </div>

      {/* Main Visualizer Area */}
      {viewMode2D || !webGLSupported ? (
        // 2D High-Performance Schematic Fallback
        <div className="relative w-full h-[400px] sm:h-[460px] flex flex-col items-center justify-center p-6 bg-gradient-to-b from-navy-900 via-navy-800 to-navy-950">
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Concentric atmospheric density rings */}
            <div className={`absolute inset-0 rounded-full border-2 border-dashed ${currentAQI > 200 ? 'border-orange-500/40 animate-spin-slow' : 'border-teal-500/30 animate-pulse'}`} />
            <div className="absolute inset-6 rounded-full border border-white/10 bg-navy-900/80 backdrop-blur-md" />
            <div className="relative z-10 text-center space-y-1">
              <span className="text-3xl font-extrabold tracking-tight text-white font-mono">
                {currentAQI ?? '—'}
              </span>
              <p className="text-xs uppercase tracking-wider font-semibold text-teal-300">
                {aqiCategory}
              </p>
              <p className="text-xs text-slate-400">
                Primary: {prominent}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-300 mt-4 text-center max-w-sm">
            2D Low-Power View: Atmospheric haze rendered schematically based on verified Copernicus CAMS telemetry.
          </p>
        </div>
      ) : (
        // 3D Canvas
        <div 
          ref={containerRef} 
          className="relative w-full h-[420px] sm:h-[480px] cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>
      )}

      {/* Bottom Ambient Info Bar */}
      <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-navy-950/80 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 text-xs">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center flex-shrink-0">
            <Wind className="w-3.5 h-3.5" />
          </div>
          <div className="truncate">
            <span className="text-slate-400 text-xs block">Atmospheric Optical Haze Simulation</span>
            <span className="font-medium text-slate-200 truncate">{hazeDescription}</span>
          </div>
        </div>

        {/* Selected Sensor Node Indicator */}
        <div className="flex items-center space-x-2 flex-shrink-0 self-end sm:self-center">
          <span className="text-xs text-slate-400">Inspecting:</span>
          <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-teal-300 font-semibold text-xs border border-white/10">
            {activeZone.name}
          </span>
        </div>
      </div>

    </div>
  );
}
