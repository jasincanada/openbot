### Fixed

- When all threads that can run at the same time are busy, your messages, teammate messages and routine runs
  no longer wait behind all the work that agents give each other in channels. Before, that work counted as a
  message from a person. Now messages from people start first, and then the oldest of the other work. On a
  joined server, the server must also be on this version.
