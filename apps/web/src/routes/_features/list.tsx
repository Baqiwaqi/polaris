import { createFileRoute } from '@tanstack/react-router'
import { useWorkspace } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useSelection } from '#app/workspace/useSelection.ts'
import { FeatureList } from '#design/FeatureList.tsx'
import { useFeatureShortcuts } from '#design/useFeatureShortcuts.ts'

export const Route = createFileRoute('/_features/list')({ component: ListRoute })

function ListRoute() {
  const { project, questions, files } = useWorkspace()
  const { addFeature, addLink } = useEditor()
  const { selected, select } = useSelection()
  useFeatureShortcuts({ add: addFeature, link: addLink, busy: files.busy })
  return <FeatureList p={project} qs={questions} selected={selected} select={select} />
}
