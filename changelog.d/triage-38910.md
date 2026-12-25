### Fixed

- The context ring next to the send button now shows an estimated size for an agent on OpenCode 1 when the
  context window of its custom model is not known. Before, the ring stayed empty, and it went away when
  OpenCode stopped because it was idle. The estimate uses a window of 200,000 tokens. Set the context window
  of the model to get the exact size and automatic compaction. A joined server and the app must be on this
  version.
