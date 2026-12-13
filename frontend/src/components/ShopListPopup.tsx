import { Ingredient } from "../types/Types.tsx";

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
        <div
        className="container">
            {ingredients.length === 0 ? (
                <p>Нет ингредиентов</p>
            ) : (
                ingredients.map((ingredient) => (
                    <p key={ingredient.id}>
                        {ingredient.title} {ingredient.amount} {ingredient.measure}
                    </p>
                ))
            )}
            <button onClick={downloadIngredientsAsJSON}>Скачать в JSON</button>
            <button onClick={downloadIngredientsAsCSV}>Скачать в CSV</button>
            <button onClick={onClose}>Закрыть</button>
        </div>
    );
}