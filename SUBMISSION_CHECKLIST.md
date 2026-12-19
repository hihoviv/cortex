# ConstructEd 2026 Submission Checklist

**Deadline:** December 28, 2026 at 11:45 PM Central (= December 29, 12:45 AM Eastern), per the official rules and overview page (checked 2026-12-19). Submit a day early to be safe.

**Only one item is required:** the project write-up. The GitHub repository, prototype link and demo video are suggested "if possible".

## Eligibility (from the official page)

- [ ] Ages 13+, students only. Companies are excluded. Some countries/regions are excluded; check the overview page.
- [ ] Registered on the Devpost page ("Join hackathon").

## Required

- [ ] **Write-up:** paste the sections of `HACKATHON_SUBMISSION.md` into the Devpost form.
  - [ ] Replace or delete every ✍️ **YOUR WORDS** placeholder.
  - [ ] Read it once against the app, and change anything that doesn't match your experience.
  - [ ] "Built with" tags: copy from the draft.

## Recommended

- [ ] **Screenshots:** upload images from `docs/screenshots/` to the Devpost gallery (01, 02, 03, 04 and 06 tell the story best).
- [x] **GitHub repository** (public): https://github.com/hihoviv/cortex. Created and pushed with commit emails set to GitHub's private no-reply address. Steps kept below for reference.
  - [ ] Create an empty repository on GitHub (no README, so it doesn't conflict).
  - [ ] Check which email your commits will show publicly: `git log --format='%an <%ae>' | sort -u`. To keep your personal email private, turn on *Settings → Emails → Keep my email address private* on GitHub, and set `git config user.email` to the `@users.noreply.github.com` address it gives you **before** pushing. Already-made commits keep their old email unless rewritten.
  - [ ] `git remote add origin <url>` → `git push -u origin main`.
  - [ ] Confirm the license (MIT is included as a default; change `LICENSE` if you prefer another).
- [x] **Prototype link:** https://hihoviv.github.io/cortex/ (GitHub Pages; tested). Paste it into Devpost's "Try it out" field.
- [ ] **Demo video** (optional, any length): see `DEMO_SCRIPT.md`. Screen recording with captions; no face needed. Upload as *unlisted* or public on YouTube and paste the link.

## Final check before pressing Submit

- [ ] `npm test` and `npm run build` pass on your machine.
- [ ] Guided demo runs start to finish (Skip → Guided demo → Auto-play → … → Finish).
- [ ] No claims about real students, learning gains or validation anywhere in the write-up.
- [ ] AI disclosure section included (encouraged by the organizers; doesn't affect scoring).
