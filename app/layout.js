import "./globals.css";

export const metadata = {
  title: "AWS SAA-C03 Exam Tutor — free study plan, flashcards & practice quiz",
  description: "Free open-source tutor for the AWS Certified Solutions Architect – Associate (SAA-C03): day-by-day study plans with per-topic learning links, 40 flashcards, Acronym Arcade daily memory game, a 160-term plain-English glossary, a 24-question practice quiz, cheat sheets and verified free resources. Installable as an app.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "SAA Tutor" },
};
export const viewport = { themeColor: "#0b1220" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}" }} />
      </body>
    </html>
  );
}
