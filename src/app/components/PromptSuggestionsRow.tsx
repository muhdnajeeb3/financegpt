import PromptSuggestionButton from "./PromptSuggestionButton";

const PromptSuggestionsRow = ({
  onPromptClick,
}: {
  onPromptClick: (prompt: string) => void;
}) => {
  const prompts = [
    "What is financial technology?",
    "How do mobile payments work?",
    "What is fraud detection?",
    "What are financial markets?",
  ];

  return (
    <div className="prompt-suggestion-row">
      {prompts.map((prompt, index) => (
        <PromptSuggestionButton
          key={`suggestion-${index}`}
          text={prompt}
          onClick={() => onPromptClick(prompt)}
        />
      ))}
    </div>
  );
};

export default PromptSuggestionsRow;
