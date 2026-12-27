'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, RoundedBox } from '@react-three/drei'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import {
  BENCH_CHAPTERS,
  ChapterId,
  DutCartridgeId,
  OscilloscopeMode,
} from '@/data/portfolio'
import { createOscilloscopeMaterial } from './OscilloscopeShader'
import DutCartridges from './DutCartridges'

interface ValidationConsoleSceneProps {
  activeChapter: ChapterId
  onSelectChapter: (chapter: ChapterId) => void
  shaderMode: OscilloscopeMode
  activeDut: DutCartridgeId
  onCycleDut: () => void
  pcbFlipped?: boolean
  onTogglePcbFlip?: () => void
  isCleanroom: boolean
  onToggleCleanroom: () => void
  probeRef: React.MutableRefObject<{ x: number; y: number }>
  onProbeMove: (x: number, y: number) => void
  hasCustomPcbGlb?: boolean
  reducedMotion?: boolean
}

function createBrushedMetalTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 256, 256)

  for (let y = 0; y < 256; y++) {
    const v = 118 + Math.floor(Math.sin(y * 1.7) * 8 + (y % 3) * 5)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(0, y, 256, 1)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

export default function ValidationConsoleScene({
  activeChapter,
  onSelectChapter,
  shaderMode,
  activeDut,
  onCycleDut,
  pcbFlipped = false,
  onTogglePcbFlip,
  isCleanroom,
  onToggleCleanroom,
  probeRef,
  onProbeMove,
  reducedMotion = false,
}: ValidationConsoleSceneProps) {
  const { gl, scene } = useThree()

  // Zero-network procedural studio/cleanroom IBL via RoomEnvironment
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    pmrem.compileEquirectangularShader()
    const envScene = new RoomEnvironment()
    const envRT = pmrem.fromScene(envScene, 0.04)
    scene.environment = envRT.texture
    return () => {
      scene.environment = null
      envRT.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  const brushedTex = useMemo(() => createBrushedMetalTexture(), [])
  const scopeMaterial = useMemo(() => createOscilloscopeMaterial(), [])

  const rigRef = useRef<THREE.Group>(null)
  const knobGroupRef = useRef<THREE.Group>(null)
  const toggleLeverRef = useRef<THREE.Group>(null)
  const prevShaderRef = useRef<OscilloscopeMode>(shaderMode)

  const [hoveredControl, setHoveredControl] = useState<string | null>(null)

  useEffect(() => {
    if (prevShaderRef.current !== shaderMode) {
      scopeMaterial.uniforms.uPrevMode.value = prevShaderRef.current
      scopeMaterial.uniforms.uMode.value = shaderMode
      scopeMaterial.uniforms.uMix.value = 0
      prevShaderRef.current = shaderMode
    }
  }, [shaderMode, scopeMaterial])

  useEffect(() => {
    if (typeof document === 'undefined') return
    document.body.style.cursor = hoveredControl ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hoveredControl])

  const activeChapterIdx = useMemo(() => {
    const idx = BENCH_CHAPTERS.findIndex((c) => c.id === activeChapter)
    return idx === -1 ? 0 : idx
  }, [activeChapter])

  // Rotary detent target angles (-64 deg to +64 deg across 5 positions)
  const knobTargetAngle = useMemo(() => {
    const deg = -64 + activeChapterIdx * 32
    return THREE.MathUtils.degToRad(-deg)
  }, [activeChapterIdx])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)

    // Update GLSL oscilloscope uniforms
    if (!reducedMotion) {
      scopeMaterial.uniforms.uTime.value = state.clock.elapsedTime
    }
    scopeMaterial.uniforms.uMix.value = Math.min(
      1,
      scopeMaterial.uniforms.uMix.value + dt * 3.8
    )
    scopeMaterial.uniforms.uCleanroom.value = THREE.MathUtils.lerp(
      scopeMaterial.uniforms.uCleanroom.value,
      isCleanroom ? 1.0 : 0.0,
      dt * 5.0
    )
    scopeMaterial.uniforms.uPointer.value.lerp(
      new THREE.Vector2(probeRef.current.x, probeRef.current.y),
      dt * 12.0
    )

    // Subtle pointer-reactive console parallax
    if (rigRef.current) {
      const targetYaw = reducedMotion ? 0 : (probeRef.current.x - 0.5) * 0.24
      const targetPitch = reducedMotion ? 0 : (0.5 - probeRef.current.y) * 0.14
      rigRef.current.rotation.y = THREE.MathUtils.lerp(
        rigRef.current.rotation.y,
        targetYaw,
        dt * 4.2
      )
      rigRef.current.rotation.x = THREE.MathUtils.lerp(
        rigRef.current.rotation.x,
        targetPitch,
        dt * 4.2
      )
    }

    // Smooth rotary detent encoder spring
    if (knobGroupRef.current) {
      knobGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        knobGroupRef.current.rotation.y,
        knobTargetAngle,
        dt * 9.0
      )
    }

    // Physical Cleanroom mechanical toggle switch snap
    if (toggleLeverRef.current) {
      const targetZ = isCleanroom ? -0.46 : 0.46
      toggleLeverRef.current.rotation.z = THREE.MathUtils.lerp(
        toggleLeverRef.current.rotation.z,
        targetZ,
        dt * 12.0
      )
    }
  })

  const chassisColor = isCleanroom ? '#1E222B' : '#E7E3DA'
  const deckRecessColor = isCleanroom ? '#13161D' : '#D5D0C6'
  const darkBezelColor = isCleanroom ? '#0B0D12' : '#1B1D22'

  // Perforated Braun-style acoustic/cooling vent dots
  const ventDots = useMemo(() => {
    const pts: [number, number][] = []
    for (let cx = 0; cx < 9; cx++) {
      for (let cz = 0; cz < 3; cz++) {
        pts.push([cx * 0.075, cz * 0.075])
      }
    }
    return pts
  }, [])

  const knurlIndices = useMemo(() => Array.from({ length: 24 }, (_, i) => i), [])

  return (
    <>
      {/* Studio Daylight vs Cleanroom Lighting Rig */}
      <ambientLight intensity={isCleanroom ? 0.35 : 0.72} />
      <directionalLight
        position={[3.8, 6.2, 4.4]}
        intensity={isCleanroom ? 0.95 : 1.55}
        color={isCleanroom ? '#CBD5E1' : '#FFFBF2'}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight
        position={[-2.6, 2.4, 2.2]}
        intensity={isCleanroom ? 1.35 : 0.35}
        color={isCleanroom ? '#F59E0B' : '#FDE68A'}
        distance={8}
      />
      <pointLight
        position={[2.6, 1.8, 2.0]}
        intensity={isCleanroom ? 1.25 : 0.25}
        color={isCleanroom ? '#38BDF8' : '#E2E8F0'}
        distance={8}
      />

      <group
        ref={rigRef}
        position={[0, 0.06, 0]}
        onPointerMove={(e) => {
          // Allow probing softly across the entire console surface when not directly on screen
          const nx = THREE.MathUtils.clamp((e.point.x + 2.1) / 4.2, 0, 1)
          const ny = THREE.MathUtils.clamp(1 - (e.point.z + 1.45) / 2.9, 0, 1)
          onProbeMove(nx, ny)
        }}
      >
        {/* ============================================================
            1. SCULPTED ANODIZED-ALUMINUM VALIDATION CONSOLE CHASSIS
           ============================================================ */}
        {/* Lower Machined Plinth */}
        <RoundedBox
          position={[0, -0.22, 0.05]}
          args={[4.42, 0.26, 3.06]}
          radius={0.09}
          smoothness={4}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={isCleanroom ? '#12151B' : '#25272D'}
            metalness={0.68}
            roughness={0.38}
          />
        </RoundedBox>

        {/* Main Bead-Blasted Aluminum Lower Operator Deck */}
        <RoundedBox
          position={[0, -0.02, 0.05]}
          args={[4.34, 0.24, 2.98]}
          radius={0.08}
          smoothness={4}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={chassisColor}
            metalness={isCleanroom ? 0.74 : 0.56}
            roughness={isCleanroom ? 0.30 : 0.36}
            bumpMap={brushedTex ?? undefined}
            bumpScale={0.004}
          />
        </RoundedBox>

        {/* Sloped Upper Instrument Hood (Tilted Ergonomic Display + Chuck Wedge) */}
        <group position={[0, 0.21, -0.34]} rotation={[0.19, 0, 0]}>
          <RoundedBox
            args={[4.30, 0.34, 2.02]}
            radius={0.07}
            smoothness={4}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={chassisColor}
              metalness={isCleanroom ? 0.74 : 0.56}
              roughness={isCleanroom ? 0.30 : 0.36}
              bumpMap={brushedTex ?? undefined}
              bumpScale={0.004}
            />
          </RoundedBox>

          {/* Braun-inspired Top Perforated Vent Matrix */}
          <group position={[1.12, 0.172, -0.78]}>
            {ventDots.map(([vx, vz], idx) => (
              <mesh key={idx} position={[vx, 0, vz]}>
                <cylinderGeometry args={[0.016, 0.016, 0.01, 10]} />
                <meshStandardMaterial color={darkBezelColor} roughness={0.6} />
              </mesh>
            ))}
          </group>

          {/* UT Burnt-Orange Machined Accent Calibration Stripe */}
          <mesh position={[-1.76, 0.172, -0.76]}>
            <boxGeometry args={[0.52, 0.008, 0.045]} />
            <meshStandardMaterial color="#C84B0F" roughness={0.35} metalness={0.25} />
          </mesh>

          {/* ============================================================
              2. RECESSED LIVE WEBGL OSCILLOSCOPE / SIGNAL ANALYZER SCREEN
             ============================================================ */}
          <group position={[-0.86, 0.168, 0.06]}>
            {/* Anodized Graphite Display Bezel */}
            <RoundedBox args={[2.24, 0.055, 1.54]} radius={0.04} smoothness={3} receiveShadow>
              <meshStandardMaterial
                color={darkBezelColor}
                metalness={0.55}
                roughness={0.36}
              />
            </RoundedBox>

            {/* 4 Corner Hex Bezel Screws */}
            {[
              [-1.02, -0.67],
              [1.02, -0.67],
              [-1.02, 0.67],
              [1.02, 0.67],
            ].map(([sx, sz], idx) => (
              <mesh key={idx} position={[sx, 0.03, sz]}>
                <cylinderGeometry args={[0.026, 0.026, 0.012, 6]} />
                <meshStandardMaterial color="#64748B" metalness={0.88} roughness={0.22} />
              </mesh>
            ))}

            {/* Interactive Live GLSL Oscilloscope Plane */}
            <mesh
              position={[0, 0.031, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={scopeMaterial}
              onPointerMove={(e) => {
                e.stopPropagation()
                if (e.uv) {
                  onProbeMove(e.uv.x, e.uv.y)
                }
              }}
            >
              <planeGeometry args={[1.98, 1.32]} />
            </mesh>
          </group>

          {/* ============================================================
              3. GOLD-PLATED ZIF DUT PROBE CHUCK & INTERCHANGEABLE ARTIFACT
             ============================================================ */}
          <group position={[1.18, 0.165, 0.08]}>
            {/* Recessed Test Chuck Well */}
            <RoundedBox args={[1.64, 0.052, 1.48]} radius={0.045} smoothness={3} receiveShadow>
              <meshStandardMaterial
                color={deckRecessColor}
                metalness={0.52}
                roughness={0.42}
              />
            </RoundedBox>

            {/* Dark PEEK Test Socket Baseplate */}
            <RoundedBox position={[0, 0.026, 0]} args={[1.50, 0.028, 1.24]} radius={0.03} smoothness={2}>
              <meshStandardMaterial color="#181A20" roughness={0.45} metalness={0.3} />
            </RoundedBox>

            {/* Perimeter Chuck Active Status LED Strip */}
            <mesh position={[0, 0.042, -0.58]}>
              <boxGeometry args={[1.16, 0.01, 0.024]} />
              <meshStandardMaterial
                color={isCleanroom ? '#38BDF8' : '#0F5132'}
                emissive={isCleanroom ? '#38BDF8' : '#10B981'}
                emissiveIntensity={isCleanroom ? 2.0 : 1.1}
              />
            </mesh>

            {/* Spring-Loaded Gold Pogo Probe Finger Rails */}
            {[-0.5, -0.25, 0, 0.25, 0.5].map((px, i) => (
              <mesh key={i} position={[px, 0.046, 0.56]}>
                <cylinderGeometry args={[0.016, 0.016, 0.035, 10]} />
                <meshStandardMaterial color="#EAB308" metalness={0.96} roughness={0.14} />
              </mesh>
            ))}

            {/* Machined Burnt-Orange Locking Cam Lever */}
            <group position={[0.74, 0.06, 0.36]}>
              <mesh rotation={[0, 0, -0.2]}>
                <cylinderGeometry args={[0.022, 0.022, 0.24, 12]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[-0.02, 0.12, 0]}>
                <sphereGeometry args={[0.042, 16, 16]} />
                <meshStandardMaterial color="#C84B0F" roughness={0.32} metalness={0.2} />
              </mesh>
            </group>

            {/* Swappable 3D DUT Cartridge */}
            <group position={[0, 0.062, -0.02]}>
              <DutCartridges
                activeDut={activeDut}
                isCleanroom={isCleanroom}
                pcbFlipped={pcbFlipped}
                onTogglePcbFlip={onTogglePcbFlip}
                reducedMotion={reducedMotion}
                onClickDut={onCycleDut}
              />
            </group>
          </group>
        </group>

        {/* ============================================================
            4. LOWER OPERATOR CONTROL DECK:
               - 5-POSITION KNURLED ROTARY CHAPTER ENCODER
               - 5 ILLUMINATED TACTILE MECHANICAL PUSHBUTTONS
               - PHYSICAL 3D CLEANROOM TOGGLE SWITCH
               - DUAL BNC TEST PORTS
           ============================================================ */}
        <group position={[0, 0.105, 1.06]}>
          {/* Recessed Control Tray */}
          <RoundedBox args={[4.02, 0.032, 0.76]} radius={0.035} smoothness={3} receiveShadow>
            <meshStandardMaterial
              color={deckRecessColor}
              metalness={0.5}
              roughness={0.42}
            />
          </RoundedBox>

          {/* A) 5-Position Knurled Rotary Chapter Selector (Left) */}
          <group position={[-1.42, 0.02, 0]}>
            {/* Stator Scale Ring */}
            <mesh position={[0, 0.008, 0]}>
              <cylinderGeometry args={[0.35, 0.37, 0.022, 40]} />
              <meshStandardMaterial color={darkBezelColor} metalness={0.55} roughness={0.35} />
            </mesh>

            {/* 5 Radial Chapter Detent LEDs around the Rotary Skirt */}
            {BENCH_CHAPTERS.map((chap, idx) => {
              const deg = -64 + idx * 32
              const rad = THREE.MathUtils.degToRad(deg - 90)
              const rx = Math.cos(rad) * 0.42
              const rz = Math.sin(rad) * 0.42
              const isActive = idx === activeChapterIdx
              return (
                <mesh
                  key={chap.id}
                  position={[rx, 0.02, rz]}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelectChapter(chap.id)
                  }}
                >
                  <cylinderGeometry args={[0.024, 0.024, 0.016, 12]} />
                  <meshStandardMaterial
                    color={isActive ? '#F59E0B' : '#475569'}
                    emissive={isActive ? '#F59E0B' : '#000000'}
                    emissiveIntensity={isActive ? 2.5 : 0}
                  />
                </mesh>
              )
            })}

            {/* Rotating Knurled Machined Aluminum Dial */}
            <group
              ref={knobGroupRef}
              onClick={(e) => {
                e.stopPropagation()
                const next = BENCH_CHAPTERS[(activeChapterIdx + 1) % BENCH_CHAPTERS.length]
                onSelectChapter(next.id)
              }}
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoveredControl('rotary')
              }}
              onPointerOut={() => setHoveredControl(null)}
            >
              <mesh position={[0, 0.095, 0]} castShadow>
                <cylinderGeometry args={[0.27, 0.29, 0.16, 36]} />
                <meshStandardMaterial
                  color={isCleanroom ? '#2C323F' : '#EAE6DD'}
                  metalness={0.82}
                  roughness={0.22}
                />
              </mesh>
              {/* Knurled Flutes */}
              {knurlIndices.map((k) => {
                const ka = (k / 24) * Math.PI * 2
                return (
                  <mesh
                    key={k}
                    position={[Math.cos(ka) * 0.278, 0.095, Math.sin(ka) * 0.278]}
                    rotation={[0, -ka, 0]}
                  >
                    <boxGeometry args={[0.012, 0.145, 0.018]} />
                    <meshStandardMaterial
                      color={isCleanroom ? '#1A1E26' : '#C5C0B6'}
                      metalness={0.75}
                      roughness={0.3}
                    />
                  </mesh>
                )
              })}
              {/* Top Dished Cap + Burnt-Orange Anodized Detent Pointer Line */}
              <mesh position={[0, 0.176, 0]}>
                <cylinderGeometry args={[0.23, 0.23, 0.008, 32]} />
                <meshStandardMaterial color={darkBezelColor} metalness={0.6} roughness={0.32} />
              </mesh>
              <mesh position={[0, 0.183, -0.11]}>
                <boxGeometry args={[0.032, 0.012, 0.18]} />
                <meshStandardMaterial
                  color="#D95B16"
                  emissive="#C84B0F"
                  emissiveIntensity={0.6}
                />
              </mesh>
            </group>
          </group>

          {/* B) 5 Illuminated Tactile Mechanical Pushbuttons (Center Bank: CH01..CH05) */}
          <group position={[0.05, 0.02, 0.02]}>
            {BENCH_CHAPTERS.map((chap, idx) => {
              const bx = (idx - 2) * 0.42
              const isActive = idx === activeChapterIdx
              const isHovered = hoveredControl === `btn-${chap.id}`
              const keyColors = ['#F4F1EA', '#F4F1EA', '#C84B0F', '#EAE6DD', '#262930']
              const darkKeyColors = ['#252A35', '#252A35', '#D95B16', '#2E3442', '#181B22']
              const capColor = isCleanroom ? darkKeyColors[idx] : keyColors[idx]

              return (
                <group key={chap.id} position={[bx, 0, 0]}>
                  {/* Individual Rectangular LED Light-Pipe above Keycap */}
                  <mesh position={[0, 0.018, -0.22]}>
                    <boxGeometry args={[0.24, 0.014, 0.045]} />
                    <meshStandardMaterial
                      color={isActive ? '#F59E0B' : '#334155'}
                      emissive={isActive ? '#F59E0B' : '#000000'}
                      emissiveIntensity={isActive ? 2.6 : 0}
                    />
                  </mesh>

                  {/* Switch Housing Skirt */}
                  <RoundedBox
                    position={[0, 0.016, 0.04]}
                    args={[0.33, 0.03, 0.34]}
                    radius={0.02}
                    smoothness={2}
                  >
                    <meshStandardMaterial color={darkBezelColor} roughness={0.45} />
                  </RoundedBox>

                  {/* Depressible Sculpted Mechanical Keycap */}
                  <RoundedBox
                    position={[
                      0,
                      isActive ? 0.048 : isHovered ? 0.058 : 0.068,
                      0.04,
                    ]}
                    args={[0.28, 0.075, 0.28]}
                    radius={0.028}
                    smoothness={3}
                    castShadow
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectChapter(chap.id)
                    }}
                    onPointerOver={(e) => {
                      e.stopPropagation()
                      setHoveredControl(`btn-${chap.id}`)
                    }}
                    onPointerOut={() => setHoveredControl(null)}
                  >
                    <meshStandardMaterial
                      color={capColor}
                      roughness={0.34}
                      metalness={idx === 4 ? 0.45 : 0.15}
                    />
                  </RoundedBox>
                </group>
              )
            })}
          </group>

          {/* C) Physical 3D Cleanroom Mechanical Toggle Switch (Right) */}
          <group
            position={[1.48, 0.02, 0]}
            onClick={(e) => {
              e.stopPropagation()
              onToggleCleanroom()
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHoveredControl('cleanroom-toggle')
            }}
            onPointerOut={() => setHoveredControl(null)}
          >
            {/* Guard Collar & Hex Nut Bushing */}
            <RoundedBox
              position={[0, 0.016, 0.02]}
              args={[0.48, 0.028, 0.44]}
              radius={0.03}
              smoothness={2}
            >
              <meshStandardMaterial color={darkBezelColor} metalness={0.6} roughness={0.35} />
            </RoundedBox>
            <mesh position={[0, 0.046, 0.04]}>
              <cylinderGeometry args={[0.11, 0.12, 0.048, 6]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.18} />
            </mesh>

            {/* Dual-Mode Cleanroom Status LED */}
            <mesh position={[0, 0.032, -0.15]}>
              <sphereGeometry args={[0.032, 16, 16]} />
              <meshStandardMaterial
                color={isCleanroom ? '#38BDF8' : '#10B981'}
                emissive={isCleanroom ? '#38BDF8' : '#10B981'}
                emissiveIntensity={2.5}
              />
            </mesh>

            {/* Pivoting Bat-Handle Mechanical Lever */}
            <group ref={toggleLeverRef} position={[0, 0.068, 0.04]}>
              <mesh position={[0, 0.11, 0]} castShadow>
                <cylinderGeometry args={[0.036, 0.024, 0.24, 16]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.95} roughness={0.12} />
              </mesh>
              <mesh position={[0, 0.235, 0]} castShadow>
                <sphereGeometry args={[0.048, 18, 18]} />
                <meshStandardMaterial
                  color={isCleanroom ? '#F59E0B' : '#C84B0F'}
                  metalness={0.35}
                  roughness={0.25}
                />
              </mesh>
            </group>
          </group>
        </group>

        {/* Front-Skirt Dual BNC Coaxial Ports (CH1 DQ/DQS & CH2 S11/TRIG) */}
        {[1.18, 1.56].map((bx, idx) => (
          <group key={idx} position={[bx, -0.04, 1.56]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.085, 0.085, 0.10, 20]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.052, 0]}>
              <cylinderGeometry args={[0.056, 0.056, 0.012, 18]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.058, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 0.018, 12]} />
              <meshStandardMaterial color="#EAB308" metalness={0.96} roughness={0.14} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Soft Grounding Contact Shadow on the Studio / Cleanroom Bench */}
      <ContactShadows
        position={[0, -0.36, 0.05]}
        opacity={isCleanroom ? 0.65 : 0.36}
        scale={7.2}
        blur={2.1}
        far={2.2}
      />
    </>
  )
}
