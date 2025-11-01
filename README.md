# NoBrokerage AI Chat (backend + frontend)

This repository contains the NoBrokerage AI Chat project (backend and frontend).

Contents:
- `backend/` - Express server + CSV parsing + Gemini integration
- `frontend/` - React app

Quick setup & push instructions (PowerShell):

1. Initialize git locally, commit, and create the main branch:

```powershell
cd C:\Users\gaura\nobrokerage-ai-chat
git init
git add .
git commit -m "chore: initial commit"
git branch -M main
```

2. Create a GitHub repo (pick one):

- Using `gh` (GitHub CLI):
```powershell
gh repo create YOUR_GITHUB_USERNAME/REPO_NAME --public --source=. --remote=origin --push
```
This creates the repo and pushes your `main` branch (you'll be prompted to authenticate if needed).

- Or create a repo on https://github.com/new, then add remote and push:
```powershell
# after creating the repo on github.com (replace URL below)
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/REPO_NAME.git
git push -u origin main
```

Notes:
- Don't commit secrets. Add any API keys (e.g., `.env`) to GitHub Secrets if you use CI.
- I can't push to your GitHub from here because I don't have your credentials. Follow the commands above in your PowerShell to publish.

If you'd like, I can also:
- Generate a small `CONTRIBUTING.md` or license file.
- Create a GitHub repo for you if you run the `gh` command above (I can run commands locally if you want me to and give me permission to run them in your environment).
