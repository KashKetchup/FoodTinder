import { Ingredient } from "../types/Types.tsx";
import "../styles/PopupWindows.css";
import "../styles/ShopListPopup.css";

interface ShopListProps {
    ingredients: Ingredient[];
    onClose: () => void;
}

export function ShopListPopup({ ingredients, onClose} : ShopListProps) {
    const normalizedIngredients = ingredients.map((ingredient) => {
            switch (ingredient.measure) {
                case "г":
                    if (ingredient.amount > 1000) {
                        return {
                            name: ingredient.title,
                            amount: ingredient.amount / 1000,
                            measure: "кг"
                        }
                    }
                    return {
                        name: ingredient.title,
                        amount: ingredient.amount,
                        measure: "г"
                    }
                case "мл":
                    if (ingredient.amount > 1000) {
                        return {
                            name: ingredient.title,
                            amount: ingredient.amount / 1000,
                            measure: "л"
                        }
                    }
                    return {
                        name: ingredient.title,
                        amount: ingredient.amount,
                        measure: "мл"
                    }
                default:
                    return {
                        name: ingredient.title,
                        amount: ingredient.amount,
                        measure: ingredient.measure
                    }
            }
        });
    const download = (data: string, filename: string) => {
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();

        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    const downloadIngredientsAsJSON = () => {
        download(JSON.stringify(normalizedIngredients), "diets.json");
    };

    const downloadIngredientsAsCSV = () => {
        download(normalizedIngredients.map(
            (ingredient) => [ingredient.name, ingredient.amount, ingredient.measure].join(';')
        ).join('\n'), "diets.csv");
    };

    return (
        <div className="popup-overlay">
            <div className="shop-list">
                <p className="shop-list-title">Список покупок</p>
                {ingredients.length === 0 ? (
                    <p className="shop-list-empty">Нет ингредиентов</p>
                ) : (
                    <ul className="shop-list-ingredients">
                        {ingredients.map((ingredient) => (
                            <li key={ingredient.id}>
                                <div className="shop-list-dots">
                                    <span className="shop-list-item">{ingredient.title}</span>
                                    <span className="shop-list-value">{ingredient.amount} {ingredient.measure}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
                <fieldset className="shop-list-buttons">
                    {ingredients.length !== 0 && (
                        <button className="shop-list-json"
                            onClick={downloadIngredientsAsJSON}>Скачать в JSON</button>
                    )}
                    {ingredients.length !== 0 && (
                        <button className="shop-list-csv"
                            onClick={downloadIngredientsAsCSV}>Скачать в CSV</button>
                    )}
                    <button className="shop-list-close"
                        onClick={onClose}>Закрыть</button>
                </fieldset>
            </div>
        </div>
    );
}