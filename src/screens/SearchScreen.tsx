import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import './SearchScreen.css';

// ==========================================
// ТИПЫ
// ==========================================
interface Ingredient {
  id: number;
  name: string;
}

interface SearchFilters {
  blackList: string[];
  whiteList: string[];
}

interface Recipe {
  id: number;
  title: string;
  description: string;
  ingredients: string[];
  image_url: string;
}

// ==========================================
// API ФУНКЦИИ
// ==========================================

// GET — получение ингредиентов из БД для autocomplete
const fetchIngredients = async (query: string): Promise<Ingredient[]> => {
  // --- ЗАГЛУШКА ---
  // return new Promise((resolve) => {
  //   const mockIngredients = [
  //     { id: 1, name: 'свекла' },
  //     { id: 2, name: 'капуста' },
  //     { id: 3, name: 'говядина' },
  //     { id: 4, name: 'сметана' },
  //     { id: 5, name: 'чеснок' },
  //     { id: 6, name: 'спагетти' },
  //     { id: 7, name: 'бекон' },
  //     { id: 8, name: 'яйца' },
  //     { id: 9, name: 'пармезан' },
  //     { id: 10, name: 'мука' },
  //     { id: 11, name: 'молоко' },
  //     { id: 12, name: 'клубника' },
  //   ];
  //   setTimeout(() => {
  //     resolve(mockIngredients.filter(ing => ing.name.includes(query.toLowerCase())));
  //   }, 300);
  // });

  // --- РЕАЛЬНЫЙ GET ЗАПРОС ---
  try {
    const response = await fetch(`https://api.ourdomain.com/ingredients?query=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка загрузки ингредиентов (GET):', error);
    throw error;
  }
};

// POST — поиск рецептов по фильтрам
const searchRecipes = async (filters: SearchFilters): Promise<Recipe[]> => {
  // --- ЗАГЛУШКА ---
  // return new Promise((resolve) => {
  //   setTimeout(() => {
  //     console.log('Поиск с фильтрами:', filters);
  //     resolve([
  //       { id: 1, title: "Борщ классический", description: "Наваристый суп со свеклой.", ingredients: ["Свекла", "Капуста"], image_url: "https://images.unsplash.com/photo-1547592180-85f173990554?w=500" },
  //     ]);
  //   }, 500);
  // });

  // --- РЕАЛЬНЫЙ POST ЗАПРОС ---
  try {
    const response = await fetch('https://api.ourdomain.com/recipes/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(filters),
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка поиска рецептов (POST):', error);
    throw error;
  }
};

// ==========================================
// КОМПОНЕНТ
// ==========================================
export default function SearchScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Состояния для полей ввода
  const [blackInput, setBlackInput] = useState('');
  const [whiteInput, setWhiteInput] = useState('');
  
  // Состояния для списков (инициализируем из URL параметров)
  const [blackList, setBlackList] = useState<string[]>(() => {
    const black = searchParams.get('black');
    return black ? black.split(',').filter(Boolean) : [];
  });
  
  const [whiteList, setWhiteList] = useState<string[]>(() => {
    const white = searchParams.get('white');
    return white ? white.split(',').filter(Boolean) : [];
  });

  // Состояния для autocomplete
  const [blackSuggestions, setBlackSuggestions] = useState<Ingredient[]>([]);
  const [whiteSuggestions, setWhiteSuggestions] = useState<Ingredient[]>([]);
  const [showBlackDropdown, setShowBlackDropdown] = useState(false);
  const [showWhiteDropdown, setShowWhiteDropdown] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Refs для debounce
  const blackDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const whiteDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Обновляем URL параметры при изменении списков
  useEffect(() => {
    const params = new URLSearchParams();
    if (blackList.length > 0) params.set('black', blackList.join(','));
    if (whiteList.length > 0) params.set('white', whiteList.join(','));
    setSearchParams(params);
  }, [blackList, whiteList, setSearchParams]);

  // Debounced функция для получения предложений (black list)
  const fetchBlackSuggestions = useCallback(async (query: string) => {
    if (query.length < 2) {
      setBlackSuggestions([]);
      return;
    }

    setLoadingSuggestions(true);
    try {
      const ingredients = await fetchIngredients(query);
      // Фильтруем уже добавленные теги
      const filtered = ingredients.filter(ing => !blackList.includes(ing.name));
      setBlackSuggestions(filtered);
      setShowBlackDropdown(true);
    } catch (error) {
      console.error('Не удалось загрузить предложения:', error);
      setBlackSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  }, [blackList]);

  // Debounced функция для получения предложений (white list)
  const fetchWhiteSuggestions = useCallback(async (query: string) => {
    if (query.length < 2) {
      setWhiteSuggestions([]);
      return;
    }

    setLoadingSuggestions(true);
    try {
      const ingredients = await fetchIngredients(query);
      const filtered = ingredients.filter(ing => !whiteList.includes(ing.name));
      setWhiteSuggestions(filtered);
      setShowWhiteDropdown(true);
    } catch (error) {
      console.error('Не удалось загрузить предложения:', error);
      setWhiteSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  }, [whiteList]);

  // Обработчик ввода для black list (с debounce)
  const handleBlackInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setBlackInput(value);

    if (blackDebounceRef.current) clearTimeout(blackDebounceRef.current);
    blackDebounceRef.current = setTimeout(() => {
      fetchBlackSuggestions(value);
    }, 300); // 300мс задержка
  };

  // Обработчик ввода для white list (с debounce)
  const handleWhiteInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setWhiteInput(value);

    if (whiteDebounceRef.current) clearTimeout(whiteDebounceRef.current);
    whiteDebounceRef.current = setTimeout(() => {
      fetchWhiteSuggestions(value);
    }, 300);
  };

  // Добавление тега из dropdown (black list)
  const handleBlackSelect = (ingredient: Ingredient) => {
    if (!blackList.includes(ingredient.name)) {
      setBlackList([...blackList, ingredient.name]);
    }
    setBlackInput('');
    setBlackSuggestions([]);
    setShowBlackDropdown(false);
  };

  // Добавление тега из dropdown (white list)
  const handleWhiteSelect = (ingredient: Ingredient) => {
    if (!whiteList.includes(ingredient.name)) {
      setWhiteList([...whiteList, ingredient.name]);
    }
    setWhiteInput('');
    setWhiteSuggestions([]);
    setShowWhiteDropdown(false);
  };

  // Добавление тега по Enter (black list)
  const handleBlackAdd = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && blackInput.trim()) {
      e.preventDefault();
      const tag = blackInput.trim().toLowerCase();
      if (!blackList.includes(tag)) {
        setBlackList([...blackList, tag]);
      }
      setBlackInput('');
      setBlackSuggestions([]);
      setShowBlackDropdown(false);
    }
  };

  // Добавление тега по Enter (white list)
  const handleWhiteAdd = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && whiteInput.trim()) {
      e.preventDefault();
      const tag = whiteInput.trim().toLowerCase();
      if (!whiteList.includes(tag)) {
        setWhiteList([...whiteList, tag]);
      }
      setWhiteInput('');
      setWhiteSuggestions([]);
      setShowWhiteDropdown(false);
    }
  };

  // Удаление тега
  const handleBlackRemove = (tagToRemove: string) => {
    setBlackList(blackList.filter(tag => tag !== tagToRemove));
  };

  const handleWhiteRemove = (tagToRemove: string) => {
    setWhiteList(whiteList.filter(tag => tag !== tagToRemove));
  };

  // Кнопка поиска
  const handleSearch = async () => {
    try {
      const results = await searchRecipes({ blackList, whiteList });
      console.log('Найдено рецептов:', results.length);
      // Здесь можно передать результаты на главную через state или context
      navigate('/', { state: { searchResults: results, filters: { blackList, whiteList } } });
    } catch (error) {
      console.error('Поиск не удался:', error);
      alert('Не удалось выполнить поиск. Попробуйте позже.');
    }
  };

  // Очистка всех фильтров
  const handleClearAll = () => {
    setBlackList([]);
    setWhiteList([]);
    setBlackInput('');
    setWhiteInput('');
    setBlackSuggestions([]);
    setWhiteSuggestions([]);
    setSearchParams({});
  };

  // Закрытие dropdown при клике вне
  useEffect(() => {
    const handleClickOutside = () => {
      setShowBlackDropdown(false);
      setShowWhiteDropdown(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="search-container">
      <header className="search-header">
        <h1>Фильтр рецептов</h1>
      </header>

      {/* BLACK LIST */}
      <section className="filter-section black-list-section">
        <h2 className="section-title">Black List</h2>
        <p className="section-description">Ингредиенты, которые НЕ должны быть в рецепте</p>
        
        <div className="input-wrapper">
          <input
            type="text"
            className="filter-input"
            placeholder="Введите ингредиент..."
            value={blackInput}
            onChange={handleBlackInputChange}
            onKeyDown={handleBlackAdd}
            onFocus={() => blackSuggestions.length > 0 && setShowBlackDropdown(true)}
          />
          {loadingSuggestions && showBlackDropdown && (
            <div className="dropdown-loading">Загрузка...</div>
          )}
          {showBlackDropdown && blackSuggestions.length > 0 && (
            <div className="autocomplete-dropdown" onClick={(e) => e.stopPropagation()}>
              {blackSuggestions.map((ing) => (
                <div
                  key={ing.id}
                  className="dropdown-item"
                  onClick={() => handleBlackSelect(ing)}
                >
                  {ing.name}
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="tags-container">
          {blackList.map((tag) => (
            <span key={tag} className="tag tag-black">
              {tag}
              <button className="tag-remove" onClick={() => handleBlackRemove(tag)}>×</button>
            </span>
          ))}
          {blackList.length === 0 && (
            <span className="empty-message">Нет запрещенных ингредиентов</span>
          )}
        </div>
      </section>

      {/* WHITE LIST */}
      <section className="filter-section white-list-section">
        <h2 className="section-title">White List</h2>
        <p className="section-description">Обязательные ингредиенты (хотя бы один должен быть)</p>
        
        <div className="input-wrapper">
          <input
            type="text"
            className="filter-input"
            placeholder="Введите ингредиент..."
            value={whiteInput}
            onChange={handleWhiteInputChange}
            onKeyDown={handleWhiteAdd}
            onFocus={() => whiteSuggestions.length > 0 && setShowWhiteDropdown(true)}
          />
          {loadingSuggestions && showWhiteDropdown && (
            <div className="dropdown-loading">Загрузка...</div>
          )}
          {showWhiteDropdown && whiteSuggestions.length > 0 && (
            <div className="autocomplete-dropdown" onClick={(e) => e.stopPropagation()}>
              {whiteSuggestions.map((ing) => (
                <div
                  key={ing.id}
                  className="dropdown-item"
                  onClick={() => handleWhiteSelect(ing)}
                >
                  {ing.name}
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="tags-container">
          {whiteList.map((tag) => (
            <span key={tag} className="tag tag-white">
              {tag}
              <button className="tag-remove" onClick={() => handleWhiteRemove(tag)}>×</button>
            </span>
          ))}
          {whiteList.length === 0 && (
            <span className="empty-message">Нет обязательных ингредиентов</span>
          )}
        </div>
      </section>

      <div className="action-buttons">
        <button className="btn-clear" onClick={handleClearAll}>🗑️ Очистить всё</button>
        <button className="btn-search" onClick={handleSearch}>🔍 Поиск рецептов</button>
      </div>

      <nav className="bottom-nav">
        <button className="nav-btn" onClick={() => navigate('/')}><span className="nav-icon">🏠</span><span>Home</span></button>
        <button className="nav-btn active" onClick={() => navigate('/search')}><span className="nav-icon">🔍</span><span>Search</span></button>
        <button className="nav-btn" onClick={() => navigate('/favorites')}><span className="nav-icon">❤️</span><span>Favorites</span></button>
        <button className="nav-btn" onClick={() => navigate('/login')}><span className="nav-icon">👤</span><span>Login</span></button>
      </nav>
    </div>
  );
}