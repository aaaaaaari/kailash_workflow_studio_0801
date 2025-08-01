import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/configs/routeConfig";

interface LogoProps {
  className?: string;
  onNavigate?: (to: string) => void;
}

const Logo: React.FC<LogoProps> = ({ className = "", onNavigate }) => {
  const navigate = useNavigate();

  const handleLogoClick = () => {
    if (onNavigate) {
      onNavigate(ROUTES.HOME);
    } else {
      navigate(ROUTES.HOME);
    }
  };

  return (
    <div
      className={`logo cursor-pointer hover:text-purple-400 transition-colors ${className}`}
      onClick={handleLogoClick}
      title="Click to go to home"
    >
      Kailash
    </div>
  );
};

export default Logo;
