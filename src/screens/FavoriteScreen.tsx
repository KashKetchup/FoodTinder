import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './FavoriteScreen.css';

// ==========================================
// ТИПЫ
// ==========================================
interface Recipe {
  id: number;
  title: string;
  description: string;
  ingredients: string[];
  image_url: string;
  // Поля для popup
  full_description?: string;
  steps?: string[];
  cooking_time?: string;
  servings?: number;
  calories?: number;
}

interface User {
  id: number;
  email: string;
  name?: string;
}

// ==========================================
// УТИЛИТЫ АВТОРИЗАЦИИ
// ==========================================
const auth = {
  getToken: () => localStorage.getItem('token'),
  getUser: (): User | null => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  },
  isAuthorized: () => !!localStorage.getItem('token'),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};

// ==========================================
// API ФУНКЦИИ
// ==========================================

// GET — получить список избранных рецептов пользователя
const fetchFavorites = async (): Promise<Recipe[]> => {
  const token = auth.getToken();
  if (!token) throw new Error('Пользователь не авторизован');

  // --- ЗАГЛУШКА ---
  // return new Promise((resolve) => {
  //   setTimeout(() => {
  //     resolve([
  //       { id: 1, title: "Борщ классический", description: "Наваристый суп со свеклой.", ingredients: ["Свекла", "Капуста", "Говядина"], image_url: "https://images.unsplash.com/photo-1547592180-85f173990554?w=500" },
  //       { id: 2, title: "Паста Карбонара", description: "Итальянская паста с беконом.", ingredients: ["Спагетти", "Бекон", "Яйца"], image_url: "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=500" },
  //     ]);
  //   }, 500);
  // });

  // --- РЕАЛЬНЫЙ GET ЗАПРОС ---
  try {
    const response = await fetch('https://api.ourdomain.com/favorites', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка загрузки избранного (GET):', error);
    throw error;
  }
};

// DELETE — убрать рецепт из избранного
const removeFromFavorites = async (recipeId: number): Promise<boolean> => {
  const token = auth.getToken();
  if (!token) throw new Error('Пользователь не авторизован');

  // --- ЗАГЛУШКА ДЛЯ ТЕСТИРОВАНИЯ ---
  // return new Promise((resolve) => {
  //   setTimeout(() => {
  //     console.log(`Рецепт ${recipeId} удалён из избранного (заглушка)`);
  //     resolve(true);
  //   }, 300);
  // });

  // --- РЕАЛЬНЫЙ DELETE ЗАПРОС ---
  try {
    const response = await fetch(`https://api.ourdomain.com/favorites/${recipeId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return true;
  } catch (error) {
    console.error('Ошибка удаления из избранного (DELETE):', error);
    throw error;
  }
};

// ==========================================
// КОМПОНЕНТ
// ==========================================
export default function FavoriteScreen() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [popupRecipe, setPopupRecipe] = useState<Recipe | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(auth.isAuthorized());

  useEffect(() => {
    if (isAuthorized) {
      loadFavorites();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthorized]);

  const loadFavorites = async () => {
    setLoading(true);
    try {
      const data = await fetchFavorites();
      setFavorites(data);
    } catch (error) {
      console.error('Не удалось загрузить избранное:', error);
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (e: React.MouseEvent, recipeId: number) => {
    e.stopPropagation(); // чтобы не открылся popup
    try {
      await removeFromFavorites(recipeId);
      setFavorites((prev) => prev.filter((r) => r.id !== recipeId));
    } catch (error) {
      console.error('Не удалось удалить рецепт:', error);
      alert('Не удалось удалить рецепт. Попробуйте позже.');
    }
  };

  const handleCreateAccount = () => {
    navigate('/register'); // или '/login', если регистрация там же
  };

  // Если пользователь не авторизован — показываем заглушку
  if (!isAuthorized) {
    return (
      <div className="favorites-container">
        <header className="favorites-header">
          <h1>Избранное</h1>
        </header>
        <div className="unauthorized-state">
          <div className="unauthorized-icon">🔒</div>
          <h2>Вы ещё не зарегистрированы</h2>
          <p>
            Создайте аккаунт, чтобы сохранять любимые рецепты и иметь к ним быстрый доступ.
          </p>
          <button className="btn-create-account" onClick={handleCreateAccount}>
            Создать аккаунт
          </button>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="favorites-container">
        <header className="favorites-header"><h1>Избранное</h1></header>
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Загрузка избранного...</p>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="favorites-container">
      <header className="favorites-header">
        <h1>Избранное</h1>
        <span className="favorites-count">{favorites.length} рецеп.</span>
      </header>

      <main className="favorites-list">
        {favorites.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💔</div>
            <h2>Список пуст</h2>
            <p>Добавляйте рецепты в избранное, нажимая 👍 на главной странице.</p>
            <button className="btn-go-home" onClick={() => navigate('/')}>
              Перейти к рецептам
            </button>
          </div>
        ) : (
          favorites.map((recipe) => (
            <div
              key={recipe.id}
              className="favorite-card"
              onClick={() => setPopupRecipe(recipe)}
            >
              <div className="favorite-image-wrapper">
                <img
                  src={recipe.image_url}
                  alt={recipe.title}
                  className="favorite-image"
                  draggable={false}
                />
              </div>

              <div className="favorite-info">
                <h3 className="favorite-title">{recipe.title}</h3>
                <p className="favorite-description">{recipe.description}</p>
                <div className="favorite-ingredients">
                  <strong>Ингредиенты:</strong>{' '}
                  {recipe.ingredients.slice(0, 4).join(', ')}
                  {recipe.ingredients.length > 4 && '...'}
                </div>
              </div>

              <button
                className="favorite-remove-btn"
                onClick={(e) => handleRemove(e, recipe.id)}
                title="Убрать из избранного"
              >
                ⛔
              </button>
            </div>
          ))
        )}
      </main>

      {/* Popup с полным рецептом */}
      {popupRecipe && (
        <div className="popup-overlay" onClick={() => setPopupRecipe(null)}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
            <button className="popup-close" onClick={() => setPopupRecipe(null)}>✕</button>
            <img src={popupRecipe.image_url} alt={popupRecipe.title} className="popup-image" />
            <div className="popup-body">
              <h2 className="popup-title">{popupRecipe.title}</h2>

              {popupRecipe.cooking_time && (
                <div className="popup-meta">
                  {popupRecipe.cooking_time && <span>⏱ {popupRecipe.cooking_time}</span>}
                  {popupRecipe.servings && <span>🍽 {popupRecipe.servings} порц.</span>}
                  {popupRecipe.calories && <span>🔥 {popupRecipe.calories} ккал</span>}
                </div>
              )}

              {popupRecipe.full_description && (
                <p className="popup-description">{popupRecipe.full_description}</p>
              )}

              <div className="popup-ingredients">
                <h3>Ингредиенты:</h3>
                <ul>
                  {popupRecipe.ingredients.map((ing, idx) => (
                    <li key={idx}>{ing}</li>
                  ))}
                </ul>
              </div>

              {popupRecipe.steps && popupRecipe.steps.length > 0 && (
                <div className="popup-steps">
                  <h3>Приготовление:</h3>
                  <ol>
                    {popupRecipe.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}

function BottomNav() {
  const navigate = useNavigate();
  return (
    <nav className="bottom-nav">
      <button className="nav-btn" onClick={() => navigate('/')}><span className="nav-icon">🏠</span><span>Home</span></button>
      <button className="nav-btn" onClick={() => navigate('/search')}><span className="nav-icon">🔍</span><span>Search</span></button>
      <button className="nav-btn active" onClick={() => navigate('/favorites')}><span className="nav-icon">❤️</span><span>Favorites</span></button>
      <button className="nav-btn" onClick={() => navigate('/login')}><span className="nav-icon">👤</span><span>Login</span></button>
    </nav>
  );
}