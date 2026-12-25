### Fixed

- In the chat of an agent, a quiet routine run no longer shows a code block or a failure when the model writes its
  closing `routine_no_update` call as text. The run ends quietly, and the text stays readable in the thread of the
  routine.
