'use client'

import React, { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DIMM, easeOutCubic, lerp, smoothstep } from './introTimeline'

export interface IntroSyncState {
  leaveOrigin: THREE.Vector3
  camera: THREE.Camera | null
}

interface IntroSceneProps {
  timeRef: React.MutableRefObject<number>
  syncRef: React.MutableRefObject<IntroSyncState>
  phone: boolean
  onBoardReady: () => void
}

const HALF_W = DIMM.width / 2
const HALF_D = DIMM.depth / 2
const TOP = DIMM.thickness
const CHIP_W = 0.2
const CHIP_D = 0.25
const CHIP_H = 0.03
const CHIP_Z = -0.08
const CHIP_XS = [-1.02, -0.78, -0.54, -0.3, 0.3, 0.54, 0.78, 1.02]
const FINGER_Z0 = HALF_D - 0.075
const NOTCH_X = 0.06

function fitDistance(
  fovDeg: number,
  aspect: number,
  width: number,
  height: number,
  padding: number
): number {
  const vFov = THREE.MathUtils.degToRad(fovDeg)
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)
  const distH = height / 2 / Math.tan(vFov / 2)
  const distW = width / 2 / Math.tan(hFov / 2)
  return Math.max(distH, distW) * padding
}

function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y, z)
}

function merged(parts: THREE.BufferGeometry[]) {
  const result = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  return result
}

