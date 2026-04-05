import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import "../pages/Chatbot.css";

const quickPrompts = [
 "If AI could dream, what do you think you would dream about?",
"Can you roast me but politely? 😈",
"If animals could talk, which species would be the rudest?",
"If you had a favorite emoji, what would it be and why?",
];

const Chatbot = () => {
  const [inputText, setInputText] = useState("");
  const [userMessage, setUserMessage] = useState([]);
  const [socket, setSocket] = useState(null);
  const [isAwaitingResponse, setIsAwaitingResponse] = useState(false);
  const chatBodyRef = useRef(null);

  const inputHandler = (event) => {
    setInputText(event.target.value);
  };

  const createMessage = (text, role) => {
    return {
      role,
      text,
      time: new Date().toLocaleTimeString(),
      status: "pending",
    };
  };

  const SearchHandler = async (e) => {
    e.preventDefault();
    const trimmedInput = inputText.trim();

    if (!trimmedInput || !socket || isAwaitingResponse) {
      return;
    }

    const newMessage = await createMessage(trimmedInput, "user");
    socket.emit("ai-message", trimmedInput);

    setUserMessage((prev) => [...prev, newMessage]);
    setInputText("");
    setIsAwaitingResponse(true);
  };

  const promptHandler = (prompt) => {
    setInputText(prompt);
  };

  useEffect(() => {
    const socketInstance = io("http://localhost:3000");
    setSocket(socketInstance);

    socketInstance.on("ai-message-response", (response) => {
      const normalizedResponse =
        typeof response === "string"
          ? { type: "success", text: response }
          : response;
      const role = normalizedResponse?.type === "error" ? "error" : "bot";
      const botMsg = createMessage(
        normalizedResponse?.text || "Something went wrong while generating a response.",
        role
      );

      setUserMessage((prev) => [...prev, botMsg]);
      setIsAwaitingResponse(false);
    });

    socketInstance.on("connect_error", () => {
      const errorMessage = createMessage(
        "Unable to connect to the backend server. Make sure the backend is running on port 3000.",
        "error"
      );
      setUserMessage((prev) => [...prev, errorMessage]);
      setIsAwaitingResponse(false);
    });

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [userMessage]);

  const isConversationStarted = userMessage.length > 0;

  return (
    <div className="chatbot-page">
      <div className="device-shell">
        <div className="device-frame">
          <div className="chat-header">
            <button className="icon-button muted-icon" type="button" aria-label="Open sidebar">
              <span />
              <span />
            </button>
            <div className="header-status" aria-hidden="true" />
          </div>

          <div className="chat-body" ref={chatBodyRef}>
            {!isConversationStarted ? (
              <div className="empty-state">
                <p className="eyebrow">AI Assistant</p>
                <h1>What can I help with?</h1>
              </div>
            ) : null}

            {userMessage.map((message, index) => {
              return (
                <div
                  className={
                    message.role === "user"
                      ? "user-chat"
                      : message.role === "error"
                        ? "error-chat"
                        : "bot-chat"
                  }
                  key={index}
                >
                  <p>{message.text}</p>
                </div>
              );
            })}

            {isAwaitingResponse ? (
              <div className="bot-chat typing-indicator">
                <p>Thinking...</p>
              </div>
            ) : null}
          </div>

          {!isConversationStarted ? (
            <div className="quick-prompts">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  className="prompt-chip"
                  type="button"
                  onClick={() => promptHandler(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          ) : null}

          <form onSubmit={SearchHandler} className="bottom">
            <div className="composer">
              <input
                value={inputText}
                onChange={inputHandler}
                autoComplete="off"
                id="search"
                type="text"
                placeholder={isAwaitingResponse ? "Waiting for response..." : "Ask anything"}
                disabled={isAwaitingResponse}
              />

              <div className="composer-footer">
                <div className="tool-row" aria-label="Composer tools">
                  <button className="tool-button" type="button" aria-label="Attach file">
                    +
                  </button>
                  <button className="tool-button" type="button" aria-label="Browse web">
                    O
                  </button>
                  <button className="tool-button" type="button" aria-label="Ideas">
                    *
                  </button>
                  <button className="tool-button" type="button" aria-label="More actions">
                    ...
                  </button>
                </div>
                <button
                  className="send-button"
                  type="submit"
                  aria-label="Send message"
                  disabled={isAwaitingResponse}
                >
                  ^
                </button>
              </div>
            </div>
          </form>

          <p className="disclaimer">AI can make mistakes. Please double-check responses.</p>
          <div className="home-indicator" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
