import { NavLink } from 'react-router-dom';

// Simple top navigation bar with active link highlighting
function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/resources" className="brand">
          SlotSync
        </NavLink>
        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/resources"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Resources
          </NavLink>
          <NavLink
            to="/bookings"
            end
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Bookings
          </NavLink>
          <NavLink
            to="/bookings/new"
            className={({ isActive }) =>
              isActive ? 'nav-link nav-cta active' : 'nav-link nav-cta'
            }
          >
            + New Booking
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