function StudioEnvironment() {
  const { gl, scene } = useThree()

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const envScene = new RoomEnvironment()
    const envRT = pmrem.fromScene(envScene, 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.6
    return () => {
      scene.environment = null
      envRT.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  return null
}

function chipLabelTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 320
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#121316'
    ctx.fillRect(0, 0, 256, 320)
    ctx.fillStyle = '#2a2c31'
    ctx.beginPath()
    ctx.arc(34, 36, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#c4c7cc'
    ctx.textAlign = 'center'
    ctx.font = '600 58px monospace'
    ctx.fillText('DDR5', 128, 150)
    ctx.font = '400 30px monospace'
    ctx.fillStyle = '#5d6169'
    ctx.fillText('6400', 128, 200)
    ctx.fillText('16Gb', 128, 240)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function boardGeometry() {
  // Shape Y maps to -Z after rotation, so the finger edge sits at shape y = -HALF_D.
  const shape = new THREE.Shape()
  const y0 = -HALF_D
  const y1 = HALF_D
  shape.moveTo(-HALF_W, y0)
  shape.lineTo(NOTCH_X - 0.018, y0)
  shape.lineTo(NOTCH_X - 0.018, y0 + 0.07)
  shape.absarc(NOTCH_X, y0 + 0.07, 0.018, Math.PI, 0, true)
  shape.lineTo(NOTCH_X + 0.018, y0)
  shape.lineTo(HALF_W, y0)
  shape.lineTo(HALF_W, -0.02)
  shape.lineTo(HALF_W - 0.04, -0.02)
  shape.lineTo(HALF_W - 0.04, 0.08)
  shape.lineTo(HALF_W, 0.08)
  shape.lineTo(HALF_W, y1)
  shape.lineTo(-HALF_W, y1)
  shape.lineTo(-HALF_W, 0.08)
  shape.lineTo(-HALF_W + 0.04, 0.08)
  shape.lineTo(-HALF_W + 0.04, -0.02)
  shape.lineTo(-HALF_W, -0.02)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: DIMM.thickness,
    bevelEnabled: false,
    curveSegments: 8,
  })
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

function Ddr5Module() {
  const parts = useMemo(() => {
    const board = boardGeometry()

    const fingers: THREE.BufferGeometry[] = []
    const pitch = 0.0175
    for (let x = -HALF_W + 0.03; x <= HALF_W - 0.03; x += pitch) {
      if (Math.abs(x - NOTCH_X) < 0.035) continue
      fingers.push(box(0.011, 0.003, 0.07, x, TOP + 0.0015, HALF_D - 0.038))
    }

    const chips = CHIP_XS.map((x) => box(CHIP_W, CHIP_H, CHIP_D, x, TOP + CHIP_H / 2, CHIP_Z))
    const labels = CHIP_XS.map((x) =>
      new THREE.PlaneGeometry(CHIP_W * 0.94, CHIP_D * 0.94)
        .rotateX(-Math.PI / 2)
        .translate(x, TOP + CHIP_H + 0.0006, CHIP_Z)
    )

    const center = [
      box(0.16, 0.026, 0.16, 0, TOP + 0.013, -0.02),
      box(0.09, 0.022, 0.09, -0.02, TOP + 0.011, -0.21),
    ]

    const passives: THREE.BufferGeometry[] = []
    const pads: THREE.BufferGeometry[] = []
    for (let i = 0; i < 46; i++) {
      const x = -1.12 + i * 0.05
      const z = -HALF_D + 0.045
      passives.push(box(0.022, 0.01, 0.012, x, TOP + 0.005, z))
      pads.push(box(0.006, 0.011, 0.013, x - 0.012, TOP + 0.0055, z))
      pads.push(box(0.006, 0.011, 0.013, x + 0.012, TOP + 0.0055, z))
    }
    for (let i = 0; i < 6; i++) {
      const z = -0.26 + i * 0.05
      passives.push(box(0.03, 0.016, 0.03, 0.11, TOP + 0.008, z))
      passives.push(box(0.024, 0.012, 0.024, -0.13, TOP + 0.006, z))
    }

    const labelMap = chipLabelTexture()
    const geometries = {
      board,
      fingers: merged(fingers),
      chips: merged(chips),
      labels: merged(labels),
      center: merged(center),
      passives: merged(passives),
      pads: merged(pads),
    }
    const materials = {
      board: new THREE.MeshStandardMaterial({ color: '#0f3328', roughness: 0.55, metalness: 0.1 }),
      fingers: new THREE.MeshStandardMaterial({ color: '#e0b25a', roughness: 0.28, metalness: 1 }),
      chips: new THREE.MeshStandardMaterial({ color: '#121316', roughness: 0.42, metalness: 0.2 }),
      labels: new THREE.MeshStandardMaterial({ map: labelMap, roughness: 0.45, metalness: 0.1 }),
      center: new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.35, metalness: 0.35 }),
      passives: new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: 0.5, metalness: 0.2 }),
      pads: new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: 0.3, metalness: 1 }),
    }
    return { geometries, materials, labelMap }
  }, [])

  useEffect(() => {
    return () => {
      Object.values(parts.geometries).forEach((g) => g.dispose())
      Object.values(parts.materials).forEach((m) => m.dispose())
      parts.labelMap.dispose()
    }
  }, [parts])

  return (
    <group>
      {(Object.keys(parts.geometries) as (keyof typeof parts.geometries)[]).map((key) => (
        <mesh
          key={key}
          geometry={parts.geometries[key]}
          material={parts.materials[key]}
          castShadow={key === 'board' || key === 'chips' || key === 'center'}
          receiveShadow={key === 'board'}
        />
      ))}
    </group>
  )
}

