import { Help } from '#app/Help.tsx'
import { useWorkspace, useWorkspaceState } from '#app/workspace/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { useShowOnMap } from '#app/workspace/useSelection.ts'
import { Modal, ModalFooter } from '#controls/Modal.tsx'
import { BatchEditor } from '#design/BatchEditor.tsx'
import { FeatureEditor } from '#design/FeatureEditor.tsx'
import { FeatureSearch } from '#design/FeatureSearch.tsx'
import { LinkEditor } from '#design/LinkEditor.tsx'
import { blank, removeLink, titleOf } from '#design/project.ts'
import { ProjectEditor } from '#design/ProjectEditor.tsx'
import { StorageSettings } from '#documents/StorageSettings.tsx'

export function EditorDialogs() {
  const { project: p, files } = useWorkspace()
  const dialog = useWorkspaceState((s) => s.dialog)
  const { close, confirmDelete } = useEditor()
  const { commit } = useHistory()
  const showOnMap = useShowOnMap()
  if (!dialog) {
    return null
  }
  const base = { p, close, save: commit }
  switch (dialog.kind) {
    case 'feature':
      return (
        <FeatureEditor
          {...base}
          feature={dialog.value}
          save={(next, message, id) => {
            commit(next, message)
            if (id && !p.features.some((f) => f.id === id)) {
              showOnMap(id)
            }
          }}
        />
      )
    case 'batch':
      return (
        <BatchEditor
          {...base}
          save={(next, message) => {
            commit(next, message)
            showOnMap('')
          }}
        />
      )
    case 'link': {
      const link = dialog.value
      return (
        <LinkEditor
          {...base}
          link={link}
          remove={() =>
            confirmDelete({
              label: 'Link',
              text: `${titleOf(p, link.from)} and ${titleOf(p, link.to)} will stay on the map.`,
              confirm: () => commit(removeLink(p, link.id), 'Link deleted'),
            })
          }
        />
      )
    }
    case 'search':
      return (
        <FeatureSearch
          p={p}
          close={close}
          select={(id) => {
            close()
            showOnMap(id)
          }}
        />
      )
    case 'help':
      return <Help close={close} />
    case 'settings':
      return <StorageSettings storage={files.storage} open={files.open} close={close} />
    case 'confirm':
      return (
        <Modal title={'Delete ' + dialog.item.label + '?'} close={close}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              dialog.item.confirm()
            }}
          >
            <p>{dialog.item.text}</p>
            <ModalFooter submit="Delete" danger cancel={close} />
          </form>
        </Modal>
      )
    case 'discard':
      return (
        <Modal title="Unsaved changes" close={close}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              close()
              void files[dialog.action]()
            }}
          >
            <p>Continuing will discard your changes to {p.name}. Choose Cancel to save a copy first.</p>
            <ModalFooter
              submit={dialog.action === 'reload' ? 'Reload file' : 'Close project'}
              danger
              cancel={close}
            />
          </form>
        </Modal>
      )
    case 'new':
    case 'rename':
      return (
        <ProjectEditor
          name={dialog.kind === 'rename' ? p.name : undefined}
          close={close}
          save={(name) =>
            dialog.kind === 'rename' ? commit({ ...p, name }, 'Project renamed') : files.add(blank(name))
          }
        />
      )
  }
}
