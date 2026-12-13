import { useState } from "react";
import { DietInfo } from "../types/Types.tsx";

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
    const [mealsNames, setMealsNames] = useState(initInfo.mealsNames);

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
        if (nameCheck === undefined) {
            onApply({
                id: id,
                name: nameInput,
                daysCount: daysCount,
                mealsNames: mealsNames
            })
        }
    };

    return (
        <div className="container">
            <input 
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}/>
            <fieldset>
                {daysCountData.map((data) => (
                    <label>
                        <input type="radio"
                            name="days-count" 
                            checked={daysCount === data.count}
                            onChange={() => setDaysCount(data.count)}/>
                        {data.name}
                    </label>
                ))}
            </fieldset>
            
            <button onClick={handleApply}>ОК</button>
            <button onClick={onClose}>Отмена</button>
        </div>
    );
}