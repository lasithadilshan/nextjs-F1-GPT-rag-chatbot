"use client";

import { useChat } from "ai/react";
import { useRef, useEffect } from "react";

const PROMPT_SUGGESTIONS = [
  "Who is the current F1 World Champion?",
  "Tell me about the Monaco Grand Prix",
  "Which team has the most constructor championships?",
  "Who has the most F1 race wins of all time?",
  "What is DRS in Formula 1?",
  "Explain the F1 points scoring system",
];

export default function Home() {
  const { messages, input, handleInputChange, handleSubmit, isLoading, setInput } =
    useChat({ api: "/api/chat" });

  const chatBottomRef = useRef(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        handleSubmit(e);
      }
    }
  };

  return (
    <main>
      {/* Header */}
      <header className="header">
        <span className="f1-logo">F1</span>
        <h1>GPT</h1>
      </header>

      {/* Chat area */}
      <div className="chat-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <h2>F1 GPT</h2>
            <p>
              Your AI-powered Formula One expert. Ask me anything about drivers,
              teams, races, and more!
            </p>
            <div className="prompt-suggestions">
              {PROMPT_SUGGESTIONS.map((suggestion, index) => (
                <button
                  key={index}
                  className="prompt-suggestion-btn"
                  onClick={() => handleSuggestionClick(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`message-wrapper ${msg.role}`}
              >
                <span className="message-label">
                  {msg.role === "user" ? "You" : "F1 GPT"}
                </span>
                <div className={`message-bubble ${msg.role}`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="message-wrapper assistant">
                <span className="message-label">F1 GPT</span>
                <div className="message-bubble assistant loading-indicator">
                  <div className="loading-dot" />
                  <div className="loading-dot" />
                  <div className="loading-dot" />
                </div>
              </div>
            )}
          </>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Input form */}
      <form className="input-form" onSubmit={handleSubmit}>
        <div className="input-wrapper">
          <textarea
            className="chat-input"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about Formula 1..."
            rows={1}
            disabled={isLoading}
          />
          <button
            type="submit"
            className="send-btn"
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
            </svg>
          </button>
        </div>
      </form>
    </main>
  );
}
