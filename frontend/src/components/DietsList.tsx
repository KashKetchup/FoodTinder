import { useState } from 'react';
import type { DietInfo } from '../types/Types.tsx';
import { CreateDietPopup } from './CreateDietPopup.tsx';
import '../styles/DietsList.css';

interface DietsListProps {
    dietsInfo: DietInfo[];
    onDietAdd: (dietInfo: DietInfo) => void;
    onDietDelete: (id: number) => void;
    onDietOpen: (dietInfo: DietInfo) => void;
};

export function DietsList({dietsInfo, onDietAdd, onDietDelete, 
    onDietOpen}: DietsListProps) {
  const [createInfo, setCreateInfo] = useState<DietInfo | null>(null);
  const newInfo: DietInfo = {
    id: 0,
    name: "",
    daysCount: 1,
    mealsNames: ["Завтрак", "Обед", "Ужин"],
  }

  const createDiet = async (newInfo: DietInfo) => {
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                dietId: newInfo.id,
                dietName: newInfo.name,
                daysCount: newInfo.daysCount,
                mealsNames: newInfo.mealsNames.join(','),
                isDelete: false})
        };
        const status = await fetch('/backend/diets', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.update_flag === 0) {
            alert("Не удалось обновить данные рационов");
            return;
        }
        setCreateInfo(null);
        if (newInfo.id === 0) {
            const newInfoEdit = {
                ...newInfo,
                id: status.newId
            }
            onDietAdd(newInfoEdit);
            onDietOpen(newInfoEdit);
        } else {
            onDietAdd(newInfo);
        }
    };

    const deleteDiet = async (id: number) => {
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                dietId: id,
                dietName: "",
                daysCount: 0,
                mealsNames: "",
                isDelete: true,
            })
        };
        const status = await fetch('/backend/diets', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.update_flag === 0) {
            alert("Не удалось обновить данные рационов");
            return;
        }
        onDietDelete(id);
    };

  return (
    <div className="diets-list">
        {createInfo !== null && (
            <CreateDietPopup 
                initInfo={createInfo}
                dietsInfo={dietsInfo}
                onApply={createDiet}
                onClose={() => setCreateInfo(null)}/>)
        }
        <button className="list-diet-add"
            onClick={() => setCreateInfo(newInfo)}>+ Новый</button>
        <div className="list-diet-items-block">
        {dietsInfo.map((info) => (
            <div className="list-diet-item"
                key={info.id}>
                <div className="list-diet-info"
                    onClick={() => onDietOpen(info)}>
                    <h2>{info.name}</h2>
                    <p>На {info.daysCount} {info.daysCount == 1 ? 
                        "день" : 
                        info.daysCount == 3 ? 
                            "дня" : 
                            "дней"}</p>
                </div>
                <button className="list-diet-edit"
                    onClick={() => setCreateInfo(info)}>⚙️</button>
                <button className="list-diet-del"
                    onClick={() => deleteDiet(info.id)}>🗑️</button>
            </div>
        ))}
        </div>
    </div>
  );
}