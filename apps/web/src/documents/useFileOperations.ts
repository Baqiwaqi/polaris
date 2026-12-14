import { useEffect, useRef, useState, type RefObject } from 'react'
import { FileConflict, type DiskFile } from '#documents/files.ts'

export function useFileOperations(file: DiskFile | undefined) {
  const [issue, report] = useState('')
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const cancelCheck = useFileConflict(file, running, report)

  async function run(action: () => Promise<void>) {
    if (running.current) {
      return
    }
    cancelCheck()
    running.current = true
    setBusy(true)
    try {
      await action()
    } catch (error) {
      if (error instanceof DOMException) {
        if (error.name !== 'AbortError') {
          report('Cannot access the file. Check its permissions or save a copy.')
        }
      } else {
        report(error instanceof Error ? error.message : 'The file operation failed.')
      }
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return { busy, issue, run, report, dismiss: () => report('') }
}

function useFileConflict(
  file: DiskFile | undefined,
  running: RefObject<boolean>,
  report: (message: string) => void,
) {
  // An older focus check must never replace a newer file operation's result.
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
        const text = await (await file.handle.getFile()).text()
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
