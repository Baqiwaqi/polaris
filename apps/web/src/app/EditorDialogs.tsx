import { Help } from '#app/Help.tsx'
import { useWorkspace, useWorkspaceState } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { useLayer, useShowOnMap } from '#app/workspace/useSelection.ts'
import { BatchEditor } from '#design/BatchEditor.tsx'
import { FeatureEditor } from '#design/FeatureEditor.tsx'
import { FeatureSearch } from '#design/FeatureSearch.tsx'
import { LinkEditor } from '#design/LinkEditor.tsx'
import { blank, removeLink, titleOf } from '#design/project.ts'
import { ProjectEditor } from '#design/ProjectEditor.tsx'
import { DecisionEditor } from '#review/DecisionEditor.tsx'
import { QuestionEditor } from '#review/QuestionEditor.tsx'
import { Confirm, Footer, Modal } from '#shared/controls.tsx'

export function EditorDialogs() {
  const { project: p, files } = useWorkspace()
  const dialog = useWorkspaceState((s) => s.dialog)
  const { technical, setLayer } = useLayer()
  const { open, close, confirmDelete } = useEditor()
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
          technical={technical}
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
            setLayer('function')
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
    case 'ask':
      return <QuestionEditor {...base} owner={dialog.owner} question={dialog.question} />
    case 'decision': {
      const question = dialog.value
      return (
        <DecisionEditor
          {...base}
          q={question}
          edit={() => open({ kind: 'ask', owner: question.owner, question })}
          remove={() =>
            confirmDelete({
              label: 'Question',
              text: 'This will remove the question from the list.',
              confirm: () =>
                commit(
                  { ...p, questions: p.questions.filter((q) => q.id !== question.id) },
                  'Question deleted',
                ),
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
    case 'confirm':
      return <Confirm item={dialog.item} close={close} />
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
            <Footer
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
          p={p}
          rename={dialog.kind === 'rename'}
          close={close}
          save={(name) =>
            dialog.kind === 'rename' ? commit({ ...p, name }, 'Project renamed') : files.add(blank(name))
          }
        />
      )
  }
}
