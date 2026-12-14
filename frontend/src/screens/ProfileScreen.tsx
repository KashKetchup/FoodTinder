import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { LayoutContextType } from '../layouts/Layout';
import { Profile, Tag } from "../types/Types";
import { AutocompleteInput } from "../components/AutocompleteInput";
import "../styles/ProfileScreen.css";

export default function ProfileScreen() {
  const { setTitle } = useOutletContext<LayoutContextType>();

  useEffect(() => {
    setTitle('Профиль');
  }, [setTitle]);
    const navigate = useNavigate();
    const [profile, setProfile] = useState<Profile>();
    const [altProfile, setAltProfile] = useState<Profile>();

    const [allIngs, setAllIngs] = useState<Tag[]>([]);
    const [allTags, setAllTags] = useState<Tag[]>([]);

    const fetchProfile = async () => {
        return fetch("/backend/profile")
            .then((response) => response.json())
            .catch((error) => {
                console.error('Ошибка загрузки профиля:', error);
            });
    };

    const fetchTagsIngs = () => {
        return fetch("/backend/search")
            .then((res) => res.json())
            .catch((error) => {
                console.error('Ошибка загрузки тегов:', error);
            });
    };

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const data = await fetchTagsIngs();
            if (data.state_flag === 0) {
                alert("Ошибка сервера");
                return;
            }
            setAllIngs(data.ingredients);
            setAllTags(data.tags)
            const profileData = await fetchProfile();
            if (profileData.state_flag === 0) {
                alert("Ошибка сервера");
                return;
            }
            if (profileData.access_flag === 0) {
                requestLogin();
                return;
            }
            setProfile(profileData.profile);
            setAltProfile(profileData.profile);
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
        }
    };

    const requestLogin = () => {
        navigate("/login?redirect=/profile");
    };

    const updateProfile = async () => {
        if (altProfile === undefined || altProfile.name.length < 4) {
            return;
        }
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(altProfile)
        };
        const status = await fetch('/backend/profile', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.update_flag === 0) {
            alert("Не удалось обновить данные профиля");
            return;
        }
        setProfile(altProfile);
    };

    const logout = async () => {
        const requestOptions = {
            method: 'POST'
        };
        const status = await fetch('/backend/logout', requestOptions)
            .then(response => response.json());
        if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
        }
        if (status.exit_flag === 0) {
            alert("Не удалось выйти из профиля");
            return;
        }
        requestLogin();
    };

    if (profile === undefined || altProfile === undefined) {
        return (
        <div className="loading-container">
            <div className="spinner"></div>
        </div>
        );
    }

    const addTag = (tagToAdd: Tag, listToAdd: Tag[]) => {
        if (listToAdd === altProfile.excIngs) {
            setAltProfile((oldProfile) => {
                if (oldProfile !== undefined) {
                    return {
                        ...oldProfile,
                        excIngs: [
                            ...oldProfile.excIngs,
                            tagToAdd
                        ]}
                }
                return oldProfile;
                });
        } else {
            setAltProfile((oldProfile) => {
                if (oldProfile !== undefined) {
                    return {
                        ...oldProfile,
                        excTags: [
                            ...oldProfile.excTags,
                            tagToAdd
                        ]}
                }
                return oldProfile;
                });
        }
    };

    const removeTag = (tagToRemove: Tag, listToRemove: Tag[]) => {
        if (listToRemove === altProfile.excIngs) {
            setAltProfile((oldProfile) => {
                if (oldProfile !== undefined) {
                    return {
                        ...oldProfile,
                        excIngs: oldProfile.excIngs.filter((tag) => tag !== tagToRemove)}
                    }
                return oldProfile;
                });
        } else {
            setAltProfile((oldProfile) => {
                if (oldProfile !== undefined) {
                    return {
                        ...oldProfile,
                        excTags: oldProfile.excTags.filter((tag) => tag !== tagToRemove)}
                    }
                return oldProfile;
                });
        }
    };

    return (
        <div className="profile-container">
            <label className="profile-name">
                <span className="profile-name-title">Имя</span>
                <span className="checked-wrapper">
                    <input className="profile-name-input checked-value"
                        type="text"
                        value={altProfile.name}
                        onChange={(e) => setAltProfile((oldProfile) => {
                            if (oldProfile !== undefined) {
                                return {...oldProfile, name: e.target.value};
                            }
                            return oldProfile;
                        })}
                        minLength={4}
                        required/>
                    <span className="checked-hint">Длина должна быть не меньше 4</span>
                </span>
            </label>
            <label className="profile-birthday">
                <span className="profile-birthday-title">Дата рождения</span>
                <input className="profile-birthday-input"
                    type="date"
                    value={altProfile.birthday}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, birthday: e.target.value};
                        }
                        return oldProfile;
                    })}/>
            </label>
            <label className="profile-height">
                <span className="profile-height-title">Рост</span>
                <input className="profile-height-input"
                    type="number"
                    value={altProfile.height}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, height: Number.parseInt(e.target.value)};
                        }
                        return oldProfile;
                    })}/>
            </label>
            <label className="profile-weight">
                <span className="profile-weight-title">Вес</span>
                <input className="profile-weight-input"
                    type="number"
                    value={altProfile.weight}
                    onChange={(e) => setAltProfile((oldProfile) => {
                        if (oldProfile !== undefined) {
                            return {...oldProfile, weight: Number.parseInt(e.target.value)};
                        }
                        return oldProfile;
                    })}/>
            </label>
            <input className="profile-email"
                hidden={true}
                type="email"
                value={altProfile.email}
                onChange={(e) => setAltProfile((oldProfile) => {
                    if (oldProfile !== undefined) {
                        return {...oldProfile, email: e.target.value};
                    }
                    return oldProfile;
                })}/>
            <fieldset className="profile-sex">
                <legend className="profile-sex-legend">Пол</legend>
                <label className="profile-sex-male">
                    <input className="profile-sex-male-input"
                        name="sex"
                        type="radio"
                        checked={altProfile.sex > 0}
                        onChange={() => setAltProfile((oldProfile) => {
                            if (oldProfile !== undefined) {
                                return {...oldProfile, sex: 1};
                            }
                            return oldProfile;
                        })}/>
                    Мужской
                </label>
                <label className="profile-sex-female">
                    <input className="profile-sex-female-input"
                        name="sex"
                        type="radio"
                        checked={altProfile.sex <= 0}
                        onChange={() => setAltProfile((oldProfile) => {
                            if (oldProfile !== undefined) {
                                return {...oldProfile, sex: 0};
                            }
                            return oldProfile;
                        })}/>
                    Женский
                </label>
            </fieldset>
            
            <AutocompleteInput
                allTagsList={allIngs}
                tagsList={altProfile.excIngs}
                defaultTag={null}
                sectionTitle="Аллергены"
                sectionDescription="Рецепты с ними не будут показаны в поиске"
                inputPlaceholder="Введите ингредиент и нажмите ','"
                emptyMessage="Нет запрещённых ингредиентов"
                isBlackList={true}
                onAdd={addTag}
                onRemove={removeTag} />

            <AutocompleteInput
                allTagsList={allIngs}
                tagsList={altProfile.incIngs}
                defaultTag={null}
                sectionTitle="Обязательные ингредиенты"
                sectionDescription="При поиске рецепты будут их содержать"
                inputPlaceholder="Введите ингредиент и нажмите ','"
                emptyMessage="Нет запрещённых ингредиентов"
                isBlackList={false}
                onAdd={addTag}
                onRemove={removeTag} />

            <AutocompleteInput
                allTagsList={allTags}
                tagsList={altProfile.excTags}
                defaultTag={null}
                sectionTitle="Запрещённые теги"
                sectionDescription="Рецепты с ними не будут показаны в поиске"
                inputPlaceholder="Введите тег и нажмите ','"
                emptyMessage="Нет запрещённых тегов"
                isBlackList={true}
                onAdd={addTag}
                onRemove={removeTag} />

            <AutocompleteInput
                allTagsList={allTags}
                tagsList={altProfile.incTags}
                defaultTag={null}
                sectionTitle="Обязательные теги"
                sectionDescription="При поиске рецепты будут ими отмечены"
                inputPlaceholder="Введите тег и нажмите ','"
                emptyMessage="Нет запрещённых тегов"
                isBlackList={false}
                onAdd={addTag}
                onRemove={removeTag} />
            <fieldset className="profile-buttons">
                <button className="profile-save"
                    disabled={JSON.stringify(profile) == JSON.stringify(altProfile)}
                    onClick={updateProfile}>Сохранить изменения</button>
                <button className="profile-reset"
                    disabled={JSON.stringify(profile) == JSON.stringify(altProfile)}
                    onClick={() => setAltProfile(profile)}>Отменить изменения</button>
                <button className="profile-exit"
                onClick={logout}>Выйти</button>
            </fieldset>
        </div>
    );
}