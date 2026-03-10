import { Home, CreditCard, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  to: string;
}

const NavItem = ({ icon, label, isActive, to }: NavItemProps) => (
  <Link
    to={to}
    className={isActive ? "nav-item-active" : "nav-item"}
  >
    {icon}
    <span className="text-xs font-medium">{label}</span>
  </Link>
);

const BottomNav = () => {
  const location = useLocation();

  const navItems = [
    { id: "/", icon: <Home className="w-5 h-5" />, label: "Home" },
    { id: "/payments", icon: <CreditCard className="w-5 h-5" />, label: "Lipia" },
    { id: "/profile", icon: <User className="w-5 h-5" />, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-lg border-t border-border md:hidden">
      <div className="flex items-center justify-around py-2 px-2">
        {navItems.map((item) => (
          <NavItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            isActive={location.pathname === item.id}
            to={item.id}
          />
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
