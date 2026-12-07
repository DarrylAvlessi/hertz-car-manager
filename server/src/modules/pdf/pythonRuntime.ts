import { execFile } from "node:child_process"

import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

export async function resolvePython(): Promise<string> {
  const configuredPath = process.env.PYTHON_PATH

  const candidates = configuredPath
    ? [configuredPath]
    : [
        "C:\\Python315\\python.exe",

        "C:\\Python314\\python.exe",

        "py",

        "python",

        "python3",
      ]

  for (const candidate of candidates) {
    try {
      const { stdout, stderr } = await execFileAsync(candidate, ["--version"], {
        timeout: 5000,

        windowsHide: true,
      })

      if (/Python 3\./.test(`${stdout} ${stderr}`)) return candidate
    } catch {
      continue
    }
  }

  throw new Error(
    configuredPath
      ? "PYTHON_PATH ne désigne pas un interpréteur Python 3 exécutable."
      : "Python 3 est requis pour générer les PDF. Installez Python, puis les dépendances de server/requirements-pdf.txt.",
  )
}
