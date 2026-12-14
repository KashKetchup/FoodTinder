import { useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { LayoutContextType } from '../layouts/Layout';
import "../styles/HomeScreen.css"

export default function HomeScreen() {
  const { setTitle } = useOutletContext<LayoutContextType>();

  useEffect(() => {
    setTitle('FoodTinder');
  }, [setTitle]);
    const navigate = useNavigate();

    const gotoRecipes = () => {
        navigate("/recipes");
    };

    return (
        <div className='home-container'>
            <h2 className="hello-title">
                Что такое FoodTinder?
            </h2>
            <p className="hello-info">
                FoodTinder - приложение, позволяющее подбирать вкусные рецепты на каждый день.<br/>
                Смахивайте рецепты вправо, если они Вам понравились, или влево, если не интересны.<br/>
                Можете составить собственное расписание на несколько дней вперёд, и удобный калькулятор сам посчитает все необходимые продукты.
            </p>
            <p className="hello-what-are-you-waiting-for">
                Так чего же Вы ждёте?
            </p>
            <button className="btn-hello-recipes" onClick={gotoRecipes}>
                К рецептам &gt;
            </button>
        </div>
    );
}