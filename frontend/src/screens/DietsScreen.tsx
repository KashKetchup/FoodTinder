import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DietInfo } from '../types/Types.tsx';
import { Navigation } from '../components/Navigation.tsx';
import './DietsScreen.css';
import './SearchScreen.css';
import { DietsCard } from '../components/DietCard.tsx';
import { DietsList } from '../components/DietsList.tsx';

export default function DietsScreen() {
  const [openedDiet, setOpenedDiet] = useState<DietInfo | null>(null);
  const [dietsInfo, setDietsInfo] = useState<DietInfo[]>();
  const navigate = useNavigate();

  const requestLogin = () => {
    navigate(`/login?redirect=/diets`);
  };

  const fetchDiets = async () => {
    return fetch(`/backend/diets`)
        .then((response) => {
          return response.json();
        })
        .catch((error) => {
          console.error('Ошибка загрузки рецептов:', error);
        });
  };

  const loadData = async () => {
    try {
      const dataDiets = await fetchDiets();
      if (dataDiets.state_flag === 0) {
        alert("Ошибка сервера");
        return;
      }
      if (dataDiets.access_flag === 0) {
        requestLogin();
        return;
      }
      setDietsInfo(dataDiets.dietsInfo);
    } catch (error) {
      console.error('Ошибка загрузки избранных рецептов:', error);
    }
  };

  useEffect(() => {
    if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") === null) {
        requestLogin();
        return;
    }
    loadData();
  }, []);

  if (dietsInfo === undefined) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  const addDiet = (dietInfo: DietInfo) => {
    if (dietInfo.id === 0) {
        setDietsInfo((oldsInfo) => {
          if (oldsInfo === undefined) {
            return [dietInfo];
          }
          return [...oldsInfo, dietInfo]
        });
    } else {
      const editIndex = dietsInfo.findIndex((info) => info.id === dietInfo.id);
      if (editIndex !== -1) {
        setDietsInfo((oldsInfo) => {
          if (oldsInfo === undefined) {
            return [dietInfo];
          }
          return oldsInfo.map((info, index) => {
            if (index !== editIndex) {
              return info;
            }
            return dietInfo;
          })
        });
      }
    }
  };

  const deleteDiet = (id: number) => {
    setDietsInfo((oldsInfo) => {
      if (oldsInfo === undefined) {
        return oldsInfo;
      }
      return oldsInfo.filter((info) => info.id !== id);
    })
  }

  const handleMealsUpdate = (meals: string) => {
    if (openedDiet !== null) {
      const newDietInfo = {
        ...openedDiet,
        meals: meals
      }
      addDiet(newDietInfo);
    }
  }

  return (
    <div className="container">
      {openedDiet !== null ? (
        <DietsCard 
          name={openedDiet.name}
          id={openedDiet.id}
          startMeals={openedDiet.mealsNames}
          onMealsUpdate={handleMealsUpdate}
          onClose={() => setOpenedDiet(null)}/>
      ) : (
        <DietsList 
          dietsInfo={dietsInfo}
          onDietAdd={addDiet}
          onDietDelete={deleteDiet}
          onDietOpen={(diet: DietInfo) => setOpenedDiet(diet)}/>
      )}
      <Navigation />
    </div>
  );
}