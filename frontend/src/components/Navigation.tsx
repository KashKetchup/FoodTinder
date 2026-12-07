import { useNavigate, useLocation } from 'react-router-dom';
import './Navigation.css';

export function Navigation() {
    const location = useLocation();
    const navigate = useNavigate();

    const handleNavClick = (path: string) => {
        if (location.pathname !== path) {
            navigate(path);
        }
    };
    return (
      <nav className="bottom-nav">
        <button 
          className={`nav-btn ${location.pathname === '/' ? 'active' : ''}`} 
          onClick={() => handleNavClick('/')}
        >
          <span className="nav-icon">🏠</span>
          <span>Главная</span>
        </button>

        <button 
          className={`nav-btn ${location.pathname === '/recipes' ? 'active' : ''}`} 
          onClick={() => handleNavClick('/recipes')}
        >
          <span className="nav-icon">🍕</span>
          <span>Рецепты</span>
        </button>

        <button 
          className={`nav-btn ${location.pathname === '/favorites' ? 'active' : ''}`} 
          onClick={() => handleNavClick('/favorites')}
        >
          <span className="nav-icon">❤️</span>
          <span>Избранное</span>
        </button>

        <button 
          className={`nav-btn ${location.pathname === '/diets' ? 'active' : ''}`} 
          onClick={() => handleNavClick('/diets')}
        >
          <span className="nav-icon">🍽️</span>
          <span>Рационы</span>
        </button>

        {document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") !== null ? (<button 
          className={`nav-btn ${location.pathname === '/profile' ? 'active' : ''}`} 
          onClick={() => handleNavClick('/profile')}
        >
          <span className="nav-icon">👤</span>
          <span>Профиль</span>
        </button>) : 
        (<button 
          className={`nav-btn ${location.pathname.startsWith('/login') ? 'active' : ''}`} 
          onClick={() => handleNavClick('/login')}
        >
          <span className="nav-icon">👤</span>
          <span>Войти</span>
        </button>)}
      </nav>
    );
}