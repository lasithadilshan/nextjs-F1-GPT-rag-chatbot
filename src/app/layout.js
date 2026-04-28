import "./globals.css";

export const metadata = {
  title: "F1 GPT",
  description: "Formula One AI chatbot powered by RAG and OpenAI",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
