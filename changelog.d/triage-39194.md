### Fixed

- An agent whose provider refuses its model two times in a row now stays on the other model. Before, OpenBot went back to
  the refused model each hour, the chat said that it was available again, and a message could fail each time. The agent
  goes back when the provider removes the model from its list and adds it again, after a new sign-in or a restart of
  OpenBot, or when you select the model.