/** Data lanes running from each DRAM chip down to the gold fingers. */
function DataLanes({ timeRef }: { timeRef: React.MutableRefObject<number> }) {
  const { geometry, material } = useMemo(() => {
    const positions: number[] = []
    const uvs: number[] = []
    const lanes: number[] = []
    const indices: number[] = []
    let lane = 0
    for (const cx of CHIP_XS) {
      for (let i = 0; i < 6; i++) {
        const x0 = cx - 0.075 + i * 0.03
        const x1 = x0 + (cx < 0 ? -0.012 : 0.012)
        const z0 = CHIP_Z + CHIP_D / 2
        const z1 = FINGER_Z0
        const steps = 16
        const base = positions.length / 3
        for (let s = 0; s <= steps; s++) {
          const u = s / steps
          const z = lerp(z0, z1, u)
          const wiggle = Math.sin(u * Math.PI * 2) * 0.003
          const x = lerp(x0, x1, smoothstep(0.2, 0.8, u)) + wiggle
          positions.push(x - 0.007, TOP + 0.002, z, x + 0.007, TOP + 0.002, z)
          uvs.push(0, u, 1, u)
          lanes.push(lane, lane)
          if (s < steps) {
            const a = base + s * 2
            indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
          }
        }
        lane++
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geometry.setAttribute('aLane', new THREE.Float32BufferAttribute(lanes, 1))
    geometry.setIndex(indices)

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aLane;
        varying vec2 vUv;
        varying float vLane;
        void main() {
          vUv = uv;
          vLane = aLane;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying float vLane;
        uniform float uTime;
        uniform float uOn;
        void main() {
          float seed = fract(sin(vLane * 12.9898) * 43758.5453);
          float head = fract(uTime * (1.6 + seed) + seed);
          float d = vUv.y - head;
          float pulse = exp(-abs(d) * 9.0) + (d < 0.0 ? exp(d * 4.0) * 0.35 : 0.0);
          float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float glow = (0.3 + pulse * 1.4 * uOn) * edge;
          vec3 col = mix(vec3(0.55, 0.38, 0.16), vec3(1.0, 0.7, 0.22) * 2.2, clamp(pulse * uOn, 0.0, 1.0));
          gl_FragColor = vec4(col * glow, clamp(glow, 0.0, 1.0));
        }
      `,
    })
    return { geometry, material }
  }, [])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  useFrame(() => {
    const t = timeRef.current
    material.uniforms.uTime.value = t
    material.uniforms.uOn.value = smoothstep(0.45, 0.8, t)
  })

  return <mesh geometry={geometry} material={material} />
}

function ChipGlow({ timeRef }: { timeRef: React.MutableRefObject<number> }) {
  const light = useRef<THREE.PointLight>(null)
  const led = useRef<THREE.MeshStandardMaterial>(null)

  useFrame(() => {
    const t = timeRef.current
    const on = smoothstep(0.4, 0.8, t)
    if (light.current) {
      light.current.position.x = lerp(-1.1, 1.1, smoothstep(0.3, 1.8, t))
      light.current.intensity = 0.6 + on * 1.4
    }
    if (led.current) led.current.emissiveIntensity = 0.2 + on * 4
  })

  return (
    <>
      <pointLight ref={light} position={[-1.1, 0.22, 0.05]} color="#FFC46B" distance={1.1} />
      <mesh position={[0.13, TOP + 0.012, 0.12]}>
        <boxGeometry args={[0.03, 0.014, 0.02]} />
        <meshStandardMaterial ref={led} color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.2} />
      </mesh>
    </>
  )
}

function CameraRig({
  timeRef,
  phone,
}: {
  timeRef: React.MutableRefObject<number>
  phone: boolean
}) {
  const { camera, size, scene } = useThree()

  useFrame(() => {
    const t = timeRef.current
    const aspect = size.width / Math.max(1, size.height)
    const fit = phone
      ? fitDistance(34, aspect, 1.7, 2.3, 1.12)
      : fitDistance(34, aspect, DIMM.width, 1.25, 1.3)
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = fit * 1.6
      scene.fog.far = fit * 4
    }

    const enter = easeOutCubic(t / 0.8)
    const glide = smoothstep(0.5, 1.9, t)
    const leave = smoothstep(1.8, 2.6, t)

    const polar = lerp(lerp(0.95, 0.85, enter), 0.7, glide)
    const yaw = phone ? lerp(0.12, -0.1, glide) : lerp(0.3, -0.2, glide)
    const dist = fit * lerp(lerp(1.12, 1.0, enter), 0.94, glide) * lerp(1, 1.12, leave)
    const lookY = lerp(0.02, phone ? 0.1 : 0.16, glide)

    const horiz = Math.cos(polar) * dist
    camera.position.set(Math.sin(yaw) * horiz, Math.sin(polar) * dist, Math.cos(yaw) * horiz)
    camera.lookAt(0, lookY, 0)
    camera.updateMatrixWorld()
  })

  return null
}

function ModuleRig({ timeRef, syncRef, phone }: IntroSceneProps) {
  const group = useRef<THREE.Group>(null)
  const origin = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera }) => {
    const t = timeRef.current
    if (!group.current) return
    const tilt = THREE.MathUtils.degToRad(18)
    const yaw = (phone ? 1.05 : 0.1) + t * 0.05
    group.current.rotation.set(tilt, yaw, phone ? 0 : 0.03)
    group.current.updateMatrixWorld(true)
    origin.set(0, TOP + 0.04, -0.02).applyMatrix4(group.current.matrixWorld)
    syncRef.current.leaveOrigin.copy(origin)
    syncRef.current.camera = camera
  })

  return (
    <group ref={group}>
      <Ddr5Module />
      <DataLanes timeRef={timeRef} />
      <ChipGlow timeRef={timeRef} />
    </group>
  )
}

function BenchFloor() {
  const fade = useMemo(() => {
    const size = 128
    const data = new Uint8Array(size * size * 4)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const r = Math.hypot(x / (size - 1) - 0.5, y / (size - 1) - 0.5) * 2
        const v = Math.round(255 * (1 - smoothstep(0.25, 0.95, r)))
        data.fill(v, (y * size + x) * 4, (y * size + x) * 4 + 4)
      }
    }
    const texture = new THREE.DataTexture(data, size, size)
    texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true
    return texture
  }, [])

  useEffect(() => () => fade.dispose(), [fade])

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]} receiveShadow>
      <circleGeometry args={[5, 64]} />
      <meshStandardMaterial
        color="#060709"
        roughness={0.95}
        metalness={0}
        envMapIntensity={0.25}
        alphaMap={fade}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}

/** Compile every material in parallel before the first draw. */
function RenderGate({
  timeRef,
  onBoardReady,
}: {
  timeRef: React.MutableRefObject<number>
  onBoardReady: () => void
}) {
  const { gl, scene, camera } = useThree()
  const compiledRef = useRef(false)
  const drawnRef = useRef(false)

  useEffect(() => {
    let timer = 0
    // Wait a tick so StudioEnvironment has attached its map.
    timer = window.setTimeout(() => {
      const materials = gl.compile(scene, camera)
      const poll = () => {
        materials.forEach((material) => {
          const props = gl.properties.get(material) as { currentProgram?: { isReady: () => boolean } }
          if (!props.currentProgram || props.currentProgram.isReady()) materials.delete(material)
        })
        if (materials.size === 0) compiledRef.current = true
        else timer = window.setTimeout(poll, 10)
      }
      poll()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [camera, gl, scene])

  // Priority 1 takes over rendering, so nothing draws until the shaders are ready.
  useFrame(() => {
    if (!compiledRef.current || timeRef.current > 2.35) return
    gl.render(scene, camera)
    if (!drawnRef.current) {
      drawnRef.current = true
      onBoardReady()
    }
  }, 1)

  return null
}

export default function IntroScene(props: IntroSceneProps) {
  return (
    <>
      <color attach="background" args={['#07090c']} />
      <fog attach="fog" args={['#07090c', 4.5, 11]} />
      <StudioEnvironment />
      <ambientLight intensity={props.phone ? 0.35 : 0.25} />
      <directionalLight
        position={[2.4, 3.6, 2.1]}
        intensity={props.phone ? 1.9 : 1.7}
        color="#FFF4DE"
        castShadow={!props.phone}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
      />
      <directionalLight position={[-2.2, 1.4, -1.6]} intensity={0.45} color="#8FB4D8" />
      {!props.phone && <BenchFloor />}
      <CameraRig timeRef={props.timeRef} phone={props.phone} />
      <ModuleRig {...props} />
      <RenderGate timeRef={props.timeRef} onBoardReady={props.onBoardReady} />
    </>
  )
}
