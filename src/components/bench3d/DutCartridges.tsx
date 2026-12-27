'use client'

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, useGLTF } from '@react-three/drei'
import { DutCartridgeId } from '@/data/portfolio'

const PCB_GLB_PATH = '/models/business-card-pcb.glb'

interface DutCartridgesProps {
  activeDut: DutCartridgeId
  isCleanroom: boolean
  pcbFlipped?: boolean
  onTogglePcbFlip?: () => void
  reducedMotion?: boolean
  onClickDut?: () => void
}

function DdrValidationModule({ isCleanroom }: { isCleanroom: boolean }) {
  const fingerOffsets = useMemo(() => {
    const arr: number[] = []
    for (let i = -8; i <= 8; i++) {
      if (i === -1 || i === 0) continue
      arr.push(i * 0.068)
    }
    return arr
  }, [])

  const hbmOffsets: [number, number][] = [
    [-0.36, -0.21],
    [-0.36, 0.21],
    [0.36, -0.21],
    [0.36, 0.21],
  ]

  return (
    <group>
      <RoundedBox args={[1.38, 0.065, 1.02]} radius={0.025} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial
          color={isCleanroom ? '#0B3F28' : '#0F5132'}
          roughness={0.38}
          metalness={0.22}
        />
      </RoundedBox>

      <mesh position={[0, 0.034, 0]}>
        <boxGeometry args={[1.28, 0.004, 0.92]} />
        <meshStandardMaterial color="#D4893B" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.036, 0]}>
        <boxGeometry args={[1.22, 0.004, 0.86]} />
        <meshStandardMaterial
          color={isCleanroom ? '#093420' : '#0D472B'}
          roughness={0.42}
          metalness={0.15}
        />
      </mesh>

      <RoundedBox
        position={[0, 0.058, -0.02]}
        args={[0.98, 0.042, 0.68]}
        radius={0.015}
        smoothness={2}
        castShadow
      >
        <meshStandardMaterial color="#1A1E24" roughness={0.35} metalness={0.45} />
      </RoundedBox>

      {/* Iridescent Compute / PHY Silicon Die */}
      <RoundedBox
        position={[0, 0.098, -0.02]}
        args={[0.42, 0.042, 0.48]}
        radius={0.008}
        smoothness={2}
        castShadow
      >
        <meshPhysicalMaterial
          color="#2A3548"
          metalness={0.92}
          roughness={0.08}
          iridescence={1.0}
          iridescenceIOR={1.52}
          iridescenceThicknessRange={[180, 560]}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
        />
      </RoundedBox>

      {/* 4x Stacked HBM / DDR5 Memory Cubes */}
      {hbmOffsets.map(([ox, oz], idx) => (
        <group key={idx} position={[ox, 0.092, oz - 0.02]}>
          <RoundedBox args={[0.19, 0.038, 0.22]} radius={0.006} smoothness={2} castShadow>
            <meshPhysicalMaterial
              color="#1E2530"
              metalness={0.88}
              roughness={0.14}
              iridescence={0.65}
              iridescenceIOR={1.38}
            />
          </RoundedBox>
          <mesh position={[0, -0.016, 0]}>
            <boxGeometry args={[0.20, 0.006, 0.23]} />
            <meshStandardMaterial color="#EAB308" metalness={0.95} roughness={0.18} />
          </mesh>
        </group>
      ))}

      {fingerOffsets.map((fx, idx) => (
        <mesh key={idx} position={[fx, 0.036, 0.455]}>
          <boxGeometry args={[0.038, 0.008, 0.085]} />
          <meshStandardMaterial color="#E6B44C" metalness={0.95} roughness={0.16} />
        </mesh>
      ))}

      <mesh position={[0.54, 0.048, -0.36]}>
        <boxGeometry args={[0.045, 0.025, 0.03]} />
        <meshStandardMaterial
          color={isCleanroom ? '#38BDF8' : '#F59E0B'}
          emissive={isCleanroom ? '#38BDF8' : '#F59E0B'}
          emissiveIntensity={2.2}
        />
      </mesh>
    </group>
  )
}

function ProceduralBusinessCardFallback() {
  return (
    <RoundedBox args={[1.44, 0.038, 0.91]} radius={0.04} smoothness={3} castShadow receiveShadow>
      <meshStandardMaterial color="#16181d" roughness={0.42} metalness={0.15} />
    </RoundedBox>
  )
}

