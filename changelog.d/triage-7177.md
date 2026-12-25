### Fixed

- "New conversation" and "Delete history" in a channel now work when a request waits for a subtask that stopped or
  failed, also when other subtasks wait behind it. Before, the channel said "Wait until the work in this channel
  stops", although no agent worked. The stopped task stays, and you can still continue or cancel it. On a joined
  server, the server must also be on the new version.
