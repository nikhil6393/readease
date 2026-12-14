import { NavLink } from "react-router-dom";

export function SidebarLayout({ email, onSignOut, children }) {
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Dashboard navigation">
        <h1>ReadEase</h1>
        <p>{email}</p>
        <nav className="nav">
          <NavLink to="/profiles">Profiles</NavLink>
          <NavLink to="/words">Saved words</NavLink>
          <NavLink to="/study">Study</NavLink>
          <NavLink to="/account">Account</NavLink>
        </nav>
        <button type="button" onClick={onSignOut}>
          Sign out
        </button>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
