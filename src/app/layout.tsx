import { MessagesSquare } from "lucide-react";
import "./style.css";
export const metadata = { title: "QuoteDesk | Request a Quote" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <nav>
            <strong>
              <i>
                <MessagesSquare size={23} />
              </i>
              Quote<b>Desk</b>
            </strong>
            <span>🇦🇪 &nbsp;United Arab Emirates</span>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
