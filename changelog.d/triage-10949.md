### Fixed

- Gemini chats no longer wait 10 seconds before each message when an MCP server with a web address
  never answers. After a slow start, OpenBot tests these servers in the background, opens the chats
  without the ones that do not answer, and shows their names. When such a server answers again, it is
  back the next time that a chat opens. Before, each message waited and nothing told you which server
  was the cause.
