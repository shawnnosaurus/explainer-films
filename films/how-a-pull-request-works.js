// How a pull request works: sample film. Source: examples/how-a-pull-request-works.md (every line comes from it).
// Scenes: overview, board (scenes/basics.js), screens (scenes/screens.js).
window.FILMS = window.FILMS || {};
window.FILMS['how-a-pull-request-works'] = {
  title: 'How a pull request works',
  unit: 'Part',
  // Draft default. The MP4 in examples/videos/ was exported with OmniVoice (CC-BY-NC).
  voice: { engine: 'say', voice: 'Daniel', rate: 185 },
  fonts: ['DM Sans:wght@500;700', 'JetBrains Mono:wght@500'],
  music: true,
  accent: '#e8743b',
  chapters: [
    { scene: 'overview', label: 'How a pull request works', beats: [
      { say: 'A pull request is how a change moves from your branch onto the shared main line, with review along the way.', show: 'title' },
      { say: 'Five parts: branch, commit, open the pull request, review, and merge.', show: 'parts' },
    ] },

    { scene: 'board', title: 'Branch', desc: 'A short-lived line of work off main.', topics: ['Why branch', 'Create one', 'Keep it focused'], hud: 'light',
      set: { skin: 'white', nodes: [
        { id: 'main', label: 'main', x: -4.2, y: 0.4, w: 2.2, colour: '#dbe8f6' },
        { id: 'tip', label: 'tip', x: -0.6, y: 0.4, w: 1.8, colour: '#dbe8f6' },
        { id: 'branch', label: 'feature/login', x: 3.4, y: 2.0, w: 3.2, colour: '#fde6d7' },
        { id: 'you', label: 'Your commits', x: 3.4, y: -1.2, w: 2.8, colour: '#d9f0e1' },
      ], edges: [['main', 'tip'], ['tip', 'branch'], ['branch', 'you']] },
      beats: [
        { say: 'Main is the shared line of work. Changing it directly makes it hard for others to review, and easy to break what already works.', topic: 0, show: { focus: ['main', 'tip'] },
          panel: { kind: 'points', items: [['Shared history', 'info'], ['Hard to review in place', 'warn'], ['Easy to break what works', 'bad']] } },
        { say: 'Create a branch from the current main tip: a named line of commits that only you, or your small team, push to while the change is in progress.', topic: 1, show: { focus: ['tip', 'branch'] },
          panel: { kind: 'flow', items: ['main tip', 'new branch', 'your commits'] } },
        { say: 'Keep the branch short-lived and focused on one change, so review stays tractable.', topic: 2, show: { focus: ['branch', 'you'] },
          panel: { kind: 'badges', items: [['Short-lived', 'good', 'merge soon'], ['One change', 'info', 'easier to review']] } },
      ] },

    { scene: 'board', title: 'Commit', desc: 'Small commits, then push.', topics: ['Small commits', 'Explain why', 'Push'], hud: 'dark',
      set: { skin: 'blueprint', nodes: [
        { id: 'wip', label: 'Working tree', x: -4.2, y: 1.2, w: 2.8 },
        { id: 'c1', label: 'Commit 1', x: -0.8, y: 1.2, w: 2.2 },
        { id: 'c2', label: 'Commit 2', x: 2.6, y: 1.2, w: 2.2 },
        { id: 'remote', label: 'Remote branch', x: 0.8, y: -1.6, w: 3.2, colour: '#d9f0e1' },
      ], edges: [['wip', 'c1'], ['c1', 'c2'], ['c2', 'remote']] },
      beats: [
        { say: 'Make the change in small commits. Each commit should leave the project in a sensible state.', topic: 0, show: { focus: ['wip', 'c1', 'c2'] },
          panel: { kind: 'flow', items: ['Edit', 'Commit', 'Edit', 'Commit'] } },
        { say: 'Explain why the change exists, not only what files moved.', topic: 1, show: { focus: ['c1', 'c2'] },
          panel: { kind: 'code', lines: ['feat: require login on /account', '', 'Callers hit a redirect when the', 'session is missing, so the form', 'never renders half-authorised.'] } },
        { say: 'Push the branch to the shared remote so others can see it, and so the later pull request has somewhere to point.', topic: 2, show: { focus: ['c2', 'remote'] },
          panel: { kind: 'points', items: [['Visible to reviewers', 'good'], ['Gives the pull request a head', 'info']] } },
      ] },

    { scene: 'board', title: 'Open the pull request', desc: 'Ask for your branch to join the base.', topics: ['Base and compare', 'Description', 'Checks'], hud: 'light',
      set: { skin: 'white', nodes: [
        { id: 'base', label: 'base: main', x: -3.8, y: 1.6, w: 2.8, colour: '#dbe8f6' },
        { id: 'head', label: 'compare: feature/login', x: 3.2, y: 1.6, w: 3.8, colour: '#fde6d7' },
        { id: 'pr', label: 'Pull request', x: -0.4, y: -0.2, w: 2.8, colour: '#d9f0e1' },
        { id: 'checks', label: 'CI checks', x: -0.4, y: -2.2, w: 2.4 },
      ], edges: [['base', 'pr'], ['head', 'pr'], ['pr', 'checks']] },
      beats: [
        { say: 'A pull request asks for your branch to be merged into another branch, usually main.', show: { focus: ['base', 'head', 'pr'] } },
        { say: 'The base is the branch you want to update. The compare, or head, is your branch with the new commits.', topic: 0, show: { focus: ['base', 'head'] },
          panel: { kind: 'compare', left: { head: 'Base', tone: 'info', items: ['Usually main', 'Receives the merge'] }, right: { head: 'Compare', tone: 'good', items: ['Your branch', 'Holds the new commits'] } } },
        { say: 'Write a short description of the intent, how to try it, and any risk. Name reviewers who know that area.', topic: 1, show: { focus: ['pr'] },
          panel: { kind: 'points', items: [['Intent', 'info'], ['How to try it', 'info'], ['Risk', 'warn'], ['Reviewers', 'good']] } },
        { say: 'Automated checks such as build, tests and lint often run on the pull request, and must pass before merge.', topic: 2, show: { focus: ['pr', 'checks'] },
          panel: { kind: 'badges', items: [['Build', 'good', 'must pass'], ['Tests', 'good', 'must pass'], ['Lint', 'info', 'often required']] } },
      ] },

    { scene: 'screens', title: 'Review', desc: 'Comments, changes, approval.', topics: ['Comments', 'More commits', 'Approval'],
      set: { cards: [
        { head: 'Diff', kind: 'code', items: ['@@ account.js', '- renderForm()', '+ if (!session)', '+   return redirect()', '+ renderForm()'] },
        { head: 'Comments', kind: 'boxes', items: [[0.05, 0.1, 0.9, 0.28, 'Please name the guard'], [0.05, 0.45, 0.9, 0.4, 'LGTM after that']] },
        { head: 'Updates', kind: 'tree', items: [[0, 'feature/login'], [1, 'commit: add guard'], [1, 'commit: rename'], [1, 'commit: address review']] },
        { head: 'Approved', kind: 'page', items: ['Approved', '', 'Checks green', 'Ready to merge', ''] },
      ] },
      beats: [
        { say: 'Reviewers read the diff, leave comments, and may request changes or approve.', topic: 0, show: 0 },
        { say: 'You push more commits on the same branch to answer the comments. The pull request updates; you do not open a new one for each fix.', topic: 1, show: 2,
          panel: { kind: 'flow', items: ['Comment', 'New commit', 'PR updates'] } },
        { say: 'Approval means the reviewers are willing for the change to land, not that every comment was praise.', topic: 2, show: 3,
          panel: { kind: 'badges', items: [['Approved', 'good', 'willing to land'], ['Not praise', 'info', 'still may have notes']] } },
      ] },

    { scene: 'board', title: 'Merge', desc: 'Land the change, then tidy up.', topics: ['Merge', 'Delete the branch', 'Update if needed'], hud: 'dark',
      set: { skin: 'blueprint', nodes: [
        { id: 'pr', label: 'Pull request', x: -4.0, y: 1.4, w: 2.8 },
        { id: 'main', label: 'main', x: 0.2, y: 1.4, w: 2.2, colour: '#d9f0e1' },
        { id: 'done', label: 'Merged', x: 4.0, y: 1.4, w: 2.2, colour: '#d9f0e1' },
        { id: 'trash', label: 'Delete branch', x: 0.2, y: -1.6, w: 2.8 },
      ], edges: [['pr', 'main'], ['main', 'done'], ['done', 'trash']] },
      beats: [
        { say: 'When checks are green and the required approvals are in, merge the pull request. The commits from your branch join the base branch.', topic: 0, show: { focus: ['pr', 'main', 'done'] },
          panel: { kind: 'flow', items: ['Checks green', 'Approvals', 'Merge'] } },
        { say: 'Delete the branch afterwards. It has done its job; leaving it open adds noise.', topic: 1, show: { focus: ['done', 'trash'] },
          panel: { kind: 'points', items: [['Branch done', 'good'], ['Open branches add noise', 'warn']] } },
        { say: 'If main moved while you worked, you may need to update your branch before the final merge, so the result still builds.', topic: 2, show: { focus: ['pr', 'main'] },
          panel: { kind: 'badges', items: [['Rebase or merge main', 'info', 'then re-check'], ['Still builds', 'good', 'before you land']] } },
      ] },

    { scene: 'overview', label: 'How a pull request works', beats: [
      { say: 'That is the path: branch, commit, open the pull request, review, and merge.', show: 'done' },
    ] },
  ],
};
window.FILM_PRONOUNCE = [
  [/\bCI\b/g, 'C I'],
  [/\bLGTM\b/g, 'L G T M'],
];
