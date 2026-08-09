import "./globals.css";

export const metadata = {
  applicationName: "Workout Tracker",
  title: "Workout Tracker",
  description: "A private bilingual workout log.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