function LoadedKiCadBusinessCard({
  pcbFlipped,
  reducedMotion,
}: {
  pcbFlipped: boolean
  reducedMotion: boolean
}) {
  const gltf = useGLTF(PCB_GLB_PATH)
  const flipGroupRef = useRef<THREE.Group>(null)

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true)
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    return clone
  }, [gltf.scene])

  useFrame((_, delta) => {
    if (!flipGroupRef.current) return
    const targetRotX = pcbFlipped ? Math.PI : 0
    const nextRotX = reducedMotion
      ? targetRotX
      : THREE.MathUtils.lerp(flipGroupRef.current.rotation.x, targetRotX, Math.min(1, delta * 8.5))
    flipGroupRef.current.rotation.x = nextRotX

    // Lift slightly mid-flip so the 85.6x54mm card arcs cleanly above the socket
    const midFlipArc = Math.sin(Math.abs(nextRotX)) * 0.32
    flipGroupRef.current.position.y = 0.045 + midFlipArc
  })

  // Real KiCad GLB is 0.0856 m x 0.05398 m x 0.00225 m; 16.8x fits the 1.50 x 1.24 chuck
  return (
    <group ref={flipGroupRef} position={[0, 0.045, 0]}>
      <primitive object={clonedScene} scale={16.8} />
    </group>
  )
}

function MemsAcousticProbe({ isCleanroom }: { isCleanroom: boolean }) {
  return (
    <group position={[0, 0.04, 0]}>
      <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.44, 0.055, 16, 36]} />
        <meshStandardMaterial color="#C84B0F" roughness={0.62} metalness={0.08} />
      </mesh>

      <mesh position={[0, 0.075, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.46, 0.17, 36]} />
        <meshStandardMaterial
          color={isCleanroom ? '#262B36' : '#D5D0C7'}
          metalness={0.76}
          roughness={0.26}
        />
      </mesh>

      <mesh position={[0, 0.168, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.024, 36]} />
        <meshStandardMaterial color="#0F5132" roughness={0.36} metalness={0.22} />
      </mesh>

      <mesh position={[0, 0.186, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.018, 28]} />
        <meshStandardMaterial color="#E6B44C" metalness={0.95} roughness={0.14} />
      </mesh>
      <mesh position={[0, 0.197, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 0.008, 24]} />
        <meshStandardMaterial color="#181A20" metalness={0.65} roughness={0.28} />
      </mesh>

      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4
        return (
          <mesh key={i} position={[Math.cos(a) * 0.27, 0.188, Math.sin(a) * 0.27]}>
            <cylinderGeometry args={[0.025, 0.025, 0.022, 12]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
          </mesh>
        )
      })}
      <group position={[0, 0.20, -0.24]}>
        {[-0.045, -0.015, 0.015, 0.045].map((px, idx) => (
          <mesh key={idx} position={[px, 0.02, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.075, 8]} />
            <meshStandardMaterial color="#E6B44C" metalness={0.95} roughness={0.16} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function SofaOsMiniPc({ isCleanroom }: { isCleanroom: boolean }) {
  return (
    <group position={[0, 0.07, 0]}>
      <RoundedBox args={[1.18, 0.28, 1.08]} radius={0.075} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial
          color={isCleanroom ? '#232833' : '#2C3038'}
          metalness={0.78}
          roughness={0.26}
        />
      </RoundedBox>

      <mesh position={[0, 0.142, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.012, 36]} />
        <meshStandardMaterial color="#16181E" metalness={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.149, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.010, 36]} />
        <meshStandardMaterial color="#D8D3CA" metalness={0.72} roughness={0.28} />
      </mesh>

      <mesh position={[0, 0.0, 0.542]}>
        <boxGeometry args={[0.42, 0.024, 0.012]} />
        <meshStandardMaterial
          color={isCleanroom ? '#38BDF8' : '#D95B16'}
          emissive={isCleanroom ? '#38BDF8' : '#D95B16'}
          emissiveIntensity={2.3}
        />
      </mesh>

      <mesh position={[-0.36, 0.0, 0.541]}>
        <boxGeometry args={[0.14, 0.048, 0.014]} />
        <meshStandardMaterial color="#E6B44C" metalness={0.94} roughness={0.18} />
      </mesh>
      <mesh position={[0.36, 0.0, 0.541]}>
        <boxGeometry args={[0.085, 0.032, 0.014]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.22} />
      </mesh>
    </group>
  )
}

function DuneMonograph() {
  return (
    <group position={[0, 0.06, 0]} rotation={[0, -0.08, 0]}>
      <mesh position={[0.03, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.02, 0.16, 0.92]} />
        <meshStandardMaterial color="#F3ECE0" roughness={0.78} metalness={0.02} />
      </mesh>

      <RoundedBox
        position={[0, 0.136, 0]}
        args={[1.08, 0.026, 0.96]}
        radius={0.008}
        smoothness={2}
        castShadow
      >
        <meshStandardMaterial color="#9E4716" roughness={0.72} metalness={0.08} />
      </RoundedBox>
      <RoundedBox
        position={[0, -0.036, 0]}
        args={[1.08, 0.026, 0.96]}
        radius={0.008}
        smoothness={2}
      >
        <meshStandardMaterial color="#8A3D12" roughness={0.75} metalness={0.08} />
      </RoundedBox>
      <RoundedBox
        position={[-0.53, 0.05, 0]}
        args={[0.042, 0.198, 0.96]}
        radius={0.014}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial color="#7C340F" roughness={0.68} metalness={0.1} />
      </RoundedBox>

      <mesh position={[0.03, 0.151, -0.03]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.011, 12, 36]} />
        <meshStandardMaterial color="#E7B962" metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh position={[0.03, 0.151, -0.03]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.13, 0.007, 10, 32]} />
        <meshStandardMaterial color="#E7B962" metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh position={[0.11, 0.152, -0.11]}>
        <cylinderGeometry args={[0.032, 0.032, 0.006, 20]} />
        <meshStandardMaterial color="#E7B962" metalness={0.94} roughness={0.18} />
      </mesh>

      <mesh position={[0.14, 0.01, 0.52]} rotation={[0.12, 0, 0.08]}>
        <boxGeometry args={[0.055, 0.006, 0.16]} />
        <meshStandardMaterial color="#C84B0F" roughness={0.55} />
      </mesh>
    </group>
  )
}

