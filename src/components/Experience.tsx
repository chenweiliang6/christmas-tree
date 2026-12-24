
import React, { useContext } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, Stars, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import TreeSystem from './TreeSystem';
import CrystalOrnaments from './CrystalOrnaments';
import { TreeContext, TreeContextType } from '../types';

// 树的整体包围范围 (世界坐标，group 已下移 2)：
// 照片/树干底部约 -9.65，树冠顶部约 +6，树冠最宽半径约 6.3
const TREE_BOTTOM_Y = -9.65;
const TREE_TOP_Y = 6.0;
const TREE_HEIGHT = TREE_TOP_Y - TREE_BOTTOM_Y;
const TREE_HALF_WIDTH = 6.5;

// 画面留白比例：底部和左右留少量边距；顶部按标题栏实际占用高度动态计算，避免树尖被遮挡
const TOP_MARGIN_FALLBACK = 0.14;
const TOP_MARGIN_PADDING = 12; // 标题栏下沿再留一点空隙 (px)
const BOTTOM_MARGIN = 0.04;
const SIDE_MARGIN = 0.03;

// 相机前后轻微漂浮的幅度，取景距离要把这部分也留出来
const FLOAT_Z_AMPLITUDE = 1.5;
const CHAOS_Z = 22;

// 读取顶部标题栏底边占视口高度的比例
const getTopMargin = () => {
  const header = document.querySelector('main header');
  if (!header) return TOP_MARGIN_FALLBACK;
  const bottom = header.getBoundingClientRect().bottom + TOP_MARGIN_PADDING;
  return Math.min(Math.max(bottom / window.innerHeight, 0.05), 0.4);
};

const Rig = () => {
  const { state, zoomOffset } = useContext(TreeContext) as TreeContextType;
  useFrame((state3d) => {
    // Gentle floating camera movement
    const t = state3d.clock.getElapsedTime();
    const camera = state3d.camera as THREE.PerspectiveCamera;

    let fitZ = CHAOS_Z;
    let targetLookY = 0;

    if (state === 'FORMED') {
      // 按视口实际宽高比计算能完整装下整棵树的相机距离（垂直 / 水平取较远者）
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const tanH = tanV * camera.aspect;
      const topMargin = getTopMargin();

      const usableVertical = 1 - topMargin - BOTTOM_MARGIN;
      const usableHorizontal = 1 - SIDE_MARGIN * 2;

      const fitVertical = TREE_HEIGHT / 2 / usableVertical / tanV;
      const fitHorizontal = TREE_HALF_WIDTH / usableHorizontal / tanH;

      const framingZ = Math.max(fitVertical, fitHorizontal);
      fitZ = framingZ + FLOAT_Z_AMPLITUDE;

      // 把树放在「标题栏下沿 ~ 底部留白」这段可用区域的中心
      // 垂直方向占满时，树顶正好落在标题栏下沿；水平方向占满时，树在可用区域内居中
      const halfHeightAtZ = framingZ * tanV;
      const centerY = (TREE_TOP_Y + TREE_BOTTOM_Y) / 2;
      targetLookY = centerY + halfHeightAtZ * (topMargin - BOTTOM_MARGIN);
    }

    const targetZ = Math.max(5, Math.min(fitZ + zoomOffset, 50));

    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ + Math.sin(t * 0.2) * FLOAT_Z_AMPLITUDE, 0.02);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetLookY + Math.cos(t * 0.2) * 0.6, 0.02);
    camera.lookAt(0, targetLookY, 0);
  });
  return null;
};

const Experience: React.FC = () => {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0, 18], fov: 45, near: 0.1, far: 100 }}
      gl={{
        antialias: false,
        alpha: true, // 启用透明度
        toneMapping: THREE.ReinhardToneMapping,
        toneMappingExposure: 1.5,
        stencil: false,
        depth: true
      }}
    >
      {/* 移除背景色，让摄像头背景可见 */}

      {/* Cinematic Lighting */}
      <ambientLight intensity={0.4} color="#001133" />
      <spotLight
        position={[10, 20, 10]}
        angle={0.5}
        penumbra={1}
        intensity={8}
        color="#fff0dd"
        castShadow
      />
      <pointLight position={[-10, -5, -10]} intensity={3} color="#004225" />
      <pointLight position={[0, 0, 0]} intensity={1} color="#ffaa00" distance={10} />

      {/* Environment */}
      <Stars radius={50} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />

      {/* 多层次闪光星星 - 模拟真实夜空中部分星星闪烁 */}
      {/* 慢速闪烁的金色星星 */}
      <Sparkles count={300} scale={25} size={4} speed={0.3} opacity={0.6} color="#ffd700" />
      <Sparkles count={200} scale={30} size={3} speed={0.2} opacity={0.4} color="#ffffcc" />

      {/* 中速闪烁的白色/银色星星 */}
      <Sparkles count={250} scale={20} size={2.5} speed={0.5} opacity={0.5} color="#ffffff" />
      <Sparkles count={150} scale={28} size={2} speed={0.4} opacity={0.3} color="#e6e6fa" />

      {/* 快速闪烁的彩色点缀 */}
      <Sparkles count={100} scale={18} size={2} speed={0.7} opacity={0.4} color="#ff6b6b" />
      <Sparkles count={100} scale={18} size={2} speed={0.65} opacity={0.4} color="#4ecdc4" />

      <Environment
        files={`${import.meta.env.BASE_URL}models/potsdamer_platz_256.hdr`}
        environmentIntensity={0.5}
      />

      {/* Main Content */}
      <group position={[0, -2, 0]}>
        <TreeSystem />
        <CrystalOrnaments />
      </group>

      {/* Controls & Rig */}
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={8}
        maxDistance={40}
        maxPolarAngle={Math.PI / 1.6}
        target={[0, 2, 0]}
      />
      <Rig />

      {/* Post Processing - Optimized for Clarity (No DoF) */}
      <EffectComposer enableNormalPass={false}>
        <Bloom
          luminanceThreshold={1.0}
          mipmapBlur
          intensity={0.6}
          radius={0.4}
          levels={8}
        />
        <Noise opacity={0.04} />
        <Vignette eskil={false} offset={0.1} darkness={1.0} />
      </EffectComposer>
    </Canvas>
  );
};

export default Experience;
