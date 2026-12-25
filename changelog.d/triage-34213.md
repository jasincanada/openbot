### Fixed

- On a Mac, agents with Computer Use can take screenshots again after macOS stops answering a screenshot. Before, each
  later screenshot failed until you restarted OpenBot. OpenBot now restarts Computer Use by itself when no agent has
  used it for a minute, or after about 5 minutes when an agent keeps using it. A joined server on a Mac must also be on
  this version.
