import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Splash from "@/pages/Splash";

export default function SplashGate({ children }: { children: JSX.Element }) {
  const location = useLocation();
  if (location.pathname === "/meeting-assistant") return children;
  const initialPathRef = useRef<string | null>(null);
  if (initialPathRef.current === null) initialPathRef.current = location.pathname;
  const [showSplash, setShowSplash] = useState(true);
  const showSplashRef = useRef(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname !== initialPathRef.current) {
      showSplashRef.current = false;
      setShowSplash(false);
      return;
    }
    const timer = setTimeout(() => {
      if (showSplashRef.current) {
        setShowSplash(false);
        navigate("/login", { replace: true });
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [navigate, location.pathname]);

  if (showSplash) return <Splash />;
  return children;
}
