import { createFileRoute } from '@tanstack/react-router'
import { useWorkspace } from '#app/Workspace.tsx'
import { useSelection } from '#app/workspace/useSelection.ts'
import { FeatureList } from '#design/FeatureList.tsx'

export const Route = createFileRoute('/_features/list')({ component: ListRoute })

function ListRoute() {
  const { project, questions } = useWorkspace()
  const { selected, select } = useSelection()
  return <FeatureList p={project} qs={questions} selected={selected} select={select} />
}
