### Fixed

- A routine run that a local script or Test started no longer stays queued when the OpenBot database was busy. Before,
  "Restart when idle" waited for that run until the next start of OpenBot, and the run could start later although the
  script got an error. Now the run shows as failed, and it does not start later.
