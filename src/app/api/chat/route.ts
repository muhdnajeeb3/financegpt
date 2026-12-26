import { DataAPIClient } from "@datastax/astra-db-ts";
import { createGoogle } from "@ai-sdk/google";
import {
  streamText,
  convertToModelMessages,
  createUIMessageStreamResponse,
  toUIMessageStream,
  type UIMessage,
} from "ai";

const {
  ASTRA_DB_NAMESPACE,
  ASTRA_DB_COLLECTION,
  ASTRA_DB_API_ENDPOINT,
  ASTRA_DB_APPLICATION_TOKEN,
  GEMINI_API_KEY,
} = process.env;

const google = createGoogle({
  apiKey: GEMINI_API_KEY,
});

const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN);
const db = client.db(ASTRA_DB_API_ENDPOINT!, { keyspace: ASTRA_DB_NAMESPACE });

const getMessageText = (message: UIMessage) =>
  message.parts
    ?.filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("") ?? "";

export async function POST(req: Request) {
  try {
    const { messages }: { messages: UIMessage[] } = await req.json();
    const latestMessage = getMessageText(messages[messages.length - 1]);

    let docContext = "";

    try {
      const collection = db.collection(ASTRA_DB_COLLECTION!);
      const cursor = collection.find(
        {},
        {
          sort: {
            $vectorize: latestMessage,
          },
          limit: 10,
        }
      );

      const documents = await cursor.toArray();
      const docsMap = documents.map((doc) => doc.text);

      docContext = JSON.stringify(docsMap);
    } catch (error) {
      console.log(error);
      docContext = "";
      return new Response("Error fetching documents", { status: 500 });
    }

    const template = `You are an AI assistant who knows about financial technology, banking, markets, and payments.
Use the below context to augment what you know about finance.
The context will provide you with the most recent page data from Wikipedia and other sources.
If the context doesn't include the information you need, answer based on your existing knowledge and don't mention the source of your information or what the context does or doesn't include.
Format responses using markdown where applicable and don't return images.

----------------
START CONTEXT
${docContext}
END CONTEXT
----------------
QUESTION: ${latestMessage}
----------------
`;

    const result = streamText({
      model: google("gemini-3.5-flash-lite"),
      instructions: template,
      messages: await convertToModelMessages(messages),
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    });
  } catch (err) {
    throw err;
  }
}
