'use client'

import React, { Suspense, useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import IntroScene, { IntroSyncState } from './IntroScene'

interface IntroCanvasProps {
  timeRef: React.MutableRefObject<number>
  syncRef: React.MutableRefObject<IntroSyncState>
  phone: boolean
  onBoardReady: () => void
  onCanvasReady: () => void
}

function GpuCleanup() {
  const { gl, scene } = useThree()

  useEffect(() => {
    return () => {
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry?.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((mat) => mat?.dispose())
      })
      const context = gl.getContext()
      gl.dispose()
      if (context && !context.isContextLost()) {
        gl.forceContextLoss()
      }
    }
  }, [gl, scene])

  return null
}

export default function IntroCanvas({
  timeRef,
  syncRef,
  phone,
  onBoardReady,
  onCanvasReady,
}: IntroCanvasProps) {
  const started = useRef(false)

  return (
    <Canvas
      dpr={phone ? [1, 1.5] : [1, 2]}
      shadows={!phone}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      camera={{ fov: 34, near: 0.05, far: 30, position: [0.6, 1.8, 2.2] }}
      onCreated={({ gl }) => {
        started.current = true
        gl.toneMappingExposure = phone ? 1.55 : 1.05
        onCanvasReady()
      }}
      style={{ width: '100%', height: '100%' }}
    >
      <GpuCleanup />
      <Suspense fallback={null}>
        <IntroScene
          timeRef={timeRef}
          syncRef={syncRef}
          phone={phone}
          onBoardReady={onBoardReady}
        />
      </Suspense>
    </Canvas>
  )
}
