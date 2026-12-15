import { useEffect, useRef, useState, type RefObject } from 'react'
import { FileConflict, readText, type DiskFile } from '#documents/files.ts'

export function useFileOperations(file: DiskFile | undefined) {
  const [issue, report] = useState('')
  const [operation, setOperation] = useState<'manual' | 'automatic'>()
  const running = useRef(false)
  const cancelCheck = useFileConflict(file, running, report)

  async function run(action: () => Promise<void>, backgroundError?: (message: string) => void) {
    if (running.current) {
      return
    }
    cancelCheck()
    running.current = true
    setOperation(backgroundError ? 'automatic' : 'manual')
    try {
      await action()
    } catch (error) {
      if (!backgroundError && error instanceof DOMException && error.name === 'AbortError') {
        return
      }
      const notify = backgroundError ?? report
      notify(
        error instanceof DOMException
          ? 'Cannot access the file. Check its permissions or save a copy.'
          : error instanceof Error
            ? error.message
            : 'The file operation failed.',
      )
    } finally {
      running.current = false
      setOperation(undefined)
    }
  }

  return {
    busy: !!operation,
    blocking: operation === 'manual',
    issue,
    run,
    report,
    dismiss: () => report(''),
  }
}

function useFileConflict(
  file: DiskFile | undefined,
  running: RefObject<boolean>,
  report: (message: string) => void,
) {
  const revision = useRef(0)
  function cancelCheck() {
    revision.current++
  }

  useEffect(() => {
    if (!file) {
      return
    }
    const check = async () => {
      if (running.current) {
        return
      }
      const request = ++revision.current
      let message: string
      try {
        const text = await readText(file.handle)
        if (text === file.text) {
          return
        }
        message = new FileConflict().message
      } catch {
        message = 'This file is no longer available. Open it again or save a copy.'
      }
      if (request === revision.current) {
        report(message)
      }
    }
    void check()
    window.addEventListener('focus', check)
    return () => {
      cancelCheck()
      window.removeEventListener('focus', check)
    }
  }, [file, running, report])
  return cancelCheck
}
