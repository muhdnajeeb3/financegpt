"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useChat } from "@ai-sdk/react";
import financeLogo from "./assets/finance-logo.svg";
import Bubble from "./components/Bubble";
import LoadingBubble from "./components/LoadingBubble";
import PromptSuggestionsRow from "./components/PromptSuggestionsRow";

const Home = () => {
  const { messages, sendMessage, status } = useChat();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const isLoading = status === "submitted" || status === "streaming";
  const noMessages = !messages || messages.length === 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handlePrompt = (promptText: string) => {
    if (isLoading) return;
    sendMessage({ text: promptText });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  };

  return (
    <main>
      <header className="chat-header">
        <Image src={financeLogo} width={240} height={55} alt="FinanceGPT Logo" priority />
        <p className="chat-subtitle">Ask about markets, banking, payments, and fintech</p>
      </header>
      <section className={noMessages ? "" : "populated"}>
        {noMessages ? (
          <>
            <p className="starter-text">
              The ultimate place for finance questions. Ask FinanceGPT about
              financial technology, markets, banking, and payments, and it will
              answer from the loaded sources.
            </p>
            <PromptSuggestionsRow onPromptClick={handlePrompt} />
          </>
        ) : (
          <>
            {messages.map((message) => (
              <Bubble key={message.id} message={message} />
            ))}
            {isLoading && <LoadingBubble />}
            <div ref={bottomRef} />
          </>
        )}
      </section>
      <form onSubmit={handleSubmit}>
        <input
          className="question-box"
          onChange={(e) => setInput(e.target.value)}
          value={input}
          placeholder="Ask FinanceGPT something..."
          disabled={isLoading}
        />
        <input type="submit" value={isLoading ? "..." : "Send"} disabled={isLoading || !input.trim()} />
      </form>
    </main>
  );
};

export default Home;
