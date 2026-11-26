import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Outfit } from "@/pages/Home";

type Gender = "Male" | "Female" | "Other / Prefer not to say";
type Props = {
  outfit: Outfit;
  gender: Gender;
  rotate: number;
  zoom: number;
  skin: number;
  mini?: boolean;
};

const HUMAN_GLB = "/manus-storage/mpfb_0b7c4989.glb";
const AVAILABLE_HUMAN_ASSETS: Record<Gender, string> = {
  Female: "/female-human.glb",
  Male: "/male-human.glb",
  "Other / Prefer not to say": HUMAN_GLB,
};

const SKIN_TONES = ["#f3c4a7", "#d99b77", "#bc7659", "#8e5544", "#6b3c35"];

const gltfLoader = new GLTFLoader();
const humanCache = new Map<string, Promise<THREE.Group>>();

function resolveHumanAsset(gender: Gender) {
  const url = AVAILABLE_HUMAN_ASSETS[gender] ?? HUMAN_GLB;
  const isFallback = url === HUMAN_GLB;
  return { url, fallback: isFallback };
}

function loadHumanAsset(url: string) {
  const cached = humanCache.get(url);
  if (cached) return cached;
  const request = new Promise<THREE.Group>((resolve, reject) => {
    gltfLoader.load(
      url,
      gltf => resolve(gltf.scene),
      undefined,
      err => {
        humanCache.delete(url);
        reject(err);
      }
    );
  });
  humanCache.set(url, request);
  return request;
}

function cloneMaterial(material: THREE.Material) {
  const cloned = material.clone();
  if ("color" in cloned && cloned.color instanceof THREE.Color)
    cloned.color = cloned.color.clone();
  return cloned;
}

function getMaterials(mesh: THREE.Mesh) {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function ensureGarmentVisibility(object: THREE.Object3D | null | undefined, renderOrder: number) {
  if (!object) return;
  object.visible = true;
  object.renderOrder = renderOrder;
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    child.visible = true;
    child.renderOrder = renderOrder;
    getMaterials(child).forEach(material => {
      material.transparent = false;
      material.opacity = 1;
      material.depthWrite = true;
      material.depthTest = true;
      material.needsUpdate = true;
    });
  });
}

