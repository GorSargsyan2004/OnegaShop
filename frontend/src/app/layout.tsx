import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header/Header";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { CartProvider } from "@/context/CartContext";
import { LoginModalWrapper, FavoritesDrawerWrapper } from "./ClientWrappers";
import CartDrawer from "@/components/CartDrawer/CartDrawer";
import Footer from "@/components/Footer/Footer";

export const metadata: Metadata = {
  title: "Onega Cosmetics",
  description: "Official Onega cosmetics shop official website: products and blog.",
  icons: {
    icon: '/icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hy">
      <body>
        {/* Background Video Layer */}
        <video
          autoPlay
          loop
          muted={true}
          playsInline
          className="background-video"
          src="/background.mp4"
        />



        <LanguageProvider>
          <AuthProvider>
            <CartProvider>
              <Header />
              <main>
                {children}
              </main>
              <Footer />
              <LoginModalWrapper />
              <FavoritesDrawerWrapper />
              <CartDrawer />
            </CartProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
