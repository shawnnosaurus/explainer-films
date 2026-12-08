# How a web page loads

The source document for the sample film `films/how-a-web-page-loads.js`. Every spoken line in the film comes from this text.

## 1. Find the server

A web address is a name, but computers connect to numbers, so the browser first looks up the name's IP address with DNS.

- The browser asks a DNS resolver, usually run by your network or internet provider. If the resolver has the answer cached, it replies at once.
- If not, the resolver works down the hierarchy: a root server points it to the servers for the top-level domain, such as .com, and those point it to the domain's own name servers, which hold the answer.
- Each answer carries a time to live (TTL): how long it may be cached, so the next visit can skip the walk.

## 2. Open a connection

With the address known, the browser opens a connection to the server.

- TCP sets up a reliable connection with a three-way handshake: SYN, SYN-ACK, ACK. (HTTP/3 uses QUIC over UDP instead, which folds the handshakes together.)
- For an https address, TLS then agrees encryption keys and checks the server's certificate, so nobody in between can read or change the traffic.
- HTTP rides on top: requests and responses travel inside the encrypted connection, split into IP packets on the way.

## 3. Ask for the page

- The browser sends an HTTP request: a method such as GET, a path and some headers.
- The server answers with a status code such as 200 OK, headers, and a body: here, the page's HTML.
- The HTML names other files, such as stylesheets, scripts and images, and the browser requests each of them too, often over the same connection.

## 4. Draw it on screen

- The browser turns the HTML into the DOM: a tree of every element on the page.
- It reads the CSS and works out which styles apply to each element.
- Layout works out the size and position of every box.
- Paint fills in the pixels, and the page appears. Scripts can change the DOM later, and the browser updates what changed.
