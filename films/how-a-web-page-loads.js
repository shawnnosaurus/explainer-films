// How a web page loads: the sample film. Source: examples/how-a-web-page-loads.md (every line comes from it).
// Scenes: overview, board, stack (scenes/basics.js), screens (scenes/screens.js).
window.FILMS = window.FILMS || {};
window.FILMS['how-a-web-page-loads'] = {
  title: 'How a web page loads',
  unit: 'Part',
  // Draft default. The MP4 in examples/videos/ was exported with OmniVoice (CC-BY-NC).
  voice: { engine: 'say', voice: 'Daniel', rate: 185 },
  fonts: ['DM Sans:wght@500;700', 'JetBrains Mono:wght@500'],
  music: true,
  chapters: [
    { scene: 'overview', label: 'How a web page loads', beats: [
      { say: 'What happens between typing a web address and seeing the page?', show: 'title' },
      { say: 'Four parts: find the server, open a connection, ask for the page, and draw it on screen.', show: 'parts' },
    ] },

    { scene: 'board', title: 'Find the server', desc: 'Turn a name into an IP address with DNS.', topics: ['DNS lookup', 'The hierarchy', 'Caching'], hud: 'light',
      set: { skin: 'white', nodes: [
        { id: 'browser', label: 'Browser', x: -4.6, y: 2.2, colour: '#fde6d7' },
        { id: 'resolver', label: 'DNS resolver', x: -0.8, y: 2.2, w: 2.8, colour: '#dbe8f6' },
        { id: 'root', label: 'Root server', x: 3.6, y: 2.6, w: 2.6 },
        { id: 'tld', label: '.com servers', x: 3.6, y: 0.6, w: 2.6 },
        { id: 'auth', label: "Domain's name servers", x: 3.6, y: -1.4, w: 3.6 },
        { id: 'ip', label: '203.0.113.10', x: -0.8, y: -1.4, w: 2.8, colour: '#d9f0e1' },
      ], edges: [['browser', 'resolver'], ['resolver', 'root'], ['resolver', 'tld'], ['resolver', 'auth'], ['resolver', 'ip']] },
      beats: [
        { say: 'A web address is a name, but computers connect to numbers, so the browser first looks up the IP address with DNS.' },
        { say: 'It asks a DNS resolver, usually run by your network or internet provider. If the resolver has the answer cached, it replies at once.', topic: 0, show: { focus: ['browser', 'resolver'] },
          panel: { kind: 'flow', items: ['Browser', 'Resolver', 'IP address'] } },
        { say: 'If not, the resolver works down the hierarchy. A root server points it to the servers for the top-level domain, such as dot com, and those point it to the domain\'s own name servers, which hold the answer.', topic: 1, show: { focus: ['resolver', 'root', 'tld', 'auth'] },
          panel: { kind: 'flow', vertical: true, items: ['Root servers', '.com servers', "The domain's name servers"], note: 'each one points to the next' } },
        { say: 'Each answer carries a time to live, which says how long it may be cached, so the next visit can skip the walk.', topic: 2, show: { focus: ['resolver', 'ip'] },
          panel: { kind: 'badges', items: [['TTL', 'info', 'how long an answer may be cached'], ['Cached', 'good', 'the next lookup answers at once']] } },
      ] },

    { scene: 'stack', title: 'Open a connection', desc: 'A reliable, encrypted line to the server.', topics: ['TCP', 'TLS', 'HTTP on top'], hud: 'dark',
      set: { layers: ['HTTP', 'TLS', 'TCP', 'IP'] },
      beats: [
        { say: 'With the address known, the browser opens a connection to the server.', show: { at: -1 } },
        { say: 'TCP sets up a reliable connection with a three-way handshake: SYN, SYN-ACK, ACK.', topic: 0, show: { at: 2 },
          panel: { kind: 'flow', items: ['SYN', 'SYN-ACK', 'ACK'], note: 'HTTP/3 uses QUIC over UDP instead, which folds the handshakes together.' } },
        { say: 'For an https address, TLS then agrees encryption keys and checks the server\'s certificate, so nobody in between can read or change the traffic.', topic: 1, show: { at: 1 },
          panel: { kind: 'badges', items: [['Keys agreed', 'good', 'the traffic is encrypted'], ['Certificate checked', 'good', 'it really is the server you asked for']] } },
        { say: 'HTTP rides on top. Requests and responses travel inside the encrypted connection, split into IP packets on the way.', topic: 2, show: { sweep: [0, 3] },
          panel: { kind: 'stack', items: ['IP packets', 'TCP: reliable', 'TLS: encrypted', 'HTTP: requests and responses'] } },
      ] },

    { scene: 'board', title: 'Ask for the page', desc: 'One request, one response, then the files it names.', topics: ['The request', 'The response', 'More files'], hud: 'dark',
      set: { skin: 'blueprint', nodes: [
        { id: 'browser', label: 'Browser', x: -4, y: 1.5 }, { id: 'server', label: 'Server', x: 4, y: 1.5 },
        { id: 'html', label: 'index.html', x: 0, y: -0.6, w: 2.4 },
        { id: 'css', label: 'styles.css', x: -3.4, y: -2.6, w: 2.4 }, { id: 'js', label: 'app.js', x: 0, y: -2.6 }, { id: 'img', label: 'photo.jpg', x: 3.4, y: -2.6, w: 2.4 },
      ], edges: [['browser', 'server'], ['server', 'html'], ['html', 'css'], ['html', 'js'], ['html', 'img']] },
      beats: [
        { say: 'The browser sends an HTTP request: a method such as GET, a path, and some headers.', topic: 0, show: { focus: ['browser', 'server'] },
          panel: { kind: 'code', lines: ['GET / HTTP/1.1', 'Host: example.com', 'Accept: text/html'] } },
        { say: 'The server answers with a status code such as 200 OK, headers, and a body: here, the page\'s HTML.', topic: 1, show: { focus: ['server', 'html'] },
          panel: { kind: 'code', lines: ['HTTP/1.1 200 OK', 'Content-Type: text/html', '', '<!doctype html>', '<link rel="stylesheet" href="styles.css">'] } },
        { say: 'The HTML names other files, such as stylesheets, scripts and images, and the browser requests each of them too, often over the same connection.', topic: 2, show: { focus: ['html', 'css', 'js', 'img'] },
          panel: { kind: 'points', items: [['Stylesheets', 'info'], ['Scripts', 'info'], ['Images', 'info'], ['Often over the same connection', 'good']] } },
      ] },

    { scene: 'screens', title: 'Draw it on screen', desc: 'From HTML to pixels.', topics: ['DOM', 'Styles', 'Layout', 'Paint'],
      set: { cards: [
        { head: 'DOM', kind: 'tree', items: [[0, 'html'], [1, 'head'], [2, 'title'], [1, 'body'], [2, 'h1'], [2, 'img'], [2, 'p']] },
        { head: 'Styles', kind: 'code', items: ['h1 {', '  font-size: 2rem;', '  color: #1e1b18;', '}', 'p { line-height: 1.5; }', '/* each element gets', '   its final styles */'] },
        { head: 'Layout', kind: 'boxes', items: [[0, 0, 1, 1, 'body'], [0.06, 0.04, 0.88, 0.12, 'h1'], [0.06, 0.2, 0.88, 0.36, 'img'], [0.06, 0.6, 0.88, 0.34, 'p']] },
        { head: 'Paint', kind: 'page', items: ['Hello from the web', '', '', '', ''] },
      ] },
      beats: [
        { say: 'The browser turns the HTML into the DOM: a tree of every element on the page.', topic: 0, show: 0 },
        { say: 'It reads the CSS, and works out which styles apply to each element.', topic: 1, show: 1 },
        { say: 'Layout works out the size and position of every box.', topic: 2, show: 2 },
        { say: 'Paint fills in the pixels, and the page appears. Scripts can change the DOM later, and the browser updates what changed.', topic: 3, show: 3,
          panel: { kind: 'flow', vertical: true, items: ['HTML to DOM', 'CSS to styles', 'Layout', 'Paint'], hot: 3 } },
      ] },

    { scene: 'overview', label: 'How a web page loads', beats: [
      { say: 'That is the whole trip: find the server, open a connection, ask for the page, and draw it on screen.', show: 'done' },
    ] },
  ],
};
// How words are said, where the spelling would trip the voice. Captions keep the spelling. [pattern, spoken]
window.FILM_PRONOUNCE = [
  [/\bDNS\b/g, 'D N S'], [/\bTCP\b/g, 'T C P'], [/\bTLS\b/g, 'T L S'], [/\bHTTP\b/g, 'H T T P'], [/\bhttps\b/g, 'H T T P S'],
  [/\bCSS\b/g, 'C S S'], [/\b200 OK\b/g, 'two hundred OK'], [/\bHTML\b/g, 'H T M L'], [/\bDOM\b/g, 'dom'], [/\bIP\b/g, 'I P'], [/\bSYN-ACK\b/g, 'sin ack'], [/\bSYN\b/g, 'sin'], [/\bACK\b/g, 'ack'],
];
