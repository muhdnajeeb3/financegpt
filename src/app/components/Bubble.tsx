import type { UIMessage } from "ai";
import Markdown from "react-markdown";

const getMessageText = (message: UIMessage) =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

const Bubble = ({ message }: { message: UIMessage }) => {
  const { role } = message;
  const text = getMessageText(message);

  return (
    <div className={`${role} bubble`}>
      {role === "assistant" ? <Markdown>{text}</Markdown> : text}
    </div>
  );
};

export default Bubble;
