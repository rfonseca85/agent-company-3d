# Install the 3D Office with an AI

This file is for Claude Code, Codex or another assistant that is installing the office for someone. Follow the steps in order, on that person's computer. Speak to them in their own language.

## What will change

Tell the person this before step 3. If they already asked for the full install, you can go ahead.

- **Activity notices:** added to `~/.claude/settings.json` and `~/.codex/hooks.json`, with a backup next to each file. They let the characters show what Claude Code and Codex are doing.
- **The `company` skill:** goes to `~/.claude/skills/company` and `~/.agents/skills/company`. It only works when the person calls it.
- **The office:** stays open in the background at http://127.0.0.1:4517 and only serves this computer. Its data is kept in `~/.agent-company-3d`.

No API key, `sudo` or `npm install` is needed.

## Steps

1. Check the system and Node.js. It must be Mac or Linux, with Node.js 20 or newer and `git`.

       node --version

   If Node.js is missing, ask the person to install it from https://nodejs.org, then continue. On a Mac it may also be at `/opt/homebrew/bin/node`.

2. Download it to a folder that will stay where it is, because the notices and the skill use that path.

       git clone https://github.com/rfonseca85/agent-company-3d.git ~/agent-company-3d

   If the folder already exists and holds this project, update it with `git -C ~/agent-company-3d pull`.

3. Install and open everything.

       node ~/agent-company-3d/server/cli.mjs install

   In Codex, run this command outside the sandbox, with the person's permission: it writes to their home folder and opens a local program.

4. Check it. The first command should answer `200`. The others should list the skill's files, only for the programs the person has.

       curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4517/
       ls ~/.claude/skills/company
       ls ~/.agents/skills/company

   If the command in step 3 says that a program was not found, the person does not use that program, and that is fine.

5. Tell the person what only they can do:
   - Create the company at http://127.0.0.1:4517 and choose its work folder.
   - Check under **Claude and Codex connections** that their account is connected. If it is not, the screen shows the command to sign in.
   - Open a new conversation in Claude Code and type `/company` followed by a request.
   - In Codex, trust the notices with `/hooks` or in Settings > Hooks, then type `$company` followed by a request.

Do not create the company, sign in to accounts or trust the notices on the person's behalf.

## If something goes wrong

- **"Another program is using port 4517"**: run step 3 with another port and keep that choice: `OFFICE_PORT=4518 node ~/agent-company-3d/server/cli.mjs install`.
- **"There is already another skill called company"**: the person's own skill was left as it was. Ask what they prefer before touching it.
- **The office does not open:** read `~/.agent-company-3d/office.log`.
- **The folder was moved:** run step 3 again from the new folder.

## Undo

    node ~/agent-company-3d/server/cli.mjs uninstall

This removes the notices, the skill and the start-with-the-Mac option, and closes the office. The companies stay in `~/.agent-company-3d`, and the person decides whether to delete them.
