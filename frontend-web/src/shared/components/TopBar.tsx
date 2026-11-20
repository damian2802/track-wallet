import "../styles/TopBar.css";

interface TopBarProps {
  onOpenMenu: () => void;
}

// Bar with the logo and a menu button, shown instead of the sidebar on small screens.
export default function TopBar({ onOpenMenu }: TopBarProps) {
  return (
    <header className="top-bar d-flex d-md-none align-items-center gap-2 px-3 py-2 bg-dark text-white">
      <button type="button" className="btn btn-outline-light btn-sm" aria-label="Open menu" onClick={onOpenMenu}>
        ☰
      </button>
      <img src="/logo-mark.png" alt="" className="top-bar__logo" />
      <span className="fw-bold">TrackWallet</span>
    </header>
  );
}
