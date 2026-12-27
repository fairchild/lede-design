---
type: Guide
title: Upgrading Lede
description: Moving a project's copy of Lede to a later release and keeping the edits made to it, and what each release asks of the project's own code.
resource: https://github.com/fairchild/lede-design#use-it-in-a-shadcn-project
lede_version: {{VERSION}}
---

# Upgrading Lede

A React app holds a copy of Lede's source in `components/lede/` and `styles/lede/`, and may have edited it. These steps
move that copy to a later release and keep the edits. They're written for a coding agent as much as for a person.

A page that loads Lede's files from a CDN has no copy: change the version in each URL and read the notes below.

## Steps

1. Commit everything. The upgrade needs a git repository and won't run over uncommitted changes in Lede's files.
2. Read the notes below for each release after yours, up to the one you want.
3. See what would change, then make the change. Run both in the folder that has `components.json`.

   ```bash
   npx lede-design@{{VERSION}} upgrade --dry-run
   npx lede-design@{{VERSION}} upgrade
   ```

   A file you never edited is replaced. An edited one takes Lede's changes around your edits. The `@lede` URL in
   `components.json` moves to the new release, so the next `npx shadcn add` matches.
4. Settle each file listed with conflicts. Between `<<<<<<< yours` and `=======` is your text, and after it is Lede's.
   Keep what your edit was for and put it in Lede's new code. Where Lede now does the same thing, drop the edit.
5. Read each file listed as merged. A merge with no conflict can still be wrong, as when Lede renamed something your
   edit uses.
6. Install the packages it lists, make the changes it prints for your own code, then run your typecheck and tests.

If the `@lede` URL names no version, add `--from` with the release the files came from.

## What each release asks of your code

A release that isn't here asks for nothing.

{{NOTES}}
