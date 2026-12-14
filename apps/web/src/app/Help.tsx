import { ArrowRight, CircleHelp, FileText, Link2, MousePointer2, Plus, Search } from 'lucide-react'
import { Modal } from '#shared/controls.tsx'
import { Button } from '#shared/ui/button.tsx'

export function Help({ close }: { close: () => void }) {
  return (
    <Modal title="Using Polaris" close={close}>
      <div className="guide">
        <p>
          <MousePointer2 />
          Click a feature to see its details. Drag a card to move it or drag the background to pan the map.
        </p>
        <p>
          <Link2 />
          Select the chain icon, then click two features to link them. Click a line to edit the link.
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
          <Plus />
          Use Save (Ctrl S or ⌘ S) to write your map to JSON. Use Open to read an existing file. Choose Reload
          file to load changes made outside Polaris.
        </p>
        <p>
          <Search />
          Scroll to zoom. Press 0 to fit all features on screen. Search with Ctrl K or ⌘ K. Undo a change with
          Ctrl Z or ⌘ Z.
        </p>
      </div>
      <div className="form-end">
        <span className="spacer" />
        <Button onClick={close}>Got it</Button>
      </div>
    </Modal>
  )
}
