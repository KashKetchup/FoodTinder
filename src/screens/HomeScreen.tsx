import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './HomeScreen.css';

export interface Recipe {
  id: number;
  title: string;
  description: string;
  ingredients: string[];
  image_url: string;
}

// ==========================================
// API (async/await)
// ==========================================


// GET — получение списка рецептов
const fetchRecipes = async (): Promise<Recipe[]> => {
  // --- ЗАГЛУШКА ---
  // return new Promise((resolve) => {
  //   setTimeout(() => {
  //     resolve([
  //       { id: 1, title: "Борщ классический", description: "Наваристый суп со свеклой, капустой и сметаной. Настоящая классика.", ingredients: ["Свекла", "Капуста", "Говядина", "Сметана", "Чеснок"], image_url: "https://images.unsplash.com/photo-1547592180-85f173990554?w=500&auto=format&fit=crop&q=60" },
  //       { id: 2, title: "Паста Карбонара", description: "Итальянская паста с беконом, яйцом и сыром пармезан. Готовится за 15 минут.", ingredients: ["Спагетти", "Бекон", "Яйца", "Пармезан", "Черный перец"], image_url: "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=500&auto=format&fit=crop&q=60" },
  //       { id: 3, title: "Панкейки с ягодами", description: "Пышные американские блинчики с кленовым сиропом и свежей клубникой.", ingredients: ["Мука", "Молоко", "Яйца", "Клубника", "Кленовый сироп"], image_url: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=500&auto=format&fit=crop&q=60" }
  //     ]);
  //   }, 500);
  // });

  // --- РЕАЛЬНЫЙ GET ЗАПРОС ---
  try {
    const response = await fetch('https://api.ourdomain.com/recipes');
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка загрузки рецептов (GET):', error);
    throw error;
  }
};

