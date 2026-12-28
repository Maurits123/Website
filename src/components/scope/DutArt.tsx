import React from 'react'
import type { DutCartridgeId } from '@/data/portfolio'

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function DdrArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full">
      <rect x="14" y="16" width="132" height="68" rx="5" {...stroke} />
      <rect x="22" y="24" width="116" height="46" rx="2" {...stroke} />
      <rect x="62" y="32" width="36" height="30" rx="2" {...stroke} />
      <rect x="30" y="30" width="22" height="16" rx="1.5" {...stroke} />
      <rect x="30" y="50" width="22" height="16" rx="1.5" {...stroke} />
      <rect x="108" y="30" width="22" height="16" rx="1.5" {...stroke} />
      <rect x="108" y="50" width="22" height="16" rx="1.5" {...stroke} />
      {[-40, -28, -16, -4, 8, 20, 32, 44].map((dx) => (
        <rect
          key={dx}
          x={80 + dx}
          y="70"
          width="6"
          height="10"
          rx="0.6"
          fill="#C9A15A"
          stroke="none"
        />
      ))}
      <circle cx="128" cy="28" r="2.2" fill="#C84B0F" stroke="none" />
    </svg>
  )
}

function MemsArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full">
      <circle cx="80" cy="52" r="32" {...stroke} />
      <circle cx="80" cy="52" r="24" {...stroke} />
      <circle cx="80" cy="52" r="12" {...stroke} />
      <circle cx="80" cy="52" r="4.5" fill="#C9A15A" stroke="none" />
      <path d="M80 20 V12" {...stroke} />
      <path d="M68 14 H92" {...stroke} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4
        return (
          <circle
            key={i}
            cx={80 + Math.cos(a) * 24}
            cy={52 + Math.sin(a) * 24}
            r="2.1"
            {...stroke}
          />
        )
      })}
      <path d="M48 84 H112" {...stroke} />
    </svg>
  )
}

function MiniPcArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full">
      <rect x="28" y="18" width="104" height="64" rx="8" {...stroke} />
      <circle cx="80" cy="46" r="16" {...stroke} />
      <circle cx="80" cy="46" r="8" {...stroke} />
      <rect x="62" y="70" width="36" height="5" rx="1" fill="#C84B0F" stroke="none" />
      <rect x="38" y="68" width="14" height="8" rx="1" {...stroke} />
      <rect x="108" y="69" width="10" height="6" rx="1" {...stroke} />
    </svg>
  )
}

function MonographArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full">
      <path d="M38 16 H124 V86 H38 Z" {...stroke} />
      <path d="M38 16 C30 16 26 21 26 28 V78 C26 83 30 86 38 86" {...stroke} />
      <path d="M46 16 V86" {...stroke} />
      <path d="M58 28 H112" {...stroke} />
      <path d="M58 36 H98" {...stroke} />
      <circle cx="86" cy="60" r="13" {...stroke} />
      <circle cx="86" cy="60" r="7" {...stroke} />
      <circle cx="93" cy="54" r="2" fill="#C9A15A" stroke="none" />
      <path d="M116 72 L122 86" stroke="#C84B0F" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export default function DutArt({ id }: { id: DutCartridgeId }) {
  if (id === 'ddr-module') return <DdrArt />
  if (id === 'mems-probe') return <MemsArt />
  if (id === 'sofa-minipc') return <MiniPcArt />
  if (id === 'dune-monograph') return <MonographArt />
  return null
}
