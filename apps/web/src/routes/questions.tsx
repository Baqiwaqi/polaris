import { createFileRoute } from '@tanstack/react-router'
import { useWorkspace } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { useShowOnMap } from '#app/workspace/useSelection.ts'
import { QuestionsView } from '#review/QuestionsView.tsx'

export const Route = createFileRoute('/questions')({ component: QuestionsRoute })

function QuestionsRoute() {
  const { project, questions } = useWorkspace()
  const editor = useEditor()
  const { commit } = useHistory()
  const showOnMap = useShowOnMap()
  function toggleSuggestions() {
    const suggestions = project.suggestions === false
    commit(
      { ...project, suggestions },
      suggestions ? 'Suggested questions enabled' : 'Suggested questions disabled',
    )
  }
  return (
    <QuestionsView
      p={project}
      qs={questions}
      toggleSuggestions={toggleSuggestions}
      question={editor.decide}
      add={() => editor.ask()}
      show={showOnMap}
    />
  )
}
