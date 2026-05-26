# GitHub Release Checklist

Use this checklist before pushing the repository to GitHub, especially if the target repository will be public.

## Privacy And Content

- [ ] Decide whether the repository is public or private.
- [ ] Replace or remove personal phone numbers, email addresses, addresses, ID-like data, and real names if the repository is public.
- [ ] Replace `assets/photo.png` and any resume-specific photo with a demo image if the repository is public.
- [ ] Review tracked PDFs in `dist/` and remove private delivery copies that should not be published.
- [ ] Confirm imported third-party templates are allowed to be redistributed.

## Repository Metadata

- [ ] Choose a license before publishing as open source.
- [ ] Add repository description: `Desktop LaTeX resume studio with template import, live PDF preview, and Windows packaging`.
- [ ] Suggested topics: `latex`, `resume`, `electron`, `xelatex`, `windows`, `template`, `pdf`.
- [ ] Add screenshots from `docs/images/readme/` to the repository README.
- [ ] Confirm badges and image links render on GitHub.

## Local Validation

```powershell
.\scripts\test.ps1
npm test
npm run doctor
npm run check
npm audit --omit=dev
.\scripts\build.ps1 -Resume michengwen-transport
.\scripts\build.ps1 -Resume imported-simple-demo
.\scripts\package-app.ps1 -SkipInstall -Mode pack
```

## Git Commands

```powershell
git status --short --branch
git diff --check
git add README.md docs/ .github/ .gitattributes .gitignore
git commit -m "Prepare GitHub documentation"
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin master
```

## Notes

- `release/`, `node_modules/`, `build/`, `tmp/`, `.cache/`, `test-results/`, and `playwright-report/` are local generated paths and should not be committed.
- `dist/` is intentionally used for deliverable PDFs. Keep only public-safe PDFs there before pushing.
- GitHub Actions in this repository validates structure and JavaScript syntax. Full LaTeX and Electron packaging checks are still best run locally on Windows with MiKTeX installed.