useGLTF.preload(PCB_GLB_PATH)

export default function DutCartridges({
  activeDut,
  isCleanroom,
  pcbFlipped = false,
  onTogglePcbFlip,
  reducedMotion = false,
  onClickDut,
}: DutCartridgesProps) {
  const groupRef = useRef<THREE.Group>(null)
  const dropProgressRef = useRef<number>(1)
  const prevDutRef = useRef<DutCartridgeId>(activeDut)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    if (prevDutRef.current !== activeDut) {
      prevDutRef.current = activeDut
      dropProgressRef.current = 0
    }
  }, [activeDut])

  useEffect(() => {
    if (typeof document === 'undefined') return
    if (hovered) {
      document.body.style.cursor = 'pointer'
    }
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    dropProgressRef.current = Math.min(1, dropProgressRef.current + delta * 3.4)
    const ease = 1 - Math.pow(1 - dropProgressRef.current, 3)

    const dropOffset = reducedMotion ? 0 : (1 - ease) * 0.55
    const hoverLift = hovered && !reducedMotion ? 0.045 : 0
    const breath = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.6) * 0.008

    groupRef.current.position.y = dropOffset + hoverLift + breath
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      hovered && !reducedMotion ? 0.14 : 0,
      Math.min(1, delta * 7)
    )
  })

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation()
        if (activeDut === 'business-card-pcb' && onTogglePcbFlip) {
          onTogglePcbFlip()
        } else {
          onClickDut?.()
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {activeDut === 'ddr-module' && <DdrValidationModule isCleanroom={isCleanroom} />}
      {activeDut === 'business-card-pcb' && (
        <Suspense fallback={<ProceduralBusinessCardFallback />}>
          <LoadedKiCadBusinessCard
            pcbFlipped={pcbFlipped}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}
      {activeDut === 'mems-probe' && <MemsAcousticProbe isCleanroom={isCleanroom} />}
      {activeDut === 'sofa-minipc' && <SofaOsMiniPc isCleanroom={isCleanroom} />}
      {activeDut === 'dune-monograph' && <DuneMonograph />}
    </group>
  )
}
