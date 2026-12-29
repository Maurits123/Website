'use client'

import React, { Suspense, useEffect } from 'react'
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

function releaseMaterial(mat: THREE.Material) {
  for (const value of Object.values(mat)) {
    if (value instanceof THREE.Texture) value.dispose()
  }
  mat.dispose()
}

function GpuCleanup() {
  const { gl, scene } = useThree()

  useEffect(() => {
    // R3F also calls forceContextLoss after unmount, so make it safe to call twice.
    const loseContext = gl.forceContextLoss.bind(gl)
    gl.forceContextLoss = () => {
      if (!gl.getContext().isContextLost()) loseContext()
    }

    return () => {
      if (gl.domElement.isConnected || gl.getContext().isContextLost()) return
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry?.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((mat) => mat && releaseMaterial(mat))
      })
      gl.renderLists.dispose()
      gl.dispose()
      gl.forceContextLoss()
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
      camera={{ fov: 34, near: 0.05, far: 40, position: [0.6, 1.8, 2.2] }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = phone ? 1.15 : 1.05
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'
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
