import { join } from 'node:path'
import { flipFuses, FuseVersion, FuseV1Options } from '@electron/fuses'
import { packager } from '@electron/packager'
import electron from 'electron/package.json' with { type: 'json' }

// Keep the installed app in desktop mode even when its parent is an Electron terminal.
async function configureRuntime({ buildPath, platform }) {
  const binary = { darwin: 'Electron.app', win32: 'electron.exe', linux: 'electron' }[platform]
  await flipFuses(join(buildPath, binary), {
    version: FuseVersion.V1,
    resetAdHocDarwinSignature: platform === 'darwin',
    [FuseV1Options.RunAsNode]: false,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.OnlyLoadAppFromAsar]: true,
  })
}

const [output] = await packager({
  dir: 'dist',
  out: 'release',
  name: 'Polaris',
  appBundleId: 'com.baqiwaqi.polaris',
  electronVersion: electron.version,
  afterExtract: [configureRuntime],
  asar: true,
  overwrite: true,
  prune: false,
})
process.stdout.write(`Packaged Polaris in ${output}\n`)
