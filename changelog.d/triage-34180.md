### Fixed

- A scheduled Claude routine now stops after about 10 minutes of connection retries, or continues on
  its backup model if one is ready. Previously, one run could keep other routines waiting for over an hour.
  **If you use a joined server, update the server too.**
