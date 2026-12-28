'use client'

import React from 'react'
import { DUT_METADATA, DutCartridgeId } from '@/data/portfolio'
import DutArt from './DutArt'

interface DutCardProps {
  activeDut: DutCartridgeId
  pcbFlipped: boolean
  reducedMotion: boolean
  onFlipPcb: () => void
}

export default function DutCard({
  activeDut,
  pcbFlipped,
  reducedMotion,
  onFlipPcb,
}: DutCardProps) {
  const meta = DUT_METADATA[activeDut]
  const isPcb = activeDut === 'business-card-pcb'

  return (
    <div className={`dut-card ${isPcb ? 'dut-card-pcb' : ''}`}>
      {isPcb ? (
        <button
          type="button"
          onClick={onFlipPcb}
          className="dut-card-art dut-card-art-pcb dut-flip scope-focus"
          aria-label={pcbFlipped ? 'Show NFC PCB front' : 'Show NFC PCB back'}
        >
          <span
            className={`dut-flip-inner ${pcbFlipped ? 'is-flipped' : ''} ${
              reducedMotion ? 'dut-flip-instant' : ''
            }`}
          >
            <span className="dut-flip-face">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nfc-pcb-front.png"
                alt="NFC business-card PCB front, F.Cu"
              />
            </span>
            <span className="dut-flip-face dut-flip-back">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nfc-pcb-back.png"
                alt="NFC business-card PCB back, B.Cu"
              />
            </span>
          </span>
        </button>
      ) : (
        <div className="dut-card-art text-[#d7d2c8]">
          <DutArt id={activeDut} />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-bench-amber">
          {meta.partNumber}
        </div>
        <div className="mt-0.5 truncate font-display text-sm font-semibold text-[#f2efe9]">
          {meta.name}
        </div>
        <p className="mt-0.5 text-[11px] leading-snug text-[#b7bcc8]">{meta.summary}</p>
        {isPcb && (
          <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#8b909c]">
            {pcbFlipped ? 'B.Cu · click card to flip' : 'F.Cu · click card to flip'}
          </div>
        )}
      </div>
    </div>
  )
}
