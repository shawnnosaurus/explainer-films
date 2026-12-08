# How a pull request works

The source document for the sample film `films/how-a-pull-request-works.js`. Every spoken line in the film comes from this text.

## 1. Branch

Main is the shared line of work. Changing it directly makes it hard for others to review, and easy to break what already works.

- Create a branch from the current main tip: a named line of commits that only you (or your small team) push to while the change is in progress.
- Keep the branch short-lived and focused on one change, so review stays tractable.

## 2. Commit

- Make the change in small commits. Each commit should leave the project in a sensible state and explain why the change exists, not only what files moved.
- Push the branch to the shared remote so others can see it and so the later pull request has somewhere to point.

## 3. Open the pull request

A pull request asks for your branch to be merged into another branch, usually main.

- The base is the branch you want to update. The compare (head) is your branch with the new commits.
- Write a short description of the intent, how to try it, and any risk. Name reviewers who know that area.
- Automated checks (build, tests, lint) often run on the pull request and must pass before merge.

## 4. Review

- Reviewers read the diff, leave comments, and may request changes or approve.
- You push more commits on the same branch to answer the comments. The pull request updates; you do not open a new one for each fix.
- Approval means the reviewers are willing for the change to land, not that every comment was praise.

## 5. Merge

- When checks are green and the required approvals are in, merge the pull request. The commits from your branch join the base branch.
- Delete the branch afterwards. It has done its job; leaving it open adds noise.
- If main moved while you worked, you may need to update your branch (rebase or merge main into it) before the final merge, so the result still builds.
