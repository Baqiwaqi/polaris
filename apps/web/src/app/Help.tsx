import { ArrowRight, CircleHelp, FileText, Link2, FolderOpen, MousePointer2 } from 'lucide-react'
import { Modal } from '#shared/controls.tsx'
import { modifierKey } from '#controls/shortcuts.ts'
import { Button } from '#shared/ui/button.tsx'

const shortcuts = [
  ['Add feature', 'N'],
  ['Link features', 'L'],
  ['Open JSON', `${modifierKey} O`],
  ['Save JSON', `${modifierKey} S`],
  ['Find feature', `${modifierKey} K`],
  ['Undo', `${modifierKey} Z`],
  ['Fit to screen', '0'],
  ['Stop linking', 'Esc'],
]

export function Help({ close }: { close: () => void }) {
  return (
    <Modal title="Using Polaris" close={close}>
      <div className="guide">
        <p>
          <MousePointer2 />
          Click a feature to see its details. Drag a card to move it, drag the background to pan and scroll to
          zoom.
        </p>
        <p>
          <Link2 />
          Select a feature, press L and choose the other feature. You can also click the chain icon and pick
          both features. Click a line to edit a link. In the List, press L to open the link form.
        </p>
        <p>
          <ArrowRight />A solid line shows a direct link. A dashed line shows a loose link where the next step
          can wait.
        </p>
        <p>
          <CircleHelp />
          Click a yellow question mark to review a design question. Add your own questions to features or
          links. Enable suggestions in the Questions tab.
        </p>
        <p>
          <FileText />
          Switch to Technical, then click the pencil to describe the implementation. Record the files and
          functions you reviewed.
        </p>
        <p>
          <FolderOpen />
          Open and save projects as JSON. Choose Reload file to load changes made outside Polaris.
        </p>
        <h3>Keyboard shortcuts</h3>
        <dl className="shortcuts">
          {shortcuts.map(([action, keys]) => (
            <div key={action}>
              <dt>{action}</dt>
              <dd>
                <kbd>{keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="form-end">
        <span className="spacer" />
        <Button onClick={close}>Got it</Button>
      </div>
    </Modal>
  )
}
