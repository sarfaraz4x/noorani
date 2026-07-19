import { Button } from "@/components/ui/button";
import { PhoneCall, Menu, Smartphone, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

const navLinks = [
  { to: "/programs", label: "Programs" },
  { to: "/curriculum", label: "Our Curriculum" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact Us" },
];

const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { user, role } = useAuth();
  const appTarget = role === "super_admin" ? "/admin" : role === "teacher" ? "/teacher" : "/app";

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Top Thin Bar with Phone Number */}
      <div className="w-full bg-teal-600 text-white text-xs md:text-sm font-semibold h-7 md:h-8 shadow-sm z-50 relative">
        <div className="container mx-auto px-4 lg:px-6 h-full flex items-center">
          <span className="flex items-center gap-2">
            <PhoneCall className="w-4 h-4 md:w-5 md:h-5 text-white" />
            <a href="tel:+917461027503" className="hover:underline">+91 74610 27503</a>
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 lg:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 drop-shadow-lg hover:scale-105 transition-transform duration-200" onClick={closeMobileMenu}>
            <div className="w-16 h-16 flex items-center justify-center">
              <img src="/alafaque.png" alt="Al Afaque Logo" className="w-16 h-16 rounded-full object-cover shadow-lg bg-white" />
            </div>
            <div className="flex flex-col ml-1">
              <span className="font-black text-2xl text-primary tracking-tight leading-none drop-shadow-sm font-sans">AL AFAQUE</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-semibold transition-colors duration-200 hover:text-primary hover:scale-105 ${location.pathname === link.to ? 'text-primary font-bold' : 'text-foreground'}`}
              >
                {link.label}
              </Link>
            ))}
            <Button
              variant={location.pathname === "/mobile-app" ? "default" : "outline"}
              size="sm"
              className="rounded-full border-2 border-teal-600 px-4 font-bold text-teal-700 shadow-sm hover:bg-teal-600 hover:text-white"
              asChild
            >
              <Link to="/mobile-app">
                <Smartphone className="mr-1.5 h-4 w-4" />
                Mobile App
              </Link>
            </Button>
          </nav>

          {/* Desktop CTA Buttons */}
          <div className="hidden lg:flex items-center space-x-3">
            {user ? <Button variant="hero" size="lg" asChild><Link to={appTarget}>Open learning app</Link></Button> : <><Button variant="outline" size="lg" className="border-2 border-primary text-primary font-bold hover:bg-primary/10 transition-colors duration-200" asChild><Link to="/auth?login=true">Sign in</Link></Button><Button variant="hero" size="lg" className="shadow-lg" asChild><Link to="/auth">Sign up</Link></Button></>}
          </div>

          {/* Mobile menu button */}
          <button 
            className="lg:hidden p-2 text-foreground hover:text-primary transition-colors"
            onClick={toggleMobileMenu}
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile Navigation Menu - Compact and Card-like */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed top-0 left-0 w-full h-full flex items-start justify-center z-50 bg-black/30">
            <div className="relative mt-6 w-full max-w-xs bg-background rounded-2xl shadow-2xl border border-border p-4 mx-2 animate-fadein">
              {/* Close button always visible */}
              <button
                className="absolute top-2 right-2 p-2 text-foreground hover:text-primary transition-colors z-10"
                onClick={closeMobileMenu}
                aria-label="Close mobile menu"
              >
                <X className="w-6 h-6" />
              </button>
              <nav className="flex flex-col space-y-2 pt-2 pb-2">
                {navLinks.map(link => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`block text-base font-semibold transition-colors duration-200 py-1 ${location.pathname === link.to ? 'text-primary font-bold' : 'text-foreground'} hover:text-primary`}
                    onClick={closeMobileMenu}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/mobile-app"
                  className={`flex items-center gap-2 rounded-xl border-2 border-teal-600 px-3 py-2 text-base font-bold transition-colors ${location.pathname === "/mobile-app" ? "bg-teal-600 text-white" : "text-teal-700 hover:bg-teal-50"}`}
                  onClick={closeMobileMenu}
                >
                  <Smartphone className="h-5 w-5" />
                  Mobile App
                </Link>
              </nav>
              {/* Mobile CTA Buttons - Compact */}
              <div className="flex flex-col space-y-2 pt-2 border-t border-border mt-2">
                {user ? <Button variant="hero" size="sm" asChild><Link to={appTarget} onClick={closeMobileMenu}>Open learning app</Link></Button> : <><Button variant="outline" size="sm" className="border-2 border-primary text-primary font-bold" asChild><Link to="/auth?login=true" onClick={closeMobileMenu}>Sign in</Link></Button><Button variant="hero" size="sm" asChild><Link to="/auth" onClick={closeMobileMenu}>Sign up</Link></Button></>}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
};

export default Header;
