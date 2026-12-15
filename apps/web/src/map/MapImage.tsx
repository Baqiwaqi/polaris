import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { Project } from '#design/project.ts'
import { MapScene } from '#map/MapScene.tsx'
import { imageFrame } from '#map/viewport.ts'

function mapSvg(project: Project, frame: ReturnType<typeof imageFrame>) {
  const { w, h, width, height, offset } = frame
  const host = document.createElement('div')
  const root = createRoot(host)
  // The standalone app includes its theme, map styles and font in inline stylesheets.
  const styles = Array.from(document.head.querySelectorAll('style'), (style) => style.textContent).join('\n')
  try {
    flushSync(() => {
      root.render(
        <svg width={width} height={height} viewBox={`0 0 ${w} ${h}`}>
          <style>{styles}</style>
          <foreignObject width={w} height={h}>
            <div className="canvas" style={{ width: w, height: h, backgroundSize: '22px 22px' }}>
              <MapScene p={project} offset={offset} />
            </div>
          </foreignObject>
        </svg>,
      )
    })
    return new XMLSerializer().serializeToString(host.firstElementChild!)
  } finally {
    root.unmount()
  }
}

export async function mapPng(project: Project) {
  const frame = imageFrame(project.features)
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mapSvg(project, frame))
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = frame.width
  canvas.height = frame.height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Cannot create a drawing surface.')
  }
  context.drawImage(image, 0, 0)
  const png = canvas.toDataURL('image/png')
  if (!png.startsWith('data:image/png')) {
    throw new Error('Cannot encode the mind map as a PNG.')
  }
  return png
}
