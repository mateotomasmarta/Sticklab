import { Callout } from '../../../components/Callout'
import { useEditorStore } from '../editorStore'
import { frameAt } from '../playback'

/** Consigna del paso durante su pausa en la vista previa, abajo de la pizarra. */
export function PreviewInstruction() {
  const step = useEditorStore((state) => {
    if (state.previewTime === null) return null
    const frame = frameAt(state.animation, state.previewTime)
    return frame.paused ? state.animation.steps[frame.stepIndex] : null
  })
  if (!step?.instruction) return null
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 flex justify-center">
      <Callout
        title={step.name || 'Consigna del paso'}
        className="max-w-xl shadow-lg"
      >
        {step.instruction}
      </Callout>
    </div>
  )
}
