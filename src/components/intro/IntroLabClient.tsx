'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import type { ParsedThesis } from '@/lib/thesis'
import ValidationBenchWorkspace from '@/components/ValidationBenchWorkspace'
import { useBench } from '@/components/BenchContext'
import PowerOnIntro from './PowerOnIntro'
import { PCB_GLB_PATH } from './introTimeline'

export default function IntroLabClient({ thesis }: { thesis: ParsedThesis }) {
  const { inspectArtifact } = useBench()
  const [playId, setPlayId] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    inspectArtifact('business-card-pcb', 1)
    useGLTF.preload(PCB_GLB_PATH)
  }, [inspectArtifact])

  const handleFinished = useCallback(() => {
    setPlaying(false)
  }, [])

  return (
    <>
      <ValidationBenchWorkspace thesis={thesis} />
      {playing && <PowerOnIntro key={playId} onFinished={handleFinished} />}
      {!playing && (
        <button
          type="button"
          onClick={() => {
            setPlayId((id) => id + 1)
            setPlaying(true)
          }}
          className="fixed bottom-4 right-4 z-50 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider shadow-md"
        >
          Replay power-on
        </button>
      )}
    </>
  )
}
