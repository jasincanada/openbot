### Fixed

- When a Marketplace app such as Apple apps cannot start because the `cafile` line in the `.npmrc`
  or `.bunfig.toml` file in your home folder names a certificate file that is missing or not valid,
  OpenBot now tells you which file it is and to correct or remove that line. Before, Connect showed
  only the raw output of the server, such as "could not find the CA file", and did not say where the
  setting is. For an app on a joined server, the server must also be on the new version.
