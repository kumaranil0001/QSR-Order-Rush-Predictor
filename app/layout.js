import './globals.css';

export const metadata = {
  title: 'QSR Rush Predictor — AI Kitchen & Prep Command Center',
  description:
    'Client-side QSR demand forecasting, rush alerts, wastage reduction, and Gemini AI kitchen advisor.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
