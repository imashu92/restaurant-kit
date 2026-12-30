import "@fontsource-variable/anek-latin/wdth.css";
import "@fontsource/rozha-one";
import "./globals.css";

export const metadata = { title: "Restaurant kit preview" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
