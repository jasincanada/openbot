### Fixed

- When an OpenRouter model cannot take all the tools of an agent, or the model service refuses a request and gives no reason, the chat now says "The model service refused the request. Select a different model, or check your access to this model at the service." Before, the chat showed the raw provider error, such as "400 Provider returned error" with its JSON details. A refusal that gives another reason still shows that reason.
