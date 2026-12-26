import "./globals.css";

export const metadata = {
  title: "FinanceGPT",
  description: "The place to go for all your financial data questions!",
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
};

export default RootLayout;
