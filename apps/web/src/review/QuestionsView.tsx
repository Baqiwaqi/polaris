import { useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleCheck, Plus } from 'lucide-react'
import { Glyph } from '#design/Glyph.tsx'
import type { Project, Question } from '#design/project.ts'
import { Checkbox } from '#shared/ui/checkbox.tsx'
import { Button } from '#shared/ui/button.tsx'

export function QuestionsView({
  p,
  qs,
  question,
  add,
  show,
  toggleSuggestions,
}: {
  toggleSuggestions: () => void
  p: Project
  qs: Array<Question>
  question: (q: Question) => void
  add: () => void
  show: (id: string) => void
}) {
  const [done, setDone] = useState(false)
  const list = qs.filter((q) => !!q.answer === done)
  return (
    <section className="page questions-page">
      <div className="page-inner">
        <div className="page-heading">
          <h1>Design questions</h1>
          <span className="spacer" />
          <Button variant="outline" onClick={add}>
            <Plus />
            Add question
          </Button>
        </div>
        <div className="question-tabs">
          <button type="button" className={!done ? 'active' : ''} onClick={() => setDone(false)}>
            Open <span className="count">{qs.filter((q) => !q.answer).length}</span>
          </button>
          <button type="button" className={done ? 'active' : ''} onClick={() => setDone(true)}>
            Decisions <span className="count">{qs.filter((q) => q.answer).length}</span>
          </button>
        </div>
        <label className="check-label suggestion-toggle">
          <Checkbox checked={p.suggestions !== false} onCheckedChange={toggleSuggestions} />
          Suggest questions about links and shared data
        </label>
        <div className="question-list">
          {list.map((q) => {
            const f = p.features.find((n) => n.id === q.owner)!
            return (
              <article key={q.id}>
                <button
                  type="button"
                  className="question-owner"
                  title="Show on map"
                  onClick={() => show(f.id)}
                >
                  <Glyph name={f.icon} size={27} />
                  {f.name}
                  <ArrowUpRight />
                </button>
                {!p.questions.some((item) => item.id === q.id) && (
                  <small className="suggestion-label">Suggested question</small>
                )}
                <button type="button" className="full-question" onClick={() => question(q)}>
                  <h3>{q.text}</h3>
                  {(q.reason || q.answer) && <p>{q.answer || q.reason}</p>}
                  <b>
                    {done ? (
                      <>
                        <Check />
                        Edit decision
                      </>
                    ) : (
                      <>
                        Answer <ArrowRight />
                      </>
                    )}
                  </b>
                </button>
              </article>
            )
          })}
          {!list.length && (
            <div className="empty-list">
              <CircleCheck />
              <h2>{done ? 'No decisions yet' : 'No open design questions'}</h2>
              <Button variant="link" onClick={() => show('')}>
                <ArrowLeft />
                Back to map
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
