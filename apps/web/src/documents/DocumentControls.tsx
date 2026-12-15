import { CircleAlert, X } from 'lucide-react'
import { IconButton } from '#controls/IconButton.tsx'
import type { Documents } from '#documents/types.ts'
import { Button } from '#shadcn/ui/button.tsx'

export function DocumentControls({ files, reload }: { files: Documents; reload?: () => void }) {
  return (
    <>
      <input
        ref={files.input}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) {
            void files.openCopy(file)
          }
          e.target.value = ''
        }}
      />
      {files.issue && (
        <div
          className="flex flex-wrap items-center justify-center gap-[10px] bg-warning px-[14px] py-[5px] text-center text-warning-foreground max-[740px]:gap-y-[5px] max-[740px]:text-[12px]"
          role="alert"
        >
          <CircleAlert />
          <span className="max-w-full wrap-anywhere">{files.issue}</span>
          {reload && files.active.disk && (
            <Button variant="link" className="text-inherit underline" onClick={reload}>
              Reload file
            </Button>
          )}
          {reload && (
            <Button variant="link" className="text-inherit underline" onClick={() => files.save(true)}>
              Save as…
            </Button>
          )}
          <IconButton label="Dismiss warning" onClick={files.dismiss}>
            <X />
          </IconButton>
        </div>
      )}
    </>
  )
}
