### Fixed

- In a channel, a message with no name that pauses, stops or corrects work now goes to the agent that does the
  work, in any language, also when that agent is not the lead. Its current work is interrupted, and it answers
  your message. A stop for everyone stops each agent that works. When "While working" is set to Queue for an
  agent, only a message that pauses or stops the work interrupts it. Before, the message could wait until the
  work ended, or go to the lead, who could not stop the other agent. On a joined server, the server must also
  be on this version.
