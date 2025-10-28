import { cn } from "../../shared/utils/cn";

const Header = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'upload', label: 'Upload' },
    { id: 'library', label: 'Library' }
  ];

  return (
    <header className="w-full bg-dark-card border-b border-dark-border shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 font-semibold text-lg text-dark-text-primary">
          <img src="/logo.png" alt="RideLVL Logo" className="w-10 h-10 object-contain" />
          <span>RideLVL</span>
        </div>

        {/* Navigation - Hidden on mobile */}
        <nav className="ml-auto hidden md:flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "px-3 py-2 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "text-bright-orange border-b-2 border-bright-orange"
                  : "text-dark-text-secondary hover:text-dark-text-primary"
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Header;