export default function ThreadView3D({
  outfit,
  gender,
  rotate,
  zoom,
  skin,
  mini = false,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const clothingRef = useRef<THREE.Object3D | null>(null);
  const skinRefs = useRef<THREE.Mesh[]>([]);
  const skinBaseColors = useRef(new Map<THREE.Material, THREE.Color>());
  const targetRotation = useRef(THREE.MathUtils.degToRad(rotate));
  const baseFittedDistance = useRef(2.5);
  const targetZoom = useRef(zoom);

  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [assetNote, setAssetNote] = useState("");

  useEffect(() => {
    targetRotation.current = THREE.MathUtils.degToRad(rotate);
    if (controlsRef.current && modelRef.current) {
      const controls = controlsRef.current;
      const camera = controls.object;
      const distance = camera.position.distanceTo(controls.target);
      const desiredAzimuth = THREE.MathUtils.degToRad(rotate);
      const polar = controls.getPolarAngle();
      camera.position.x = controls.target.x + distance * Math.sin(polar) * Math.sin(desiredAzimuth);
      camera.position.z = controls.target.z + distance * Math.sin(polar) * Math.cos(desiredAzimuth);
      camera.lookAt(controls.target);
      controls.update();
    }
  }, [rotate]);

  useEffect(() => {
    targetZoom.current = Math.max(0.6, Math.min(1.6, zoom));
  }, [zoom]);

  function resolveColorHex(colorName?: string, defaultHex = "#4059a4"): string {
    if (!colorName) return defaultHex;
    if (colorName.startsWith("#")) return colorName;
    const name = colorName.toLowerCase();
    if (/black|dark|midnight/i.test(name)) return "#181820";
    if (/navy|indigo|blue/i.test(name)) return "#2a3a5e";
    if (/white|cloud|cream|light/i.test(name)) return "#e5e7eb";
    if (/rose|pink|dusty rose/i.test(name)) return "#b77485";
    if (/oxblood|burgundy|maroon/i.test(name)) return "#662233";
    if (/crimson|scarlet|red|rust/i.test(name)) return "#b91c1c";
    if (/beige|stone|khaki|sand/i.test(name)) return "#b8a88a";
    if (/brown|chocolate|tan|coffee/i.test(name)) return "#78350f";
    if (/charcoal|graphite|grey|gray/i.test(name)) return "#374151";
    if (/olive|green|forest|sage/i.test(name)) return "#3f5242";
    if (/teal|cyan|turquoise/i.test(name)) return "#0d9488";
    if (/purple|violet|lavender/i.test(name)) return "#7c3aed";
    if (/yellow|mustard|gold/i.test(name)) return "#d97706";
    if (/orange|coral|terracotta/i.test(name)) return "#ea580c";
    return defaultHex;
  }

  // Skin tone and outfit updates on the mounted GLB model
  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;

    // 1. Outfit color & texture updates
    const topMesh = model.getObjectByName("Wolf3D_Outfit_Top") as THREE.Mesh | undefined;
    if (topMesh && topMesh.material) {
      ensureGarmentVisibility(topMesh, 2);
      const topHex = resolveColorHex(outfit.topColor, "#4059a4");
      getMaterials(topMesh).forEach(mat => {
        if ("color" in mat && mat.color instanceof THREE.Color) {
          mat.color.set(topHex);
        }
      });
    }

    const bottomMesh = model.getObjectByName("Wolf3D_Outfit_Bottom") as THREE.Mesh | undefined;
    if (bottomMesh && bottomMesh.material) {
      ensureGarmentVisibility(bottomMesh, 1);
      const bottomHex = resolveColorHex(outfit.bottomColor, "#374151");
      getMaterials(bottomMesh).forEach(mat => {
        if ("color" in mat && mat.color instanceof THREE.Color) {
          mat.color.set(bottomHex);
        }
      });
    }

    const footwearMesh = model.getObjectByName("Wolf3D_Outfit_Footwear") as THREE.Mesh | undefined;
    if (footwearMesh && footwearMesh.material) {
      ensureGarmentVisibility(footwearMesh, 3);
      const shoesHex = resolveColorHex(outfit.accent, "#1e293b");
      getMaterials(footwearMesh).forEach(mat => {
        if ("color" in mat && mat.color instanceof THREE.Color) {
          mat.color.set(shoesHex);
        }
      });
    }

    // 2. Skin tone updates
    const tone = new THREE.Color(
      SKIN_TONES[Math.max(0, Math.min(SKIN_TONES.length - 1, skin))]
    );
    skinRefs.current.forEach(mesh =>
      getMaterials(mesh).forEach(material => {
        if (!("color" in material) || !(material.color instanceof THREE.Color))
          return;
        const base = skinBaseColors.current.get(material);
        if (base) {
          material.color.copy(base).lerp(tone, 0.82);
        } else {
          material.color.copy(tone);
        }
      })
    );

    // Update matrices & keep feet grounded on floor (y = 0)
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    if (box.min.y !== undefined && !isNaN(box.min.y)) {
      model.position.y = -box.min.y;
    }

    // Keep camera refitted properly
    if (controlsRef.current) {
      const targetY = (box.max.y - box.min.y) * 0.52;
      controlsRef.current.target.set(0, targetY, 0);
    }
  }, [outfit, skin, gender]);

  // Main Three.js Scene Setup, GLTF Load & OrbitControls lifecycle
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090b13");
    scene.fog = new THREE.Fog("#090b13", 8, 20);

    // 2. Perspective Camera
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 1.0, 2.8);

    // 3. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.className = "threadview-webgl-canvas";
    renderer.domElement.setAttribute(
      "aria-label",
      "Real GLB 3D fashion model viewer"
    );
    mount.appendChild(renderer.domElement);

    // 4. StyleSync OrbitControls Setup
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 1.2;
    controls.maxDistance = 5.5;
    controls.maxPolarAngle = Math.PI / 2 + 0.02; // Keeps view above floor
    controls.minPolarAngle = Math.PI / 6; // Prevents camera flipping top-down
    controls.target.set(0, 0.92, 0);
    controls.update();
    controlsRef.current = controls;

    // 5. High-end Studio Lighting
    const ambientLight = new THREE.AmbientLight("#ffffff", 1.2);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight("#fff5eb", 2.2);
    keyLight.position.set(2.5, 4.0, 3.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#e0e7ff", 0.8);
    fillLight.position.set(-2.5, 2.2, 1.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight("#dbeafe", 0.6);
    rimLight.position.set(0, 3.2, -2.5);
    scene.add(rimLight);

    // 6. Studio Floor Pedestal (Ground level y = 0)
    const floorGroup = new THREE.Group();
    scene.add(floorGroup);

    const shadowGeom = new THREE.CircleGeometry(0.85, 64);
    shadowGeom.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x070913,
      transparent: true,
      opacity: 0.55,
    });
    const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
    shadowMesh.position.set(0, 0.001, 0);
    floorGroup.add(shadowMesh);

    const ringGeom = new THREE.RingGeometry(0.8, 0.81, 64);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.3,
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.set(0, 0.002, 0);
    floorGroup.add(ringMesh);

    let disposed = false;
    const resolvedAsset = resolveHumanAsset(gender);
    setAssetNote(
      resolvedAsset.fallback
        ? `${gender} presentation · shared GLB asset`
        : `${gender} 3D GLB asset`
    );

    const handleModelLoad = (source: THREE.Group) => {
      if (disposed) return;
      const model = source.clone(true);
      model.name = "ThreadSensePersistentHuman";

      // StyleSync Bounding Box calculation & automatic scale fitting
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());

      const targetHeight = gender === "Female" ? 1.72 : 1.84;
      const currentHeight = size.y || 1.8;
      const baseScale = targetHeight / currentHeight;
      model.userData.baseScale = baseScale;
      model.scale.set(baseScale, baseScale, baseScale);

      // Re-calculate box after scaling to position model & ground feet
      box.setFromObject(model);
      const scaledCenter = box.getCenter(new THREE.Vector3());
      model.position.x = -scaledCenter.x;
      model.position.z = -scaledCenter.z;
      model.position.y = -box.min.y; // Places feet precisely on ground floor at y = 0
      model.userData.initialGroundY = -box.min.y;

      const skinMeshes: THREE.Mesh[] = [];
      model.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        object.castShadow = true;
        object.receiveShadow = true;

        const materials = getMaterials(object).map(material => {
          const next = cloneMaterial(material);
          if ("color" in next && next.color instanceof THREE.Color)
            skinBaseColors.current.set(next, next.color.clone());
          return next;
        });
        object.material = Array.isArray(object.material)
          ? materials
          : materials[0];

        if (
          /^Human$|high-poly|Wolf3D_Body|Wolf3D_Head|Wolf3D_Avatar|Head|Body/i.test(
            object.name
          )
        ) {
          skinMeshes.push(object);
        }
      });

      modelRef.current = model;
      ensureGarmentVisibility(
        model.getObjectByName("Wolf3D_Outfit_Top"),
        2
      );
      ensureGarmentVisibility(
        model.getObjectByName("Wolf3D_Outfit_Bottom"),
        1
      );
      ensureGarmentVisibility(
        model.getObjectByName("Wolf3D_Outfit_Footwear"),
        3
      );
      clothingRef.current =
        model.getObjectByName("Human.female_casualsuit01") ?? null;
      skinRefs.current = skinMeshes;
      scene.add(model);

      // StyleSync Camera Fitting
      const targetY = targetHeight * 0.52;
      controls.target.set(0, targetY, 0);

      const fovRadians = THREE.MathUtils.degToRad(camera.fov);
      const fittedDistance = Math.max(
        1.8,
        (targetHeight / (2 * Math.tan(fovRadians / 2))) * 0.92
      );
      baseFittedDistance.current = fittedDistance;

      const initDist = fittedDistance / Math.max(0.6, Math.min(1.6, zoom));
      camera.position.set(0, targetY + 0.1, initDist);
      controls.update();

      setStatus("ready");
    };

    loadHumanAsset(resolvedAsset.url)
      .then(handleModelLoad)
      .catch(() => {
        if (disposed) return;
        if (resolvedAsset.url !== HUMAN_GLB) {
          loadHumanAsset(HUMAN_GLB)
            .then(handleModelLoad)
            .catch(() => {
              if (!disposed) setStatus("error");
            });
        } else {
          setStatus("error");
        }
      });

    // Resize handler
    const resize = () => {
      if (!mount || !renderer) return;
      const width = mount.clientWidth || 400;
      const height = mount.clientHeight || 520;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    resize();
    window.addEventListener("resize", resize);

    // Animation & Render Loop
    let frameId = 0;
    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      controls.update();

      if (controls) {
        const targetDist =
          baseFittedDistance.current /
          Math.max(0.6, Math.min(1.6, targetZoom.current));
        const currentDist = camera.position.distanceTo(controls.target);
        if (Math.abs(currentDist - targetDist) > 0.01) {
          const factor = 1 + (targetDist / currentDist - 1) * 0.08;
          camera.position.x =
            controls.target.x + (camera.position.x - controls.target.x) * factor;
          camera.position.y =
            controls.target.y + (camera.position.y - controls.target.y) * factor;
          camera.position.z =
            controls.target.z + (camera.position.z - controls.target.z) * factor;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    // Clean Unmount Cleanup
    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);

      controls.dispose();
      controlsRef.current = null;
      modelRef.current = null;
      clothingRef.current = null;
      skinRefs.current = [];
      skinBaseColors.current.clear();

      renderer.dispose();
      renderer.forceContextLoss();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }

      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          getMaterials(object).forEach(material => material.dispose());
        }
      });
    };
  }, [gender]);

  return (
    <div
      ref={mountRef}
      className={`threadview-webgl ${mini ? "threadview-webgl--mini" : ""}`}
    >
      <div className={`asset-status asset-status--${status}`}>
        <span className="live-dot" />
        {status === "loading" && "Loading 3D human avatar…"}
        {status === "ready" &&
          `Real 3D GLB Human • Interactive 360° Studio • ${assetNote}`}
        {status === "error" &&
          "Human asset loading unavailable"}
      </div>
    </div>
  );
}
