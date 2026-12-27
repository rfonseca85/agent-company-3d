#!/bin/bash
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"
if ! command -v node >/dev/null; then echo "Node.js is missing. Install it from https://nodejs.org and open this again."; read -r -p "Press Enter to close."; exit 1; fi
node server/cli.mjs || read -r -p "Press Enter to close."
