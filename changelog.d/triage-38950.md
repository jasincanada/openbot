### Fixed

- A Pi agent that works when the computer goes to sleep now continues after the computer wakes. Before, its message or
  scheduled run could fail with "Pi stopped responding", because OpenBot counted the sleep as time in which Pi was
  silent.
