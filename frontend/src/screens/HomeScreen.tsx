import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation } from '../components/Navigation';

export default function HomeScreen() {
    const navigate = useNavigate();

    const gotoRecipes = () => {
        navigate("/recipes");
    };

    useEffect(() => {
        if (document.cookie.match("(^|;)\\s*token\\s*=\\s*([^;]+)") !== null &&
            document.referrer.indexOf(location.protocol + "//" + location.host) === 0) {
            gotoRecipes();
            return;
        }
    }, []);

    return (
        <div className='container'>
            <header className="header">
                <h1 className="header-title">FoodTinder</h1>
            </header>
            <main>
                <h2>
                    Приветственная страница
                </h2>
                <p>
                    Здесь просто информация о приложении
                </p>
                <button className="btn-recipes" onClick={gotoRecipes}>
                    К рецептам
                </button>
            </main>
            <Navigation />
        </div>
    );
}