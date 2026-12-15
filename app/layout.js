import "./globals.css";

export const metadata = {
  title: "AWS SAA-C03 Exam Tutor — free study plan, flashcards & practice quiz",
  description: "Free open-source tutor for the AWS Certified Solutions Architect – Associate (SAA-C03): day-by-day study plans, 40 flashcards, a 24-question practice quiz with explanations, cheat sheets, verified free resources and an exam-day checklist.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
