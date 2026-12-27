# Agent Company 3D

A 3D office where Claude Code and Codex show up as employees. When you use either one, someone on the team goes to their desk and shows what they are doing. You can also send requests from the office itself, to one of them or to both together.

Everything runs on your computer, with your own accounts. No API keys.

![A request typed by the CEO goes to the directors' meeting, then to the teams at their desks, and comes back as a finished delivery](screenshots/demo.gif)

<sub>Recorded in the real app with a sample company and scripted answers, and sped up in places.</sub>

## Install

You need [Node.js](https://nodejs.org) 20 or newer, on Mac or Linux. It is free: you only use your own Claude or OpenAI account, within your plan's limits.

**With an AI.** Paste this into Claude Code or Codex:

> Install the 3D Office on my computer by following this guide: https://github.com/rfonseca85/agent-company-3d/blob/main/INSTALL.md

**In the terminal.** Paste this line:

    git clone https://github.com/rfonseca85/agent-company-3d.git ~/agent-company-3d && node ~/agent-company-3d/server/cli.mjs install

The `install` command does everything at once: it turns on the activity notices, installs the `company` skill in Claude Code and Codex, and opens the office in the background at http://127.0.0.1:4517. Then:

1. **Create a company.** Say what it does and what its rules are, then choose its departments. With one department it gets an office; with two or more, a building. Each one comes with a director, professions, instructions and skills, and you can change any of it. You can have several companies.
2. **Choose the work folder** under **Company details**. Requests made in the office work in that folder. By default they only read files.
3. **Open a new conversation** in Claude Code and type `/company` followed by your request. In Codex, first trust the notices in Settings > Hooks or with the `/hooks` command, then type `$company` followed by your request.

| To | Run in `~/agent-company-3d` |
|---|---|
| Open in a terminal window, without installing anything | `node server/cli.mjs` |
| Open in the background | `node server/cli.mjs background` |
| Close | `node server/cli.mjs close` |
| Update | `git pull && node server/cli.mjs install` |
| Undo everything, keeping your companies | `node server/cli.mjs uninstall` |

On a Mac you can also double-click **Open Office.command**. Notices and skill can be turned on and off separately under **Claude and Codex connections**.

## Where the company lives

Pick the place from the list at the top. You can switch at any time without stopping the work. The top bar also has the light, which can follow your computer's clock, and the characters' speed. The left panel can be collapsed.

- **Island** and **Office**: for a small company with a single team and one general director.
- **Building**: appears when the company has two or more departments. Each one gets a floor with its own director, and the building grows when you add another. **See the building** shows it from outside. Click a floor to go in. To move departments between floors, use **Departments**.
- **CEO floor:** always at the top of the building. It has your office, the directors' meeting room, a bar, a pool table, a fire pit and a garden terrace. Clara works there, and the directors come up for meetings and deliveries.
- **Hacker hub**: a security room. The map, charts and servers are decoration and do not show real data.

Two dogs, Ameixa and Amora, wander around every place. Click to pet them.

![The building from the street, with one floor per department and the CEO's floor on top](screenshots/building.png)

## Follow a request

When you make a new request, in the office or through the `company` skill, the camera goes to whoever has it. It moves to the next person when the work is passed on, changes floors in the building, and ends in your office with the delivery. If several people work at once, it spends a little time with each.

- **Stop:** click **Stop** or **Follow**, drag the scene or change floors. Turning with the buttons and zooming do not stop it.
- **Don't follow automatically:** uncheck **Follow new requests automatically** in the strip shown while the camera follows. The choice is kept in your browser.
- **Follow whenever you like:** use the **Follow** button next to the camera controls, or pick a request under **In progress** in the left panel. Ordinary Claude Code and Codex conversations are listed there too, but the camera does not go to them on its own. The same is true for scheduled requests.

After you update the office, a page that was already open reloads by itself.

## How a request moves

The director receives it. If one person can handle it, the director takes the request to their desk. If it needs more people, the director calls a meeting and hands out the tasks. The meeting is only the scene: the work starts right away. People with the same profession share the work. Independent parts run at the same time, up to 5 at once, and the others wait for what they need. Each person can call in contractors, who appear in the office, help and leave. At the end the director puts everything together and brings it to you, and you approve it or ask for changes.

In the building, Clara, your chief of staff, handles requests that involve more than one department: she chooses which ones take part, gathers the directors and delivers everything together. You can also send a request straight to a department or a person.

When the team lacks a specialty, the director sends a hiring request, which appears under **Waiting for you**. You hire, edit first or decline. You can also hire anyone, at any time.

Next to the request you can choose the **model** and **effort**. The choice applies to the whole request, including scheduled ones. Codex models appear when someone on the team uses Codex.

The result opens in the middle of the screen. From there you approve it, ask for changes or write the next step: whoever delivered it takes the work to the next person. You can also ask Clara for an opinion on the delivery. She does not change other people's work. You can send requests directly to her too.

When the team writes an email, it appears ready in the delivery, with a recipient, subject and text you can edit. It is only sent from your Gmail when you click **Send email**, exactly as shown on screen.

Each person uses only the skills chosen for them, their department or the company. The office comes with 46 work guides of its own, in `skills/`, already assigned to the professions. Skills you have installed also appear in the list. People who work with Claude can also read apps connected to your account, such as Gmail and Slack, without deleting anything or sending anything on their own. Each part is a separate conversation and counts toward your account's usage limit.

To receive requests, Claude Code and Codex must be signed in from the terminal. The connections screen shows the command.

## Ask from Claude Code or Codex

The `company` skill comes with the `install` command, or with the **Install the skill** button under **Claude and Codex connections**. In the chat:

- **Claude Code:** `/company Create a launch plan for the app`
- **Codex:** `$company Create a launch plan for the app`

The request goes to the director, just like one written in the office, and the result appears in the office. Without the skill, everything keeps happening in the chat itself.

- **More than one company:** start with its name, as in `/company Bakery: write a post`. Without a name, the request goes to the company that uses the conversation's folder or, if none does, to the one on screen.
- **Bring the result back to the chat:** open the delivery in the office and click **Return**. This also approves the work. It returns to the conversation that made the request, and you decide there what to do with it.
  - **Claude Code:** it comes back by itself for almost two hours after the request, while the conversation is open. After that, type `/company result`.
  - **Codex:** type `$company result` in the same conversation, because Codex does not continue on its own after answering.
- **Office beside the chat:** the first time in each conversation, the chat asks whether you want to see the office alongside. In the Claude and Codex apps it opens in the browser next to the conversation. In the terminal it opens in your own browser. The address of this smaller view is http://127.0.0.1:4517/?side.
- **Office closed:** the skill opens it in the background, with no window, and delivers the request. To close it, use the button on the connections screen or `node server/cli.mjs close`.
- Codex asks for your permission to talk to the office, because its sandbox blocks the network.
- The team works in the company's folder, with the company's permissions, not in the chat's folder.

The skill lives in `~/.claude/skills/company` and `~/.agents/skills/company`. If you move the office's folder, run `install` again. **Remove the skill** deletes only those files.

## Usage limits

A meter in the corner of the screen shows how much of your Claude and Codex plans you have used, in the current session and this week. Click it to see when each limit resets. It changes color near the end, and the office warns you below the request box and in the `company` skill's reply.

- The number covers your whole account, so it includes what you use outside the office. It is checked when the office opens, after each job and every five minutes while the page is open, so it can lag a little.
- The numbers come from the programs installed on your computer. The office does not read your login, and checking does not send a message to any model.
- The Claude Code query is still experimental and may change in an update. If that happens, or if your account has no such limits, you see **usage not available** and everything else keeps working.

## Schedule

Open it from the left panel, or write a request and click **Schedule**. Choose the company, who does it, the day, the time and whether it repeats: every day, weekdays, certain days of the week or every month, until a date or with no end. If you do not choose a person or department, the director or Clara organizes it.

- **Clara reviews it before it reaches me**: the delivery arrives with her opinion.
- Requests run while the computer is on and the office is open. If it was closed at that time, the request runs once when it opens and tells you it was late. If the next run is less than an hour away, it waits for that one.
- When a repeating request runs again, the new delivery replaces the previous one. The last 30 are kept with the request.
- On a Mac, the option **Open the office when the Mac starts** creates a file in `~/Library/LaunchAgents`. Unchecking it deletes that file.

## Deliveries

Everything the team delivers becomes a Markdown file in the `Deliveries` folder, inside the company's work folder. **See all deliveries**, in the left panel, opens the list, where you can reread, search, rename, delete or ask for a next step. Deleting moves the file to the Mac's Trash. On other systems it goes to `Deliveries/.deleted`. If the folder is a git project, deliveries are kept out of it, because they may contain emails and personal data.

## What it stores and what it sees

- The program only serves this computer and sends nothing to the internet. Only the official Anthropic and OpenAI programs talk to those companies.
- Conversations stay in memory and disappear when you close the office. Finished deliveries stay in the company's folder. `~/.agent-company-3d` holds the companies, departments, rules, teams, chosen folders, scheduled requests and their deliveries.
- The key that protects the office is in `~/.agent-company-3d/config.json`. The skill reads it when needed and keeps no copy.
- Turning on the notices changes `~/.claude/settings.json` and `~/.codex/hooks.json`, with a backup next to each. To undo it, use **Turn off** or `node server/cli.mjs uninstall`.
- Ordinary Claude and ChatGPT conversations, outside Claude Code and Codex, do not appear.

## Development

    npm install
    npm run build
    npm test

`server/` receives the notices and runs the requests, with no dependencies. `web/src/` is the page, built with Three.js. Opened as a file, `web/dist/index.html` works as a demo with sample data.

## License

MIT. Independent project, not affiliated with Anthropic or OpenAI. Bundles [Three.js](https://threejs.org) (MIT) and the Outfit font (OFL 1.1).
