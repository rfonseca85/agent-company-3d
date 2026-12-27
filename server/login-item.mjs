// Opens the office when the person signs in to the Mac, the same way as a double click. Only a file in the person's own LaunchAgents folder.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'
const xml = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), NAME = 'agent-company-3d.open', OPEN = fileURLToPath(new URL('../Open Office.command', import.meta.url))
export const loginFile = (home = os.homedir()) => path.join(home, 'Library/LaunchAgents', NAME + '.plist')
/** On only when the file opens this copy of the office. */
export const opensAtLogin = ({ home, so = process.platform, open = OPEN } = {}) => { let t = ''; try { t = fs.readFileSync(loginFile(home), 'utf8') } catch { } return { can: so == 'darwin', isOn: t.includes(`<string>${xml(open)}</string>`) } }
export function atLogin(connect, { home, so = process.platform, open = OPEN } = {}) {
  const f = loginFile(home); if (!connect) { fs.rmSync(f, { force: true }); return } if (so != 'darwin') return 'This only works on a Mac.'; if (!fs.existsSync(open)) return 'I could not find the file Open Office.command.'
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${NAME}</string>
<key>ProgramArguments</key><array><string>/usr/bin/open</string><string>${xml(open)}</string></array>
<key>RunAtLoad</key><true/>
</dict></plist>
`)
}
