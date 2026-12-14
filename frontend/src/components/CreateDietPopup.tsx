import { useState } from "react";
import { DietInfo } from "../types/Types.tsx";
import "../styles/CreateDietPopup.css";
import "../styles/PopupWindows.css"

interface AddDietRecipeProps {
    initInfo: DietInfo;
    dietsInfo: DietInfo[];
    onApply: (newInfo: DietInfo) => void;
    onClose: () => void;
}

export function CreateDietPopup({ initInfo,
    dietsInfo, onApply, onClose } : AddDietRecipeProps) {
    const id = initInfo.id;
    const [nameInput, setNameInput] = useState(initInfo.name);
    const [daysCount, setDaysCount] = useState(initInfo.daysCount);
    const [mealsNamesInput, setMealsNamesInput] = useState(initInfo.mealsNames.join(','));

    const daysCountData = [
        {
            name: "1 день",
            count: 1,
        },
        {
            name: "3 дня",
            count: 3,
        },
        {
            name: "7 дней",
            count: 7,
        }
    ];

    const handleApply = () => {
        const nameCheck = dietsInfo.find(
            (info) => info.name == nameInput && info.id !== id);
        if (nameCheck === undefined && nameInput.length >= 4) {
            onApply({
                id: id,
                name: nameInput,
                daysCount: daysCount,
                mealsNames: mealsNamesInput.split(',').map((name) => name.trim())
            })
        }
    };

    return (
        <div className="popup-overlay">
            <div className="create-diet-popup">
                <p className="create-diet-title">
                    {id === 0 ? "Создать новый" : "Отредактировать"} рацион
                </p>
                <div className="create-diet-popup-inputs">
                    <label className="create-diet-name">
                        <span className="create-diet-name-title">Название:</span>
                        <span className="checked-wrapper">
                            <input className="create-diet-name-input checked-value"
                                value={nameInput}
                                onChange={(e) => setNameInput(e.target.value)}
                                placeholder="Название рациона"
                                minLength={4}
                                required/>
                            <span className="checked-hint">Длина должна быть не меньше 4</span>
                        </span>
                    </label>
                    <fieldset className="create-diet-period">
                        <legend className="create-diet-period-title">На период:</legend>
                        {daysCountData.map((data) => (
                            <label className="create-diet-period-item"
                                key={data.count}>
                                <input type="radio"
                                    name="days-count" 
                                    checked={daysCount === data.count}
                                    onChange={() => setDaysCount(data.count)}/>
                                {data.name}
                            </label>
                        ))}
                    </fieldset>
                    <label className="create-diet-meals">
                        <span className="create-diet-meals-title">Приёмы пищи:</span>
                        <input className="create-diet-meals-input"
                            value={mealsNamesInput}
                            onChange={(e) => setMealsNamesInput(e.target.value)}
                            placeholder="Названия через запятые"/>
                    </label>
                </div>
                <fieldset className="create-diet-action-buttons">
                    <button className="create-diet-ok"
                        onClick={handleApply}>ОК</button>
                    <button className="create-diet-cancel"
                        onClick={onClose}>Отмена</button>
                </fieldset>
            </div>
        </div>
    );
}