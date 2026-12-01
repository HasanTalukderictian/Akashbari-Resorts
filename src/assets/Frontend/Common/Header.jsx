import { useNavigate, useLocation } from "react-router-dom";
import { Navbar, Nav, Container } from "react-bootstrap";

import "../../css/Header.css";
import Logo from "../../image/Akashbari  resort logo png-01.png";

const MENU = [
  { key: "home", label: "HOME", path: "/" },
  { key: "investment", label: "INVESTMENT", path: "/investment" },   // Investment + Packages + Owner
  { key: "benefits", label: "BENEFITS", path: "/benefits" },
  { key: "blog", label: "BLOG", path: "/blog" },
  { key: "club", label: "CLUB", path: "/club" },
  { key: "about", label: "ABOUT US", path: "/about" },
  { key: "event", label: "EVENT", path: "/all-events" },    // Owner + Welcome + Facility
  { key: "achievement", label: "ACHIEVEMENT & REVIEW", path: "/achievement" },
  { key: "gallery", label: "GALLERY", path: "/gallery" },


  // { key: "career", label: "CAREER", path: "/career" },


  { key: "contact", label: "CONTACT US", path: "/contact" },
];

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // একই page এ থাকলে উপরে scroll, না হলে সেই page এ যাও
  const goToPage = (path) => {
    if (location.pathname === path) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      navigate(path);
      window.scrollTo({ top: 0 });
    }
  };

  return (
    <header className="sticky-header shadow-sm">
      <Container>
        {/* collapseOnSelect: mobile এ menu item চাপলে menu বন্ধ হবে */}
        <Navbar expand="lg" collapseOnSelect className="py-2 px-0 header-navbar">
          <Navbar.Brand
            onClick={() => goToPage("/")}
            className="d-flex align-items-center"
            style={{ cursor: "pointer" }}
          >
            <img src={Logo} alt="Logo" className="logo" />
          </Navbar.Brand>

          <Navbar.Toggle />

          <Navbar.Collapse className="header-collapse">
            {/* Menu — মাঝখানে */}
            <Nav className="mx-auto align-items-center menu menu-center">
              {MENU.map((item) => (
                <Nav.Link
                  key={item.key}
                  eventKey={item.key}
                  active={location.pathname === item.path}
                  onClick={() => goToPage(item.path)}
                >
                  {item.label}
                </Nav.Link>
              ))}
            </Nav>

            {/* Button — ডানে */}
            <div className="header-actions">
              <button className="contact-btn" onClick={() => goToPage("/invest-form")}>
                Be an Owner
              </button>
            </div>
          </Navbar.Collapse>
        </Navbar>
      </Container>
    </header>
  );
};

export default Header;