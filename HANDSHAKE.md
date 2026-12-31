# Shared workflow
1. Verify repository, branch, clean worktree, source SHA, scoped GitHub and Vercel access.
2. Reconcile latest source and asset inventory against existing site.
3. Report mission and acceptance criteria.
4. Implement on isolated branch. Run existing tests and build using actual package scripts; record outputs and missing tests.
5. Preview deployment, verify all games and camera/touch on mobile; verify mirroring on device where possible.
6. Merge reviewed changes and deploy exact tested SHA; record deployment ID and URL. Roll back to last verified release if needed.
7. Update STATUS.md and CHANGELOG.md with agent, UTC timestamp, SHA, tests, blockers and next action. Never store credentials in repository; use scoped app grants and protected CI secrets.


## V67 workflow
Use the remote V67 branch for the original snapshot and main for active work. Record the branch head SHA before edits. Keep an offline source archive and main-branch Git bundle after each release. Verify archives by restoring into a separate directory and running the tests. A GitHub commit and a Sites source commit have different histories. Compare file hashes, not just their version strings.