const addToFavorites = async (recipeId: number): Promise<boolean> => {
  try {
    const response = await fetch('https://api.ourdomain.com/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipeId }),
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return true;
  } catch (error) {
    console.error('Ошибка добавления в избранное (POST):', error);
    throw error;
  }
};

// ==========================================
// КОМПОНЕНТ
// ==========================================
export default function HomeScreen() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [animDirection, setAnimDirection] = useState<'left' | 'right' | null>(null);
  const [popupRecipe, setPopupRecipe] = useState<Recipe | null>(null); // Состояние для popup

  const navigate = useNavigate();
  const location = useLocation();
  const cardRef = useRef<HTMLDivElement>(null);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchRecipes();
      setRecipes(data);
    } catch (error) {
      console.error('Не удалось загрузить данные, показываем пустой список:', error);
      setRecipes([]);
    } finally {
      setLoading(false);
    }
  };

  const handleNavClick = (path: string) => {
    if (location.pathname !== path) navigate(path);
  };

  const nextRecipe = () => {
    setTimeout(() => {
      setCurrentIndex((prev) => prev + 1);
      setAnimDirection(null);
    }, 300);
  };

  const processAction = async (action: 'left' | 'right') => {
    const currentRecipe = recipes[currentIndex];
    if (!currentRecipe) return;

    setAnimDirection(action);

    if (action === 'right') {
      try {
        await addToFavorites(currentRecipe.id);
      } catch (error) {
        console.error('Не удалось добавить в избранное, но продолжаем работу:', error);
      } finally {
        nextRecipe();
      }
    } else {
      nextRecipe();
    }
  };

  const handleStart = (clientX: number, clientY: number) => {
    setTouchStart({ x: clientX, y: clientY });
  };

  const handleEnd = (clientX: number, clientY: number) => {
    if (!touchStart || !cardRef.current) return;

    const diffX = clientX - touchStart.x;
    const rect = cardRef.current.getBoundingClientRect();
    const swipeThreshold = window.innerWidth * 0.25;

    if (Math.abs(diffX) >= swipeThreshold) {
      processAction(diffX > 0 ? 'right' : 'left');
    } else {
      const relX = clientX - rect.left;
      const leftEdge = rect.width * 0.25;
      const rightEdge = rect.width * 0.75;

      if (relX <= leftEdge) {
        processAction('left');
      } else if (relX >= rightEdge) {
        processAction('right');
      }
    }

    setTouchStart(null);
  };

  const onMouseDown = (e: React.MouseEvent) => handleStart(e.clientX, e.clientY);
  const onMouseUp = (e: React.MouseEvent) => handleEnd(e.clientX, e.clientY);
  const onTouchStart = (e: React.TouchEvent) => handleStart(e.touches[0].clientX, e.touches[0].clientY);
  const onTouchEnd = (e: React.TouchEvent) => handleEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);

  // Обработчики для кнопок действий (останавливаем всплытие, чтобы не срабатывал свайп/клик карточки)
  const stopPropagation = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Загрузка рецептов...</p>
      </div>
    );
  }

  if (currentIndex >= recipes.length) {
    return (
      <div className="container">
        <header className="header"><h1 className="header-title">Вкусные Рецепты</h1></header>
        <div className="empty-state">
          <h2>Рецепты закончились!</h2>
          <p>Загляните позже или измените параметры поиска.</p>
          <button className="retry-btn" onClick={loadData}>Обновить</button>
        </div>
        <BottomNav location={location} handleNavClick={handleNavClick} />
      </div>
    );
  }

  const currentRecipe = recipes[currentIndex];

  return (
    <div className="container">
      <header className="header"><h1 className="header-title">Вкусные Рецепты</h1></header>

      <main className="tinder-container">
        <div
          ref={cardRef}
          className={`recipe-card ${animDirection ? `animate-${animDirection}` : ''}`}
          onMouseDown={onMouseDown}
          onMouseUp={onMouseUp}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className="card-image-wrapper">
            <img
              src={currentRecipe.image_url}
              alt={currentRecipe.title}
              className="recipe-image"
              draggable={false}
            />
          </div>

          <div className="card-content">
            <h2 className="recipe-title">{currentRecipe.title}</h2>
            <p className="recipe-description">{currentRecipe.description}</p>
            <div className="ingredients-section">
              <h3>Ингредиенты:</h3>
              <ul className="ingredients-list">
                {currentRecipe.ingredients.map((ing, idx) => (
                  <li key={idx}>{ing}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Кнопки действий внизу карточки */}
          <div className="card-actions">
            <button
              className="action-btn dislike-btn"
              onClick={() => processAction('left')}
              onMouseDown={stopPropagation}
              onTouchStart={stopPropagation}
              title="Пропустить"
            >
              👎
            </button>
            <button
              className="action-btn details-btn"
              onClick={() => setPopupRecipe(currentRecipe)}
              onMouseDown={stopPropagation}
              onTouchStart={stopPropagation}
              title="Подробнее"
            >
              📖
            </button>
            <button
              className="action-btn like-btn"
              onClick={() => processAction('right')}
              onMouseDown={stopPropagation}
              onTouchStart={stopPropagation}
              title="В избранное"
            >
              👍
            </button>
          </div>
        </div>

        {/* Popup */}
        {popupRecipe && (
          <div className="popup-overlay" onClick={() => setPopupRecipe(null)}>
            <div className="popup-content" onClick={(e) => e.stopPropagation()}>
              <button className="popup-close" onClick={() => setPopupRecipe(null)}>✕</button>
              <img src={popupRecipe.image_url} alt={popupRecipe.title} className="popup-image" />
              <div className="popup-body">
                <h2 className="popup-title">{popupRecipe.title}</h2>
                <p className="popup-description">{popupRecipe.description}</p>
                <div className="popup-ingredients">
                  <h3>Ингредиенты:</h3>
                  <ul>
                    {popupRecipe.ingredients.map((ing, idx) => (
                      <li key={idx}>{ing}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <BottomNav location={location} handleNavClick={handleNavClick} />
    </div>
  );
}

function BottomNav({ location, handleNavClick }: { location: any; handleNavClick: (path: string) => void }) {
  return (
    <nav className="bottom-nav">
      <button className={`nav-btn ${location.pathname === '/' ? 'active' : ''}`} onClick={() => handleNavClick('/')}><span className="nav-icon">🏠</span><span>Home</span></button>
      <button className={`nav-btn ${location.pathname === '/search' ? 'active' : ''}`} onClick={() => handleNavClick('/search')}><span className="nav-icon">🔍</span><span>Search</span></button>
      <button className={`nav-btn ${location.pathname === '/favorites' ? 'active' : ''}`} onClick={() => handleNavClick('/favorites')}><span className="nav-icon">❤️</span><span>Favorites</span></button>
      <button className={`nav-btn ${location.pathname === '/login' ? 'active' : ''}`} onClick={() => handleNavClick('/login')}><span className="nav-icon">👤</span><span>Login</span></button>
    </nav>
  );
}