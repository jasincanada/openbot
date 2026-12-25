### Fixed

- When an agent reads the earlier runs of a workflow, each step now has the name that it had when it
  ran, next to the model that ran it. Before, a step that you renamed later showed its new name with
  the old model and error, so the agent could blame the wrong model for a failure. For steps that ran
  before this update, a step that ran alone and a step that you tried again still show the current
  name. Update the server too, when your workflows run on a joined server.
