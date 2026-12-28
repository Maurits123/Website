import * as THREE from 'three'
import { OSCILLOSCOPE_FRAGMENT_SHADER } from '@/components/scope/oscilloscopeGlsl'

export { OSCILLOSCOPE_FRAGMENT_SHADER }

export const OSCILLOSCOPE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export function createOscilloscopeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: OSCILLOSCOPE_VERTEX_SHADER,
    fragmentShader: OSCILLOSCOPE_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uMode: { value: 0 },
      uPrevMode: { value: 0 },
      uMix: { value: 1 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uCleanroom: { value: 0 },
    },
  })
}
