
import { useState } from "react";
import { Bot, Send, Lightbulb, TrendingUp, Package, Wallet, Users } from "lucide-react";

interface AIAdvisorPageProps {
  businessId?: string;
}

const suggestions = [
  {
    icon: TrendingUp,
    title: "Improve my sales",
    description: "How can I attract more customers and increase sales?",
  },
  {
    icon: Wallet,
    title: "Manage my money",
    description: "How can I control expenses and protect my profit?",
  },
  {
    icon: Package,
    title: "Manage my inventory",
    description: "How can I avoid running out of important products?",
  },
  {
    icon: Users,
    title: "Grow my customers",
    description: "How can I attract and retain more customers?",
  },
];

export default function AIAdvisorPage({ businessId }: AIAdvisorPageProps) {
  const [question, setQuestion] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);

  const askQuestion = () => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion) return;

    setQuestions((previous) => [...previous, trimmedQuestion]);
    setQuestion("");
  };

  const chooseSuggestion = (text: string) => {
    setQuestion(text);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 p-6 text-white sm:p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <Bot size={30} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">AI Business Advisor</h1>
            <p className="mt-1 text-sm text-blue-100">
              Your intelligent business support assistant.
            </p>
          </div>
        </div>

        <p className="mt-6 max-w-2xl text-sm leading-6 text-blue-50">
          Get help understanding your business, managing challenges,
          improving sales, controlling expenses, and making better
          business decisions.
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-xs">
          <span className="h-2 w-2 rounded-full bg-green-400" />
          AI advisor interface
        </div>
      </div>

      <div>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            What would you like help with?
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Choose a topic or type your own business question.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {suggestions.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.title}
                type="button"
                onClick={() => chooseSuggestion(item.description)}
                className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left transition hover:border-blue-400 hover:shadow-sm"
              >
                <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                  <Icon size={21} />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Lightbulb className="text-blue-600" size={22} />
          <h2 className="font-semibold text-gray-900">
            Ask your business advisor
          </h2>
        </div>

        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="For example: How can I increase my business profit?"
          rows={4}
          className="w-full resize-none rounded-xl border border-gray-200 p-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={askQuestion}
            disabled={!question.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={16} />
            Submit question
          </button>
        </div>

        {questions.length > 0 && (
          <div className="mt-6 border-t border-gray-100 pt-5">
            <h3 className="mb-3 text-sm font-semibold text-gray-900">
              Your submitted questions
            </h3>

            <div className="space-y-3">
              {questions.map((item, index) => (
                <div
                  key={`${index}-${item}`}
                  className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700"
                >
                  {item}
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-5 text-gray-500">
              The AI response service and connection to authorized Bizflow
              business data will be activated during the integration stage.
            </p>
          </div>
        )}

        {questions.length === 0 && (
          <p className="mt-4 text-xs leading-5 text-gray-500">
            Your business questions will be handled by the connected AI
            service once the advisor backend is integrated.
          </p>
        )}
      </div>
    </div>
  );
}
